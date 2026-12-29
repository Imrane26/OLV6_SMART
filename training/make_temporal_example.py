"""Create a labelled synthetic example for the image-comparison form."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--dataset', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    args = p.parse_args()
    image_path = args.dataset / '1x1/Images/DJI_0387.JPG'
    label = args.dataset / '1x1/Labels/DJI_0387.txt'
    boxes = [line.split() for line in label.read_text().splitlines() if line.strip()]
    with Image.open(image_path) as image:
        w, h = image.size
        candidates = [(float(b[1])*w, float(b[2])*h) for b in boxes if len(b) == 5 and b[0] == '0']
        cx, cy = min(candidates, key=lambda xy: (xy[0]-w/2)**2 + (xy[1]-h/2)**2)
        size = min(640, w, h)
        x = max(0, min(w-size, round(cx-size/2)))
        y = max(0, min(h-size, round(cy-size/2)))
        before = image.convert('RGB').crop((x, y, x+size, y+size)).resize((384, 384))
    changed = np.asarray(before).astype('float32') / 255
    changed[..., 0] += .22 * .7
    changed[..., 1] *= 1 - .5 * .7
    changed[..., 2] += .05 * .7
    after = Image.fromarray((np.clip(changed, 0, 1)*255).astype('uint8'))
    args.output.mkdir(parents=True, exist_ok=True)
    before.save(args.output / 'avant-source.jpg', quality=95)
    after.save(args.output / 'apres-simulation.jpg', quality=95)
    (args.output / 'README.md').write_text(
        'Avant : recadrage du JPEG DJI_0387.JPG d’OliveTreeCrownsDb. '
        'Après : modification artificielle des couleurs du même recadrage. '
        'Ces fichiers illustrent le fonctionnement et ne représentent pas deux dates observées.\n',
        encoding='utf-8')


if __name__ == '__main__':
    main()
