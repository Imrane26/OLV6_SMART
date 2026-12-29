import unittest
from services.comparison import compare
from services.worker import analyze


class ComparisonTests(unittest.TestCase):
    def test_short_series(self):
        result = compare([0.8, 0.5, 0.3])
        self.assertEqual(result["baseline"]["alert_indices"], [1, 2])
        self.assertTrue(result["cusum"]["alert_indices"])
        self.assertFalse(result["isolation_forest"]["available"])

    def test_forest_and_worker(self):
        series = [.76, .75, .74, .73, .71, .69, .65, .54]
        result = analyze({"trees": [{"tree_id": "T1", "series": series,
                                     "indicators": {"vigor_loss": .11}}]})
        comparison = result["trees"][0]["details"]["comparison"]
        self.assertTrue(comparison["isolation_forest"]["available"])
        self.assertTrue(comparison["isolation_forest"]["alert_indices"])

    def test_invalid_series(self):
        for series in ([.5], [0, 2], [0, float("nan")]):
            with self.assertRaises(ValueError):
                compare(series)

    def test_recovery_requires_a_later_observation(self):
        for series, status in [
            ([.8, .5], "recuperation_non_evaluable"),
            ([.8, .5, .77], "baisse_avec_recuperation"),
            ([.8, .5, .55], "baisse_sans_recuperation_observee"),
            ([.7, .6, .65], "baisse_avec_recuperation"),
            ([.8, .79, .78], "aucune_baisse_significative"),
        ]:
            self.assertEqual(compare(series)["recovery"]["status"], status)


if __name__ == "__main__":
    unittest.main()
