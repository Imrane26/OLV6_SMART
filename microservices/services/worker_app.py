import logging
import os
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import Response
from .worker import analyze
from .request_id import request_id
from .metrics import CONTENT_TYPE_LATEST, generate_latest, observe

log = logging.getLogger('uvicorn.error')


@asynccontextmanager
async def lifespan(app):
    consumer = None
    if os.environ.get("RABBITMQ_ENABLED", "").lower() == "true":
        from .queue_worker import start_consumer
        consumer = start_consumer()
    yield
    if consumer:
        stop, thread = consumer
        stop.set()
        thread.join(timeout=5)


app = FastAPI(title='OLV-6 change-detection-worker', lifespan=lifespan)


@app.middleware('http')
async def trace_request(request: Request, call_next):
    rid = request_id(request.headers.get('X-Request-ID'))
    start = time.perf_counter()
    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        response.headers['X-Request-ID'] = rid
        return response
    finally:
        if request.url.path != "/metrics":
            route = getattr(request.scope.get("route"), "path", "unmatched")
            observe(request.method, route, status, time.perf_counter() - start)
        log.info('requestId=%s method=%s path=%s status=%s durationMs=%.1f',
                 rid, request.method, request.url.path, status,
                 (time.perf_counter() - start) * 1000)


@app.get("/metrics", include_in_schema=False)
def metrics():
    return Response(generate_latest(), headers={"Content-Type": CONTENT_TYPE_LATEST})


@app.get('/health')
def health():
    return {'status': 'ok', 'service': 'change-detection-worker'}


@app.post('/analyze')
def analyze_job(body: dict):
    try:
        return analyze(body)
    except (KeyError, ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
