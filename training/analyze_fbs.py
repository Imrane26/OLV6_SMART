"""Read georeferenced FBS rasters in windows and sample NDVI near mapped trees."""
import argparse
import json
import struct
from pathlib import Path
import numpy as np
import rasterio
from rasterio.warp import transform
from rasterio.windows import Window


def points(path):
    # ESRI point shapefile records, coordinates in the accompanying .prj CRS.
    with path.open("rb") as f:
        f.seek(100)
        while header := f.read(8):
            _, words = struct.unpack(">ii", header)
            record = f.read(words*2)
            if len(record) >= 20 and struct.unpack("<i", record[:4])[0] == 1:
                yield struct.unpack("<dd", record[4:20])


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--rasters", type=Path, required=True)
    p.add_argument("--trees", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    args = p.parse_args()
    prj = args.trees.with_suffix(".prj").read_text(encoding="utf-8-sig")
    if "WGS_1984" not in prj.upper() and "WGS 84" not in prj.upper():
        raise ValueError("Le fichier de points doit être en WGS84.")
    xy = list(points(args.trees))
    if not xy:
        raise ValueError("Aucun point trouvé dans le shapefile.")
    results = []
    for name in ("fbs_drone_sr.tif", "fbs_m6_sr.tif"):
        with rasterio.open(args.rasters/name) as ds:
            bands = [str(s or "").lower() for s in ds.descriptions]
            red, nir = bands.index("red")+1, bands.index("nir")+1
            # Selected_Trees_FBS.prj declares WGS84.
            xs, ys = transform("EPSG:4326", ds.crs, [p[0] for p in xy], [p[1] for p in xy])
            values = []
            for x, y in zip(xs, ys):
                row, col = ds.index(x, y)
                if not (0 <= row < ds.height and 0 <= col < ds.width):
                    values.append(None)
                    continue
                radius = max(1, round(0.5 / abs(ds.transform.a)))
                r0, c0 = max(0, row-radius), max(0, col-radius)
                r1, c1 = min(ds.height, row+radius+1), min(ds.width, col+radius+1)
                a = ds.read([red, nir], window=Window(c0, r0, c1-c0, r1-r0), masked=True).astype("float64")
                den = a[0]+a[1]
                ndvi = np.ma.masked_where(den <= 0, (a[1]-a[0])/np.ma.maximum(den, 1e-12))
                valid = ndvi.compressed()
                valid = valid[np.isfinite(valid) & (valid >= -1) & (valid <= 1)]
                values.append(float(np.median(valid)) if len(valid) else None)
            results.append(dict(file=name, width=ds.width, height=ds.height, crs=str(ds.crs),
                                resolution=ds.res, bands=bands, sampled_trees=len(values),
                                valid_samples=sum(v is not None for v in values),
                                ndvi_median_by_record=values))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
