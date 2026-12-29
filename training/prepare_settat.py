"""Prepare the two dated SPAD readings for each mapped OLEA-PRED Settat tree."""
import json
import math
import re
import struct
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data/olea-pred/source"
SOURCE = "https://doi.org/10.5281/zenodo.10920137"


def sheet_rows(path, name):
    ns = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(path) as z:
        sheets = [e.get("name") for e in ET.fromstring(z.read("xl/workbook.xml")).iter()
                  if e.tag.endswith("}sheet")]
        strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            strings = ["".join(si.itertext()) for si in
                       ET.fromstring(z.read("xl/sharedStrings.xml")).findall("x:si", ns)]
        rows = ET.fromstring(z.read(f"xl/worksheets/sheet{sheets.index(name)+1}.xml"))
        result = []
        for row in rows.findall(".//x:row", ns):
            cells = {}
            for cell in row.findall("x:c", ns):
                value = cell.findtext("x:v", default="", namespaces=ns)
                if cell.get("t") == "s" and value:
                    value = strings[int(value)]
                elif cell.get("t") == "inlineStr":
                    value = "".join(cell.find("x:is", ns).itertext())
                cells[re.match(r"[A-Z]+", cell.get("r")).group()] = value
            result.append(cells)
        return result


def locations(shp):
    prj = shp.with_suffix(".prj").read_text(encoding="utf-8-sig").upper()
    if "WGS_1984" not in prj and "WGS 84" not in prj:
        raise ValueError("Le shapefile doit être en WGS84")
    raw = shp.with_suffix(".dbf").read_bytes()
    count, header, length = struct.unpack_from("<IHH", raw, 4)
    fields, offset = {}, 1
    for i in range(32, header-1, 32):
        name = raw[i:i+11].split(b"\0")[0].decode("ascii").lower()
        size = raw[i+16]
        fields[name] = (offset, size)
        offset += size
    start, size = fields["number"]
    points = []
    with shp.open("rb") as f:
        f.seek(100)
        while record_header := f.read(8):
            _, words = struct.unpack(">ii", record_header)
            record = f.read(words * 2)
            if len(record) < 20 or struct.unpack_from("<i", record)[0] != 1:
                raise ValueError("Géométrie non ponctuelle")
            points.append(struct.unpack_from("<dd", record, 4))
    if len(points) != count:
        raise ValueError("Géométries et attributs désalignés")
    result = {}
    for i, (x, y) in enumerate(points):
        record = raw[header+i*length:header+(i+1)*length]
        if record[:1] == b"*":
            continue
        key = int(float(record[start:start+size].strip()))
        if key in result or not (-180 <= x <= 180 and -90 <= y <= 90):
            raise ValueError("Identifiant ou coordonnées invalides")
        result[key] = (x, y)
    return result


def prepare():
    coords = locations(DATA / "Shapefiles/Selected_Trees_Settat.shp")
    rows = sheet_rows(DATA / "Field_DATA/SPAD_&_Yield.xlsx", "Settat")
    dates = {}
    for col, heading in rows[0].items():
        match = re.search(r"SPAD\s*\((\d{2}/\d{2}/\d{4})\)", heading, re.I)
        if match:
            dates[col] = datetime.strptime(match.group(1), "%d/%m/%Y").date().isoformat()
    if not dates:
        raise ValueError("Dates SPAD absentes")
    records, seen = [], set()
    for row in rows[1:]:
        if not row.get("A"):
            continue
        key = int(row["A"])
        if key in seen or key not in coords:
            raise ValueError(f"Correspondance invalide : {key}")
        seen.add(key)
        x, y = coords[key]
        for col, day in dates.items():
            value = row.get(col, "").strip()
            if value.lower() in ("", "x", "na", "n/a"):
                continue
            spad = float(value)
            if not math.isfinite(spad) or spad < 0:
                raise ValueError(f"SPAD invalide : {key}")
            records.append(dict(tree_id=f"OLEA-SETTAT-{key:03d}", parcelId="OLEA-SETTAT",
                                date=day, x=x, y=y, spad=spad, crs="EPSG:4326", source=SOURCE))
    if seen != set(coords):
        raise ValueError("Identifiants Settat incomplets")
    return sorted(records, key=lambda r: (r["tree_id"], r["date"]))


if __name__ == "__main__":
    records = prepare()
    target = ROOT / "frontend/src/oleaSettatReference.json"
    target.write_text(json.dumps(records, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(records)} observations, {len({r['tree_id'] for r in records})} arbres")
