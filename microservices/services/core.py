import math

def number(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f'{name} doit être un nombre fini')
    return float(value)

def score(indicators):
    values = []
    for key in ('crown_loss', 'vigor_loss', 'image_distance'):
        if key in indicators:
            value = number(indicators[key], key)
            if not 0 <= value <= 1:
                raise ValueError(f'{key} doit être entre 0 et 1')
            values.append(value)
    if not values:
        raise ValueError('Au moins un indicateur normalisé est requis')
    return sum(values)/len(values)
