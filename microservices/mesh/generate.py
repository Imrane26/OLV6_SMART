"""Provision local certificates and static Envoy configurations for the HTTP mesh."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

SERVICES = {
    "tracking": ("tree-tracking-service", 8001, 18001),
    "change": ("change-analysis-service", 8002, 18002),
    "risk": ("decline-risk-service", 8003, 18003),
    "inspection": ("field-inspection-service", 8004, 18004),
    "worker": ("change-detection-worker", 8005, 18005),
}
CONFIG_DIR = Path(os.environ.get("MESH_CONFIG_DIR", "/config"))


def openssl(*args):
    subprocess.run(["openssl", *map(str, args)], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def certificates():
    names = [*SERVICES, "gateway", "prometheus"]
    if all((Path("/certs") / n / "key.pem").is_file() and
           (Path("/certs") / n / "cert.pem").is_file() and
           (Path("/certs") / n / "ca.pem").is_file() for n in names):
        return
    # The CA private key exists only during provisioning.
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-sha256",
                "-days", "365", "-subj", "/CN=OLV6 local mesh CA",
                "-addext", "basicConstraints=critical,CA:TRUE",
                "-addext", "keyUsage=critical,keyCertSign,cRLSign",
                "-keyout", root / "ca.key", "-out", root / "ca.pem")
        for name in names:
            dest = Path("/certs") / name
            dest.mkdir(parents=True, exist_ok=True)
            dns = SERVICES[name][0] if name in SERVICES else {"gateway": "api-gateway", "prometheus": "prometheus"}[name]
            ext = root / "extensions.cnf"
            ext.write_text(f"subjectAltName=DNS:{dns}\nbasicConstraints=critical,CA:FALSE\n"
                           "keyUsage=critical,digitalSignature,keyEncipherment\n"
                           "extendedKeyUsage=serverAuth,clientAuth\n")
            openssl("req", "-new", "-newkey", "rsa:2048", "-nodes",
                    "-subj", f"/CN={dns}", "-keyout", dest / "key.pem",
                    "-out", root / "leaf.csr")
            openssl("x509", "-req", "-in", root / "leaf.csr", "-CA", root / "ca.pem",
                    "-CAkey", root / "ca.key", "-CAcreateserial", "-days", "365",
                    "-sha256", "-extfile", ext, "-out", dest / "cert.pem")
            (dest / "ca.pem").write_bytes((root / "ca.pem").read_bytes())
            os.chmod(dest / "key.pem", 0o644)


def typed(name, type_name, **fields):
    return {"name": name, "typed_config": {"@type": "type.googleapis.com/" + type_name, **fields}}


def socket(host, port):
    return {"socket_address": {"address": host, "port_value": port}}


def tls_context(downstream=False, peer=None):
    validation = {"trusted_ca": {"filename": "/certs/ca.pem"}}
    if peer:
        validation["match_typed_subject_alt_names"] = [
            {"san_type": "DNS", "matcher": {"exact": peer}}]
    common = {
        "tls_certificates": [{"certificate_chain": {"filename": "/certs/cert.pem"},
                              "private_key": {"filename": "/certs/key.pem"}}],
        "validation_context": validation,
    }
    kind = "DownstreamTlsContext" if downstream else "UpstreamTlsContext"
    cfg = {"common_tls_context": common}
    if downstream:
        cfg["require_client_certificate"] = True
    elif peer:
        cfg["sni"] = peer
    return typed("envoy.transport_sockets.tls",
                 "envoy.extensions.transport_sockets.tls.v3." + kind, **cfg)


def cluster(name, host, port, secure=False):
    result = {
        "name": name, "connect_timeout": "3s", "type": "STATIC" if host == "127.0.0.1" else "STRICT_DNS",
        "lb_policy": "ROUND_ROBIN",
        "load_assignment": {"cluster_name": name, "endpoints": [
            {"lb_endpoints": [{"endpoint": {"address": socket(host, port)}}]}]},
    }
    if secure:
        result["transport_socket"] = tls_context(peer=host)
    return result


def jwt_filter(legacy=False):
    public = ([{"path": p} for p in ("/health", "/ready", "/metrics", "/actuator/prometheus")] +
              [{"prefix": p} for p in ("/v3/api-docs", "/swagger-ui/", "/webjars/")]) if legacy else [
                  {"path": "/auth/login"},
                  *[{"path": f"/{service}/{endpoint}"} for service in
                    ("tracking", "changes", "risk", "inspections", "worker")
                    for endpoint in ("health", "ready")],
                  *[{"prefix": f"/{service}/{path}"} for service in
                    ("tracking", "changes", "risk", "inspections")
                    for path in ("v3/api-docs", "swagger-ui/", "webjars/")]]
    rules = [{"match": match, "requires": {}} for match in public]
    rules.append({"match": {"prefix": "/"}, "requires": {"provider_name": "olv6"}})
    return typed("envoy.filters.http.jwt_authn",
                 "envoy.extensions.filters.http.jwt_authn.v3.JwtAuthentication",
                 providers={"olv6": {"issuer": "olv6-auth", "audiences": ["olv6-api"],
                    "forward": True, "payload_in_metadata": "jwt_payload",
                    "from_headers": [{"name": "authorization", "value_prefix": "Bearer "}],
                    "remote_jwks": {"http_uri": {"uri": "http://auth-service:18006/jwks",
                         "cluster": "auth_jwks", "timeout": "5s"}, "cache_duration": "300s"}}},
                 rules=rules)


def farmer_access_filter():
    # The public gateway exposes only the scoped, read-only farmer view.
    # The internal listener is not published to the host.
    code = """
function envoy_on_request(handle)
  local metadata = handle:streamInfo():dynamicMetadata():get("envoy.filters.http.jwt_authn")
  local payload = metadata and metadata["jwt_payload"]
  if payload and payload["role"] == "AGRICULTEUR" then
    local headers = handle:headers()
    local path = string.match(headers:get(":path") or "", "^[^?]*")
    if headers:get(":method") ~= "GET" or path ~= "/auth/farm-data" then
      handle:respond({[":status"] = "403", ["content-type"] = "application/json"},
                     '{"error":"Accès réservé aux parcelles affectées"}')
    end
  end
end
"""
    return typed("envoy.filters.http.lua", "envoy.extensions.filters.http.lua.v3.Lua",
                 default_source_code={"inline_string": code})


def listener(name, port, routes, secure=False, rate_limit=False, authenticate=False, legacy=False,
             restrict_farmer=False):
    filters = []
    if rate_limit:
        filters.append(typed("envoy.filters.http.local_ratelimit",
                             "envoy.extensions.filters.http.local_ratelimit.v3.LocalRateLimit",
                             stat_prefix="gateway_rate",
                             token_bucket={"max_tokens": 100, "tokens_per_fill": 100,
                                           "fill_interval": "1s"},
                             filter_enabled={"runtime_key": "enabled", "default_value":
                                             {"numerator": 100, "denominator": "HUNDRED"}},
                             filter_enforced={"runtime_key": "enforced", "default_value":
                                              {"numerator": 100, "denominator": "HUNDRED"}}))
    if authenticate:
        filters.append(jwt_filter(legacy))
    if restrict_farmer:
        filters.append(farmer_access_filter())
    filters.append(typed("envoy.filters.http.router", "envoy.extensions.filters.http.router.v3.Router"))
    manager = typed("envoy.filters.network.http_connection_manager",
                    "envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager",
                    stat_prefix=name, use_remote_address=True, preserve_external_request_id=True,
                    access_log=[typed("envoy.access_loggers.stdout",
                                      "envoy.extensions.access_loggers.stream.v3.StdoutAccessLog")],
                    route_config={"name": name, "virtual_hosts": [
                        {"name": name, "domains": ["*"], "routes": routes}]},
                    http_filters=filters)
    chain = {"filters": [manager]}
    if secure:
        chain["transport_socket"] = tls_context(downstream=True)
    return {"name": name, "address": socket("0.0.0.0", port), "filter_chains": [chain]}


def route(prefix, target, rewrite=None):
    action = {"cluster": target, "timeout": "90s"}
    if rewrite:
        action["prefix_rewrite"] = rewrite
    return {"match": {"prefix": prefix}, "route": action}


def write_config(name, listeners, clusters):
    config = {"static_resources": {"listeners": listeners, "clusters": clusters}}
    if name == "gateway":
        config["admin"] = {"address": socket("127.0.0.1", 9901), "access_log_path": "/dev/null"}
    (CONFIG_DIR / (name + ".json")).write_text(json.dumps(config, indent=2))


def configs():
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    gateway_clusters = [cluster(key, host, port, True)
                        for key, (host, port, _) in SERVICES.items()]
    gateway_listeners = [
        listener("legacy_" + key, port, [route("/", key)], rate_limit=True, authenticate=True, legacy=True, restrict_farmer=True)
        for key, (_, port, _) in SERVICES.items()]
    prefixes = {"tracking": "tracking", "changes": "change", "risk": "risk",
                "inspections": "inspection", "worker": "worker"}
    routes = [{"match": {"path": "/auth/" + path},
               "route": {"cluster": "auth_jwks", "prefix_rewrite": "/" + path, "timeout": "15s"}}
              for path in ("login", "users", "farm-data")]
    routes.append(route("/auth/users/", "auth_jwks", "/users/"))
    routes += [route("/" + prefix + "/", key, "/") for prefix, key in prefixes.items()]
    routes.append({"match": {"prefix": "/"}, "direct_response": {"status": 404}})
    gateway_listeners.append(listener("gateway", 8080, routes, rate_limit=True, authenticate=True, restrict_farmer=True))
    gateway_listeners.append(listener("internal_data", 18080, routes, rate_limit=True, authenticate=True))
    gateway_clusters.append(cluster("auth_jwks", "auth-service", 18006))
    gateway_clusters.append(cluster("envoy_admin", "127.0.0.1", 9901))
    metrics_route = {"match": {"path": "/metrics"},
                     "route": {"cluster": "envoy_admin", "prefix_rewrite": "/stats/prometheus"}}
    gateway_listeners.append(listener("gateway_metrics", 19090, [
        metrics_route, {"match": {"prefix": "/"}, "direct_response": {"status": 404}}]))
    write_config("gateway", gateway_listeners, gateway_clusters)
    for key, (_, port, app_port) in SERVICES.items():
        listeners = [listener(key + "_in", port, [route("/", "application")], secure=True)]
        clusters = [cluster("application", "127.0.0.1", app_port)]
        if key == "change":
            outbound = listener("worker_out", 15005, [route("/", "worker")])
            outbound["address"] = socket("127.0.0.1", 15005)
            listeners.append(outbound)
            clusters.append(cluster("worker", SERVICES["worker"][0], 8005, True))
        write_config(key, listeners, clusters)


if __name__ == "__main__":
    certificates()
    configs()
