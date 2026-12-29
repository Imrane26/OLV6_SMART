import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from mesh import generate


class MeshConfigTests(unittest.TestCase):
    def test_proxy_and_gateway_configuration(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(generate, "CONFIG_DIR", Path(folder)):
            generate.configs()
            gateway = json.loads((Path(folder) / "gateway.json").read_text())["static_resources"]
            services = [c for c in gateway["clusters"] if c["name"] not in ("envoy_admin", "auth_jwks")]
            self.assertEqual(len(services), 5)
            self.assertTrue(all("transport_socket" in c for c in services))
            gateway_listener = next(l for l in gateway["listeners"] if l["name"] == "gateway")
            filters = gateway_listener["filter_chains"][0]["filters"][0]["typed_config"]["http_filters"]
            jwt = next(f["typed_config"] for f in filters if f["name"] == "envoy.filters.http.jwt_authn")
            self.assertEqual(jwt["providers"]["olv6"]["issuer"], "olv6-auth")
            self.assertEqual(jwt["rules"][-1]["requires"]["provider_name"], "olv6")
            self.assertTrue(any(r["match"] == {"path": "/auth/login"} for r in jwt["rules"]))
            self.assertFalse(any(r["match"] == {"path": "/auth/users"} for r in jwt["rules"]))
            self.assertTrue(any(c["name"] == "auth_jwks" for c in gateway["clusters"]))
            self.assertEqual(jwt["providers"]["olv6"]["payload_in_metadata"], "jwt_payload")
            self.assertTrue(any(f["name"] == "envoy.filters.http.lua" for f in filters))
            internal = next(l for l in gateway["listeners"] if l["name"] == "internal_data")
            internal_filters = internal["filter_chains"][0]["filters"][0]["typed_config"]["http_filters"]
            self.assertFalse(any(f["name"] == "envoy.filters.http.lua" for f in internal_filters))
            for listener in gateway["listeners"]:
                if listener["name"].startswith("legacy_"):
                    names = [f["name"] for f in listener["filter_chains"][0]["filters"][0]["typed_config"]["http_filters"]]
                    self.assertIn("envoy.filters.http.lua", names)
            change = json.loads((Path(folder) / "change.json").read_text())["static_resources"]
            inbound, outbound = change["listeners"]
            tls = inbound["filter_chains"][0]["transport_socket"]["typed_config"]
            self.assertTrue(tls["require_client_certificate"])
            self.assertEqual(outbound["address"]["socket_address"]["address"], "127.0.0.1")
            worker = next(c for c in change["clusters"] if c["name"] == "worker")
            self.assertEqual(worker["transport_socket"]["typed_config"]["sni"], "change-detection-worker")


if __name__ == "__main__":
    unittest.main()
