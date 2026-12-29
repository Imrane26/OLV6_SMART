"""Prepare or import OLEA-PRED FBS field observations into the local tracking API."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import re
import struct
from urllib.error import HTTPError
from urllib.request import Request, urlopen

if __package__:
    from .train_spad_temporal import read_sheet
    from .analyze_fbs import points
else:
    from train_spad_temporal import read_sheet
    from analyze_fbs import points

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data/olea-pred/source'
SOURCE = 'https://doi.org/10.5281/zenodo.10920137'


def prepare():
    shp = DATA / 'Shapefiles/Selected_Trees_FBS.shp'
    prj = shp.with_suffix('.prj').read_text(encoding='utf-8-sig').upper()
    if 'WGS_1984' not in prj and 'WGS 84' not in prj:
        raise ValueError('Coordonnées WGS84 requises')
    raw = shp.with_suffix('.dbf').read_bytes()
    count, header, length = struct.unpack_from('<IHH', raw, 4)
    fields, offset = {}, 1
    for i in range(32, header-1, 32):
        name = raw[i:i+11].split(b'\0')[0].decode('ascii')
        size = raw[i+16]
        fields[name] = (offset, size)
        offset += size
    start, size = fields['number']
    xy = list(points(shp))
    if len(xy) != count:
        raise ValueError('Géométries et attributs désalignés')
    locations = {}
    for i, point in enumerate(xy):
        record = raw[header+i*length:header+(i+1)*length]
        if record[:1] == b'*':
            continue
        key = int(float(record[start:start+size].strip()))
        if key in locations or not (-180 <= point[0] <= 180 and -90 <= point[1] <= 90):
            raise ValueError('Identifiant ou coordonnées invalides')
        locations[key] = point
    workbook = DATA / 'Field_DATA/SPAD_&_Yield.xlsx'
    import zipfile
    import xml.etree.ElementTree as ET
    with zipfile.ZipFile(workbook) as z:
        sheets = [e.get('name') for e in ET.fromstring(z.read('xl/workbook.xml')).iter() if e.tag.endswith('}sheet')]
    sheet = sheets.index('FBS') + 1
    rows = read_sheet(workbook, sheet)
    match = re.search(r'SPAD\s*\((\d{2}/\d{2}/\d{4})\)', rows[0]['B'], re.I)
    if not match:
        raise ValueError('Date SPAD absente')
    day = datetime.strptime(match.group(1), '%d/%m/%Y').date().isoformat()
    records, seen = [], set()
    for row in rows[1:]:
        if not row.get('A'):
            continue
        key, spad = int(row['A']), float(row['B'])
        if key in seen or key not in locations or not 0 <= spad < 1000:
            raise ValueError('Mesure ou correspondance invalide')
        seen.add(key)
        x, y = locations[key]
        records.append({'tree_id': f'OLEA-FBS-{key:03d}', 'parcelId': 'OLEA-FBS',
                        'date': day, 'x': x, 'y': y, 'spad': spad,
                        'crs': 'EPSG:4326', 'source': SOURCE})
    if seen != set(locations):
        raise ValueError('Identifiants FBS incomplets')
    return sorted(records, key=lambda r: r['tree_id'])


def request(url, body=None):
    req = Request(url, data=None if body is None else json.dumps(body).encode(),
                  headers={'Content-Type': 'application/json'}, method='GET' if body is None else 'POST')
    with urlopen(req, timeout=20) as response:
        return json.load(response)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--apply', action='store_true')
    p.add_argument('--api', default='http://localhost:8080/tracking/api/trees')
    args = p.parse_args()
    records = prepare()
    target = ROOT / 'frontend/src/oleaFbsReference.json'
    target.write_text(json.dumps(records, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    if not args.apply:
        print(f'{len(records)} observations préparées')
        return
    existing = {t['tree_id']: t for t in request(args.api)['trees']}
    pending = []
    for record in records:
        tree = existing.get(record['tree_id'])
        if tree:
            matches = [o for o in tree['observations'] if o['date'] == record['date'] and
                       o['parcelId'] == record['parcelId'] and abs(o['x']-record['x']) < 1e-8 and
                       abs(o['y']-record['y']) < 1e-8]
            if not matches:
                raise ValueError(f"Conflit pour {record['tree_id']}, aucune écriture effectuée")
        else:
            pending.append(record)
    for record in pending:
        body = {k: v for k, v in record.items() if k != 'tree_id'}
        request(args.api + '/' + record['tree_id'] + '/observations', body)
    print(f'{len(pending)} ajoutées, {len(records)-len(pending)} déjà présentes')


if __name__ == '__main__':
    main()
