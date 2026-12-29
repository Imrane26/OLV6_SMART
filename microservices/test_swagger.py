"""Verify OpenAPI and Swagger UI on the four running Spring Boot services."""
import json
from urllib.request import urlopen

EXPECTED = {
    8001: '/api/tree-correspondences',
    8002: '/api/tree-changes/jobs',
    8003: '/api/risk-scores',
    8004: '/api/inspections',
}

def fetch(base, path):
    with urlopen(base + path, timeout=10) as response:
        return response.read()

def verify(base, expected):
    spec = json.loads(fetch(base, '/v3/api-docs'))
    assert spec['openapi'].startswith('3.')
    assert expected in spec['paths']
    assert 'post' in spec['paths'][expected]
    assert b'SwaggerUIBundle' in fetch(base, '/swagger-ui/index.html')
    assert b'SwaggerUIBundle' in fetch(base, '/webjars/swagger-ui/5.30.1/swagger-ui-bundle.js')
    assert fetch(base, '/webjars/swagger-ui/5.30.1/swagger-ui.css')
    return spec['info']['title']

if __name__ == '__main__':
    for port, path in EXPECTED.items():
        print(port, verify(f'http://localhost:{port}', path))
    print('Swagger UI et contrats OpenAPI accessibles.')
