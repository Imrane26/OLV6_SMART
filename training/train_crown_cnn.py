"""Train a compact RGB crown/background patch classifier on OliveTreeCrownsDb.

This is a crown classifier, not a temporal decline model. Labels are YOLO boxes.
"""
import argparse
import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image
class CrownCNN:
    """One convolution, ReLU, spatial average pooling and a linear classifier."""
    def __init__(self, seed=42):
        rng = np.random.default_rng(seed)
        self.params = [
            (rng.standard_normal((12, 3, 3, 3)) * 0.12).astype("float32"),
            np.zeros(12, dtype="float32"),
            (rng.standard_normal((108, 2)) * 0.08).astype("float32"),
            np.zeros(2, dtype="float32"),
        ]

    def forward(self, x):
        w, b, dense, bias = self.params
        windows = np.lib.stride_tricks.sliding_window_view(x, (3, 3), axis=(1, 2))[:, ::2, ::2]
        z = np.einsum("nhwcij,ocij->nhwo", windows, w, optimize=True) + b
        a = np.maximum(z, 0)
        pooled = a.reshape(len(x), 3, 5, 3, 5, 12).mean(axis=(2, 4)).reshape(len(x), 108)
        return pooled @ dense + bias, (windows, z, pooled)

    def gradients(self, x, y):
        logits, (windows, z, pooled) = self.forward(x)
        shifted = logits - logits.max(axis=1, keepdims=True)
        probs = np.exp(shifted)
        probs /= probs.sum(axis=1, keepdims=True)
        loss = -np.log(np.maximum(probs[np.arange(len(y)), y], 1e-9)).mean()
        delta = probs.copy()
        delta[np.arange(len(y)), y] -= 1
        delta /= len(y)
        dd = pooled.T @ delta
        db = delta.sum(axis=0)
        dp = (delta @ self.params[2].T).reshape(len(y), 3, 3, 12) / 25
        da = np.repeat(np.repeat(dp, 5, axis=1), 5, axis=2) * (z > 0)
        dw = np.einsum("nhwcij,nhwo->ocij", windows, da, optimize=True)
        return float(loss), [dw, da.sum(axis=(0, 1, 2)), dd, db]


def coordinates(image):
    exif = image.getexif()
    g = exif.get_ifd(34853) if 34853 in exif else {}
    if not g:
        raise ValueError("GPS absent")
    def degrees(v):
        return float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
    return degrees(g[2]) * (1 if g[1] == "N" else -1), degrees(g[4]) * (1 if g[3] == "E" else -1)


def split_images(files, seed):
    positions = []
    for f in files:
        with Image.open(f) as image:
            positions.append(coordinates(image))
    lat0 = sum(p[0] for p in positions) / len(positions)
    axes = [[p[0] * 111320 for p in positions],
            [p[1] * 111320 * math.cos(math.radians(lat0)) for p in positions]]
    choices = []
    # Conservative center separation, based on the approximate image footprint.
    for axis in axes:
        for cut in sorted(axis):
            train = [f for f, v in zip(files, axis) if v <= cut]
            val = [f for f, v in zip(files, axis) if v >= cut + 120]
            if len(train) >= 4 and len(val) >= 4:
                choices.append((min(len(train), len(val)), train, val))
    if choices:
        _, train, val = max(choices, key=lambda item: item[0])
        return train, val, "GPS center split with 120 m buffer; footprints not verified"
    shuffled = list(files)
    random.Random(seed).shuffle(shuffled)
    n = max(1, len(shuffled) // 5)
    return shuffled[n:], shuffled[:n], "Image split only; overlapping imagery may leak between sets"


def patches(files, labels, seed, limit):
    rng = random.Random(seed)
    samples, targets = [], []
    for f in files:
        with Image.open(f) as src:
            image = src.convert("RGB")
            w, h = image.size
            boxes = []
            for line in (labels / (f.stem + ".txt")).read_text().splitlines():
                fields = line.split()
                if len(fields) != 5 or fields[0] != "0":
                    continue
                x, y, bw, bh = map(float, fields[1:])
                boxes.append(((x-bw/2)*w, (y-bh/2)*h, (x+bw/2)*w, (y+bh/2)*h))
            for box in rng.sample(boxes, min(limit, len(boxes))):
                a, b, c, d = box
                size = max(8, int(max(c-a, d-b) * 1.35))
                cx, cy = (a+c)/2, (b+d)/2
                if cx-size/2 < 0 or cy-size/2 < 0 or cx+size/2 >= w or cy+size/2 >= h:
                    continue
                samples.append(np.asarray(image.crop((cx-size/2, cy-size/2, cx+size/2, cy+size/2)).resize((32, 32))))
                targets.append(1)
                for _ in range(40):
                    nx, ny = rng.uniform(size/2, w-size/2), rng.uniform(size/2, h-size/2)
                    rect = (nx-size/2, ny-size/2, nx+size/2, ny+size/2)
                    if all(rect[2] <= q[0] or rect[0] >= q[2] or rect[3] <= q[1] or rect[1] >= q[3] for q in boxes):
                        samples.append(np.asarray(image.crop(rect).resize((32, 32))))
                        targets.append(0)
                        break
    if not samples or len(set(targets)) < 2:
        raise ValueError("Échantillons insuffisants")
    return np.stack(samples).astype("float32") / 255, np.asarray(targets, dtype="int64")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--epochs", type=int, default=8)
    args = parser.parse_args()
    rng = np.random.default_rng(42)
    images = sorted((args.dataset / "1x1" / "Images").glob("*.JPG"))
    if len(images) < 8:
        raise ValueError("Au moins huit images sont nécessaires")
    train, val, split_note = split_images(images, 42)
    labels = args.dataset / "1x1" / "Labels"
    print("Split:", split_note, len(train), len(val), flush=True)
    training = patches(train, labels, 42, 25)
    validation = patches(val, labels, 43, 25)
    model = CrownCNN()
    tx, ty = training
    moments = [np.zeros_like(p) for p in model.params]
    variances = [np.zeros_like(p) for p in model.params]
    step = 0
    for epoch in range(args.epochs):
        total = 0.0
        order = rng.permutation(len(ty))
        for start in range(0, len(order), 32):
            ids = order[start:start+32]
            loss, gradients = model.gradients(tx[ids], ty[ids])
            total += loss * len(ids)
            step += 1
            for i, g in enumerate(gradients):
                moments[i] = 0.9 * moments[i] + 0.1 * g
                variances[i] = 0.999 * variances[i] + 0.001 * g*g
                model.params[i] -= 0.001 * (moments[i] / (1-0.9**step)) / (np.sqrt(variances[i] / (1-0.999**step)) + 1e-8)
        print(f"Epoch {epoch+1}: loss={total/len(ty):.4f}", flush=True)
    tp = fp = tn = fn = 0
    vx, vy = validation
    for start in range(0, len(vy), 32):
        x, y = vx[start:start+32], vy[start:start+32]
        pred = model.forward(x)[0].argmax(1)
        tp += int(((pred == 1) & (y == 1)).sum())
        fp += int(((pred == 1) & (y == 0)).sum())
        tn += int(((pred == 0) & (y == 0)).sum())
        fn += int(((pred == 0) & (y == 1)).sum())
    metrics = dict(accuracy=(tp+tn)/(tp+fp+tn+fn), precision=tp/max(1,tp+fp),
                   recall=tp/max(1,tp+fn), tp=tp, fp=fp, tn=tn, fn=fn,
                   split=split_note, train_images=[f.name for f in train],
                   validation_images=[f.name for f in val], task="RGB crown patch classification")
    args.output.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(args.output / "crown_cnn.npz", **{f"p{i}": p for i, p in enumerate(model.params)})
    (args.output / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2), flush=True)


if __name__ == "__main__":
    main()
