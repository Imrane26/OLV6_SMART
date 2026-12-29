FROM python:3.11-slim
WORKDIR /app
COPY worker-requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    for attempt in 1 2 3; do \
      pip install --timeout 600 --retries 15 --prefer-binary -r worker-requirements.txt && exit 0; \
      echo "pip install failed (attempt ${attempt}/3)"; \
      sleep 5; \
    done; \
    exit 1
COPY services ./services
CMD ["uvicorn","services.worker_app:app","--host","0.0.0.0","--port","8005"]
