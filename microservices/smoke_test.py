"""Run after docker compose up --build. Uses only Python standard library."""
import json
from urllib.request import Request, urlopen
from jwt_test_client import bearer

def call(port, path, body=None):
    headers = {'Content-Type': 'application/json'}
    if path.startswith('/api/'):
        headers['Authorization'] = bearer()
    req = Request(f'http://localhost:{port}{path}', None if body is None else json.dumps(body).encode(), headers)
    with urlopen(req, timeout=60) as response:
        return json.load(response)

for port in range(8001, 8006):
    assert call(port, '/health')['status'] == 'ok'
first = call(8001, '/api/tree-correspondences', {'parcelId':'demo','date':'2024-01-01','observations':[{'x':10,'y':20}]})
tree = first['correspondences'][0]['tree_id']
second = call(8001, '/api/tree-correspondences', {'parcelId':'demo','date':'2025-01-01','observations':[{'x':10.5,'y':20}]})
assert second['correspondences'][0]['tree_id'] == tree
job = call(8002, '/api/tree-changes/jobs', {'parcelId':'demo','dateFrom':'2024-01-01','dateTo':'2025-01-01',
    'trees':[{'tree_id':tree,'indicators':{'crown_loss':0.8,'vigor_loss':0.7}}]})
indicators = job['result']['trees'][0]['indicators']
for day in ['2024-01-01','2025-01-01']:
    risk = call(8003, '/api/risk-scores', {'tree_id':tree,'date':day,'indicators':indicators})
assert risk['status'] == 'candidate_a_inspecter'
mission = call(8004, '/api/inspections', {'tree_ids':[tree]})
done = call(8004, '/api/inspections/'+mission['inspection_id']+'/confirm',
            {'tree_id':tree,'date':'2025-02-01','label':'stresse'})
assert done['status'] == 'completed'
print('OK : suivi, analyse, risque et inspection')
