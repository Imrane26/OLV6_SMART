"""Bounded-label HTTP metrics for the Python worker."""
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest

REQUESTS = Counter("worker_http_requests_total", "HTTP requests", ["method", "route", "status"])
LATENCY = Histogram("worker_http_request_duration_seconds", "HTTP request duration",
                    ["method", "route"])


def observe(method, route, status, duration):
    method = method if method in {"GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"} else "OTHER"
    REQUESTS.labels(method, route, str(status)).inc()
    LATENCY.labels(method, route).observe(duration)
