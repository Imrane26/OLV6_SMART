"""RabbitMQ consumer for asynchronous change jobs."""
import json
import logging
import os
import threading
from uuid import UUID

from .request_id import request_id
from .worker import analyze

TASKS = "olv6.change.tasks"
RESULTS = "olv6.change.results"
log = logging.getLogger("uvicorn.error")


def process_message(raw, analyzer=analyze):
    """Return None for an invalid envelope, otherwise a result envelope."""
    try:
        envelope = json.loads(raw)
        job_id = str(UUID(envelope["job_id"]))
        rid = request_id(envelope.get("request_id"))
    except (ValueError, TypeError, KeyError, AttributeError, UnicodeError):
        return None
    try:
        payload = envelope["payload"]
        if not isinstance(payload, dict):
            raise ValueError("Payload invalide")
        result = analyzer(payload)
        return {"job_id": job_id, "request_id": rid, "status": "completed", "result": result}
    except Exception as exc:
        log.warning("requestId=%s jobId=%s analysis failed: %s", rid, job_id, type(exc).__name__)
        return {"job_id": job_id, "request_id": rid, "status": "failed"}


def consume(stop):
    import pika

    while not stop.is_set():
        connection = None
        try:
            params = pika.ConnectionParameters(
                host=os.environ.get("RABBITMQ_HOST", "localhost"),
                credentials=pika.PlainCredentials(
                    os.environ.get("RABBITMQ_USER", "olv6"),
                    os.environ.get("RABBITMQ_PASSWORD", "olv6-local")),
                heartbeat=600, blocked_connection_timeout=30, socket_timeout=10)
            connection = pika.BlockingConnection(params)
            channel = connection.channel()
            channel.queue_declare(queue=TASKS, durable=True)
            channel.queue_declare(queue=RESULTS, durable=True)
            channel.confirm_delivery()
            log.info("RabbitMQ consumer connected")
            while not stop.is_set():
                method, _, body = channel.basic_get(queue=TASKS, auto_ack=False)
                if method is None:
                    connection.process_data_events(time_limit=1)
                    stop.wait(0.2)
                    continue
                result = process_message(body)
                if result is None:
                    log.warning("Invalid RabbitMQ task envelope discarded")
                    channel.basic_ack(method.delivery_tag)
                    continue
                # Acknowledge the task only after RabbitMQ confirms the result.
                channel.basic_publish(
                    exchange="", routing_key=RESULTS,
                    body=json.dumps(result, allow_nan=False).encode("utf-8"),
                    properties=pika.BasicProperties(content_type="application/json", delivery_mode=2),
                    mandatory=True)
                channel.basic_ack(method.delivery_tag)
                log.info("requestId=%s jobId=%s status=%s",
                         result["request_id"], result["job_id"], result["status"])
        except Exception as exc:
            log.warning("RabbitMQ connection interrupted: %s", type(exc).__name__)
            stop.wait(5)
        finally:
            if connection is not None and connection.is_open:
                connection.close()


def start_consumer():
    stop = threading.Event()
    thread = threading.Thread(target=consume, args=(stop,), name="rabbitmq-consumer", daemon=True)
    thread.start()
    return stop, thread
