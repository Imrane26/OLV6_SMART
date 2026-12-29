FROM alpine:3.20
RUN apk add --no-cache python3 openssl
COPY generate.py /generate.py
ENTRYPOINT ["python3", "/generate.py"]
