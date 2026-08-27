"""Basic smoke tests for ProjectForge AI."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import unittest
import json
from app import app
from services.demo_engine import generate_blueprint, PRESETS
from services.component_db import COMPONENT_CATALOG, get_components_by_keywords

class TestComponentDB(unittest.TestCase):
    def test_catalog_not_empty(self):
        self.assertGreater(len(COMPONENT_CATALOG), 10)

    def test_keyword_search(self):
        results = get_components_by_keywords(["sensor", "display"])
        self.assertGreater(len(results), 0)

class TestDemoEngine(unittest.TestCase):
    def test_preset_irrigation(self):
        result = generate_blueprint("smart irrigation system for plants")
        self.assertTrue(result["success"])
        self.assertIn("blueprint", result)
        bp = result["blueprint"]
        self.assertIn("project_name", bp)
        self.assertIn("components", bp)
        self.assertGreater(len(bp["components"]), 0)

    def test_preset_gas_leak(self):
        result = generate_blueprint("gas leak detector alarm")
        self.assertTrue(result["success"])
        bp = result["blueprint"]
        self.assertIn("circuit_guidance", bp)

    def test_dynamic_synthesis(self):
        result = generate_blueprint("smart traffic light management system", domain="Robotics")
        self.assertTrue(result["success"])
        bp = result["blueprint"]
        self.assertIn("implementation_steps", bp)

class TestFlaskAPI(unittest.TestCase):
    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_home_page(self):
        r = self.client.get("/")
        self.assertEqual(r.status_code, 200)

    def test_health_endpoint(self):
        r = self.client.get("/api/health")
        data = json.loads(r.data)
        self.assertEqual(data["status"], "ok")
        self.assertIn("gemini_available", data)

    def test_presets_endpoint(self):
        r = self.client.get("/api/presets")
        data = json.loads(r.data)
        self.assertIn("presets", data)
        self.assertGreater(len(data["presets"]), 0)

    def test_analyze_endpoint_empty(self):
        r = self.client.post("/api/analyze",
                             data=json.dumps({}),
                             content_type="application/json")
        self.assertEqual(r.status_code, 400)

    def test_analyze_endpoint_irrigation(self):
        r = self.client.post("/api/analyze",
                             data=json.dumps({"idea": "automated soil moisture irrigation"}),
                             content_type="application/json")
        self.assertEqual(r.status_code, 200)
        data = json.loads(r.data)
        self.assertTrue(data["success"])
        self.assertIn("blueprint", data)

    def test_analyze_endpoint_custom(self):
        r = self.client.post("/api/analyze",
                             data=json.dumps({"idea": "smart parking lot occupancy detector", "domain": "IoT"}),
                             content_type="application/json")
        self.assertEqual(r.status_code, 200)
        data = json.loads(r.data)
        self.assertTrue(data["success"])

if __name__ == "__main__":
    print("\nRunning ProjectForge AI Tests...")
    unittest.main(verbosity=2)
