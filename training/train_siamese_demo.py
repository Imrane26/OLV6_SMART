"""Train a synthetic-change demonstration, never a validated disease detector."""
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


class SiameseDemo(nn.Module):
    def __init__(self):
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Conv2d(3, 12, 3, stride=2), nn.ReLU(),
            nn.Conv2d(12, 24, 3, stride=2), nn.ReLU(),
            nn.AdaptiveAvgPool2d(1), nn.Flatten(), nn.Linear(24, 12))

    def forward(self, before, after):
        delta = self.encoder(before) - self.encoder(after)
        return 1 - torch.exp(-(delta * delta).sum(dim=1))


def pairs(images, seed, repeats=8):
    """Known synthetic colour changes on real crown patches, with exposure noise."""
    rng = np.random.default_rng(seed)
    before, after, targets = [], [], []
    for image in images:
        for _ in range(repeats):
            severity = 0.0 if rng.random() < .3 else float(rng.uniform(.2, .95))
            base = np.clip(image * rng.uniform(.85, 1.15), 0, 1).astype('float32')
            changed = base.copy()
            changed[..., 0] += .22 * severity
            changed[..., 1] *= 1 - .5 * severity
            changed[..., 2] += .05 * severity
            changed = np.clip(changed + rng.normal(0, .006, changed.shape), 0, 1).astype('float32')
            before.append(base)
            after.append(changed)
            targets.append(.8 * severity)
    def tensor(a):
        return torch.from_numpy(np.stack(a)).permute(0, 3, 1, 2)
    return TensorDataset(tensor(before), tensor(after), torch.tensor(targets, dtype=torch.float32))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--dataset', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    p.add_argument('--epochs', type=int, default=20)
    args = p.parse_args()
    torch.manual_seed(42)
    torch.set_num_threads(2)
    files = sorted((args.dataset / '1x1/Images').glob('*.JPG'))
    train, val, split = split_images(files, 42)
    def crowns(files, seed):
        x, y = patches(files, args.dataset / '1x1/Labels', seed, 25)
        return x[y == 1]
    training = pairs(crowns(train, 42), 42)
    validation = pairs(crowns(val, 43), 43)
    model = SiameseDemo()
    optimizer = torch.optim.Adam(model.parameters(), lr=.003)
    history = []
    for epoch in range(args.epochs):
        model.train()
        total = 0.
        for a, b, target in DataLoader(training, batch_size=64, shuffle=True):
            optimizer.zero_grad()
            loss = nn.functional.mse_loss(model(a, b), target)
            loss.backward()
            optimizer.step()
            total += loss.item() * len(target)
        history.append(total / len(training))
        print(f'Epoch {epoch+1}: mse={history[-1]:.5f}', flush=True)
    model.eval()
    predictions, truth = [], []
    with torch.no_grad():
        for a, b, y in DataLoader(validation, batch_size=64):
            predictions.extend(model(a, b).tolist())
            truth.extend(y.tolist())
    predictions, truth = np.asarray(predictions), np.asarray(truth)
    report = dict(provenance='synthetic_demo', task='simulated RGB colour change',
                  warning='No real temporal or disease labels. Scores are not probabilities.',
                  split=split, train_pairs=len(training), validation_pairs=len(validation),
                  validation_mae=float(np.abs(predictions-truth).mean()),
                  train_images=[f.name for f in train], validation_images=[f.name for f in val],
                  loss=history, input_shape=[1, 3, 32, 32])
    args.output.parent.mkdir(parents=True, exist_ok=True)
    sample = torch.zeros(1, 3, 32, 32)
    torch.onnx.export(model, (sample, sample.clone()), str(args.output),
                      input_names=['before', 'after'], output_names=['distance'],
                      opset_version=17, dynamo=False)
    torch.save(model.state_dict(), args.output.with_suffix('.pt'))
    args.output.with_suffix('.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
