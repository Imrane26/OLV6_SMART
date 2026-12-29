"""Exploratory comparison on a single, ordered NDVI series."""
import math
import random
from .core import number


def isolation_scores(rows, trees=100):
    """Random isolation trees with the standard average path normalization."""
    rng = random.Random(42)
    size = min(256, len(rows))
    max_depth = math.ceil(math.log2(size))

    def correction(n):
        return 0 if n <= 1 else 2 * sum(1 / k for k in range(1, n)) - 2 * (n - 1) / n

    def grow(points, depth):
        if len(points) <= 1 or depth >= max_depth:
            return (len(points),)
        features = [j for j in range(len(points[0]))
                    if min(p[j] for p in points) < max(p[j] for p in points)]
        if not features:
            return (len(points),)
        j = rng.choice(features)
        low, high = min(p[j] for p in points), max(p[j] for p in points)
        split = rng.uniform(low, high)
        if split <= low:
            split = (low + high) / 2
        left = [p for p in points if p[j] < split]
        right = [p for p in points if p[j] >= split]
        if not left or not right:
            return (len(points),)
        return (j, split, grow(left, depth + 1), grow(right, depth + 1))

    def path(node, row, depth=0):
        if len(node) == 1:
            return depth + correction(node[0])
        j, split, left, right = node
        return path(left if row[j] < split else right, row, depth + 1)

    forest = [grow(rng.sample(rows, size), 0) for _ in range(trees)]
    normalizer = correction(size)
    return [2 ** (-sum(path(tree, row) for tree in forest) / trees / normalizer)
            for row in rows]


def recovery_assessment(values, drop_threshold=0.10, recovery_tolerance=0.05):
    """Heuristic on ordered observations, requiring a later recovery."""
    result = {"drop_threshold": drop_threshold, "recovery_tolerance": recovery_tolerance}
    if len(values) < 3:
        return dict(result, status="recuperation_non_evaluable")
    trough = min(range(1, len(values)), key=lambda i: values[i])
    if values[0] - values[trough] < drop_threshold - 1e-9:
        return dict(result, status="aucune_baisse_significative")
    if trough < len(values) - 1 and values[-1] >= values[0] - recovery_tolerance - 1e-9:
        return dict(result, status="baisse_avec_recuperation", trough_index=trough)
    return dict(result, status="baisse_sans_recuperation_observee", trough_index=trough)


def compare(series):
    from .worker import cusum

    if not isinstance(series, list) or not 2 <= len(series) <= 500:
        raise ValueError("La série doit contenir de 2 à 500 valeurs")
    values = [number(v, "series") for v in series]
    if any(v < -1 or v > 1 for v in values):
        raise ValueError("Le NDVI doit être compris entre -1 et 1")
    threshold = 0.10
    baseline = [i for i, v in enumerate(values) if values[0] - v >= threshold]
    cumulative = cusum(values)
    forest = {"available": False, "reason": "Au moins 8 observations sont nécessaires"}
    if len(values) >= 8:
        features = [[v, values[0] - v] for v in values]
        scores = isolation_scores(features)
        # Flag the highest scoring fraction, excluding completely tied series.
        cutoff = sorted(scores, reverse=True)[max(1, math.ceil(len(scores) * 0.125))]
        forest = {"available": True, "scores": scores,
                  "alert_indices": [i for i, s in enumerate(scores) if s > cutoff]}
    return {
        "baseline": {"threshold": threshold, "alert_indices": baseline},
        "cusum": cumulative,
        "isolation_forest": forest,
        "recovery": recovery_assessment(values),
        "note": "Comparaison exploratoire sans labels terrain. Les anomalies ne sont pas des diagnostics.",
    }
