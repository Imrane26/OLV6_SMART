"""Regenerate the provisioned Grafana dashboard."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DS = {"type": "prometheus", "uid": "prometheus"}

PANELS = [
    ("Disponibilité des cibles", 'up{job=~"spring-.*|worker|gateway"}', "short"),
    ("Requêtes Java / s", 'sum by (job) (rate(http_server_requests_seconds_count{job=~"spring-.*"}[5m]))', "reqps"),
    ("Erreurs Java / s", 'sum by (job) (rate(http_server_requests_seconds_count{job=~"spring-.*",status=~"5.."}[5m]))', "reqps"),
    ("Latence Java p95", 'histogram_quantile(0.95, sum by (job, le) (rate(http_server_requests_seconds_bucket{job=~"spring-.*"}[5m])))', "s"),
    ("Mémoire JVM utilisée", 'sum by (job) (jvm_memory_used_bytes{job=~"spring-.*"})', "bytes"),
    ("Requêtes worker / s", 'sum by (route) (rate(worker_http_requests_total[5m]))', "reqps"),
    ("Latence worker p95", 'histogram_quantile(0.95, sum by (route, le) (rate(worker_http_request_duration_seconds_bucket[5m])))', "s"),
    ("Requêtes gateway / s", 'sum(rate(envoy_http_downstream_rq_total{job="gateway"}[5m]))', "reqps"),
]
HOST_PANELS = [
    ("CPU hôte", '100 * (1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])))', "percent"),
    ("RAM utilisée", 'node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes', "bytes"),
    ("Disque disponible", 'node_filesystem_avail_bytes{fstype!~"tmpfs|overlay"}', "bytes"),
    ("Réseau reçu / s", 'rate(node_network_receive_bytes_total{device!="lo"}[5m])', "Bps"),
    ("CPU conteneurs", 'sum by (name) (rate(container_cpu_usage_seconds_total{name!=""}[5m]))', "cores"),
    ("RAM conteneurs", 'container_memory_working_set_bytes{name!=""}', "bytes"),
]


def dashboard(pairs=PANELS, uid="olv6-monitoring", title="OLV6 — Services"):
    panels = []
    for i, (panel_title, expr, unit) in enumerate(pairs, 1):
        panels.append({
            "id": i, "title": panel_title, "type": "timeseries", "datasource": DS,
            "gridPos": {"x": ((i - 1) % 2) * 12, "y": ((i - 1) // 2) * 8, "w": 12, "h": 8},
            "targets": [{"refId": "A", "expr": expr, "datasource": DS}],
            "fieldConfig": {"defaults": {"unit": unit}, "overrides": []},
        })
    return {"uid": uid, "title": title, "schemaVersion": 39,
            "version": 1, "time": {"from": "now-1h", "to": "now"}, "panels": panels}


if __name__ == "__main__":
    target = ROOT / "dashboards" / "olv6-services.json"
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps(dashboard(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (target.parent / "olv6-host.json").write_text(
        json.dumps(dashboard(HOST_PANELS, "olv6-host", "OLV6 — Hôte et conteneurs"),
                   ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
