import json
from pathlib import Path
import unittest
from monitoring.build_dashboard import dashboard, HOST_PANELS

ROOT = Path(__file__).resolve().parent / "monitoring" / "dashboards"


class MonitoringConfigTests(unittest.TestCase):
    def test_provisioned_dashboards_match_generator(self):
        self.assertEqual(json.loads((ROOT / "olv6-services.json").read_text(encoding="utf-8")), dashboard())
        self.assertEqual(json.loads((ROOT / "olv6-host.json").read_text(encoding="utf-8")),
                         dashboard(HOST_PANELS, "olv6-host", "OLV6 — Hôte et conteneurs"))

    def test_panels_use_provisioned_datasource(self):
        for panel in dashboard()["panels"]:
            self.assertEqual(panel["datasource"]["uid"], "prometheus")
            self.assertTrue(panel["targets"][0]["expr"])


if __name__ == "__main__":
    unittest.main()
