"""PyTorch crown/background patch classifier on the Meknes RGB JPEGs."""
import argparse
import json
from pathlib import Path
import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset
if __package__:
    from .train_crown_cnn import patches, split_images
else:
    from train_crown_cnn import patches, split_images


class CrownNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(nn.Conv2d(3, 12, 3, stride=2), nn.ReLU(),
                                 nn.AvgPool2d(5), nn.Flatten(), nn.Linear(108, 2))

    def forward(self, image):
        return self.net(image)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--epochs", type=int, default=12)
    args = parser.parse_args()
    torch.manual_seed(42)
    torch.set_num_threads(2)
    files = sorted((args.dataset/"1x1/Images").glob("*.JPG"))
    if len(files) < 8:
        raise ValueError("Au moins huit images sont nécessaires")
    train, val, note = split_images(files, 42)
    labels = args.dataset/"1x1/Labels"

    def dataset(images, seed):
        x, y = patches(images, labels, seed, 25)
        return TensorDataset(torch.from_numpy(x).permute(0, 3, 1, 2), torch.from_numpy(y))

    training, validation = dataset(train, 42), dataset(val, 43)
    model = CrownNet()
    optimizer = torch.optim.Adam(model.parameters(), lr=.001)
    loss_fn = nn.CrossEntropyLoss()
    history = []
    for epoch in range(args.epochs):
        model.train()
        total = 0.
        for x, y in DataLoader(training, batch_size=32, shuffle=True):
            optimizer.zero_grad()
            loss = loss_fn(model(x), y)
            loss.backward()
            optimizer.step()
            total += loss.item() * len(y)
        history.append(total / len(training))
        print(f"Epoch {epoch+1}: loss={history[-1]:.4f}", flush=True)
    model.eval()
    tp = fp = tn = fn = 0
    with torch.no_grad():
        for x, y in DataLoader(validation, batch_size=32):
            p = model(x).argmax(1)
            tp += int(((p == 1) & (y == 1)).sum())
            fp += int(((p == 1) & (y == 0)).sum())
            tn += int(((p == 0) & (y == 0)).sum())
            fn += int(((p == 0) & (y == 1)).sum())
    metrics = dict(task="RGB crown patch classification", split=note,
                   accuracy=(tp+tn)/(tp+tn+fp+fn), precision=tp/max(1,tp+fp),
                   recall=tp/max(1,tp+fn), tp=tp, fp=fp, tn=tn, fn=fn,
                   train_images=[f.name for f in train], validation_images=[f.name for f in val],
                   loss=history)
    args.output.mkdir(parents=True, exist_ok=True)
    torch.save(model.state_dict(), args.output/"crown_torch.pt")
    (args.output/"metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
