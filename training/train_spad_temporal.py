"""Exploratory two-date SPAD regression, one hidden layer, NumPy only.

This model uses field measurements, not image pairs or disease labels.
"""
import argparse
import json
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
import numpy as np

NS = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def read_sheet(path, sheet):
    with zipfile.ZipFile(path) as z:
        strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            strings = ["".join(si.itertext()) for si in
                       ET.fromstring(z.read("xl/sharedStrings.xml")).findall("x:si", NS)]
        rows = ET.fromstring(z.read(f"xl/worksheets/sheet{sheet}.xml")).findall(".//x:row", NS)
        result = []
        for row in rows:
            cells = {}
            for cell in row.findall("x:c", NS):
                v = cell.find("x:v", NS)
                value = v.text if v is not None else ""
                if cell.get("t") == "s" and value:
                    value = strings[int(value)]
                elif cell.get("t") == "inlineStr":
                    value = "".join(cell.find("x:is", NS).itertext())
                cells[re.match(r"[A-Z]+", cell.get("r")).group()] = value
            result.append(cells)
        return result


def fit(x, y, seed):
    mean, scale = x.mean(), max(float(x.std()), 1e-6)
    target_mean, target_scale = y.mean(), max(float(y.std()), 1e-6)
    a, b = (x-mean)/scale, (y-target_mean)/target_scale
    rng = np.random.default_rng(seed)
    params = [rng.normal(0, .4, (1, 8)), np.zeros(8),
              rng.normal(0, .2, (8, 1)), np.zeros(1)]
    m, v = [np.zeros_like(p) for p in params], [np.zeros_like(p) for p in params]
    for step in range(1, 501):
        w1, c1, w2, c2 = params
        hidden = np.tanh(a @ w1 + c1)
        pred = hidden @ w2 + c2
        d = 2 * (pred-b) / len(a)
        dh = (d @ w2.T) * (1-hidden**2)
        grads = [a.T @ dh + .001*w1, dh.sum(axis=0),
                 hidden.T @ d + .001*w2, d.sum(axis=0)]
        for i, g in enumerate(grads):
            m[i] = .9*m[i] + .1*g
            v[i] = .999*v[i] + .001*g*g
            params[i] -= .01*(m[i]/(1-.9**step))/(np.sqrt(v[i]/(1-.999**step))+1e-8)
    return params, (mean, scale, target_mean, target_scale)


def predict(x, model):
    (w1, c1, w2, c2), (mean, scale, ym, ys) = model
    return (np.tanh(((x-mean)/scale) @ w1 + c1) @ w2 + c2)*ys + ym


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--workbook", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--sheet", type=int, default=1)
    args = parser.parse_args()
    rows = read_sheet(args.workbook, args.sheet)
    headers = rows[0]
    cols = [k for k, val in headers.items() if "SPAD" in str(val).upper()]
    if len(cols) != 2:
        raise ValueError("Deux colonnes SPAD datées sont nécessaires")
    pairs = []
    for row in rows[1:]:
        try:
            x, y = (float(row[c]) for c in cols)
            if np.isfinite(x) and np.isfinite(y) and row.get("A"):
                pairs.append((row["A"], x, y))
        except (KeyError, ValueError, TypeError):
            continue
    if len(pairs) < 10 or len({p[0] for p in pairs}) != len(pairs):
        raise ValueError("Identifiants uniques et au moins dix paires requis")
    x = np.array([p[1] for p in pairs])[:, None]
    y = np.array([p[2] for p in pairs])[:, None]
    folds = np.array_split(np.random.default_rng(42).permutation(len(x)), 5)
    predictions = np.zeros_like(y)
    for i, test in enumerate(folds):
        train = np.concatenate([f for j, f in enumerate(folds) if j != i])
        predictions[test] = predict(x[test], fit(x[train], y[train], 42+i))
    metrics = {
        "task": "SPAD regression, two dates; not image-based or disease diagnosis",
        "input": headers[cols[0]], "target": headers[cols[1]], "trees": len(x),
        "validation": "5-fold cross-validation by tree within one sheet",
        "mlp_mae": float(np.abs(predictions-y).mean()),
        "persistence_mae": float(np.abs(x-y).mean()),
        "limitations": "One dataset; no independent orchard validation or health labels."
    }
    params, scaling = fit(x, y, 42)
    args.output.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(args.output/"spad_mlp.npz",
                        **{f"p{i}": p for i, p in enumerate(params)}, scaling=scaling)
    (args.output/"metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
