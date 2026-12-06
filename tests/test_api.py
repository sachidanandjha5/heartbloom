import json
import os
import sys
import tempfile
import unittest

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend import auth, config, database, main
from backend.models import User


class TestHeartBloomMLBackend(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self._orig_db = config.settings.DATABASE_URL
        db_file = os.path.join(self._tmp.name, "test_heart.db").replace(os.sep, "/")
        database.reconfigure_database(f"sqlite:///{db_file}")
        self._ctx = TestClient(main.app)
        self.client = self._ctx.__enter__()

    def tearDown(self):
        self._ctx.__exit__(None, None, None)
        database.reconfigure_database(self._orig_db)
        self._tmp.cleanup()

    def test_health_and_pickle_files_not_public(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["app"], "HeartBloom")
        self.assertEqual(body["model_type"], "KNeighborsClassifier")
        self.assertEqual(body["n_neighbors"], 5)
        self.assertEqual(len(body["feature_columns"]), 15)

        self.assertEqual(self.client.get("/KNN_heart.pkl").status_code, 404)
        self.assertEqual(self.client.get("/scaler.pkl").status_code, 404)
        self.assertEqual(self.client.get("/columns.pkl").status_code, 404)

    def test_browser_refresh_on_spa_routes_serves_html_not_json(self):
        html_headers = {"Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"}
        for path in ("/", "/login", "/dashboard", "/predict", "/history", "/result/1", "/profile"):
            res = self.client.get(path, headers=html_headers)
            self.assertEqual(res.status_code, 200, f"{path} refresh failed")
            self.assertIn("text/html", res.headers.get("content-type", ""))
            self.assertIn("HeartBloom", res.text)

        # /api/profile always enforces JSON API auth even if Accept includes text/html
        self.assertEqual(self.client.get("/api/profile", headers=html_headers).status_code, 401)

    def test_legacy_auth_endpoints_removed(self):
        self.assertEqual(self.client.get("/auth/send-otp").status_code, 404)
        self.assertEqual(self.client.get("/auth/google/login").status_code, 404)
        self.assertEqual(self.client.get("/auth/google/status").status_code, 404)

    def test_private_routes_require_valid_credentials_and_prevent_account_takeover(self):
        sample_payload = {
            "age": 54, "sex": "M", "chest_pain_type": "ASY", "resting_bp": 140, "cholesterol": 240,
            "fasting_bs": 0, "resting_ecg": "Normal", "max_hr": 135, "exercise_angina": "N", "oldpeak": 1.2, "st_slope": "Flat",
        }
        # Unauthenticated requests rejected across all protected endpoints
        self.assertEqual(self.client.get("/auth/me").status_code, 401)
        self.assertEqual(self.client.get("/profile").status_code, 401)
        self.assertEqual(self.client.put("/profile", json={"full_name": "Hacker"}).status_code, 401)
        self.assertEqual(self.client.post("/predict", json=sample_payload).status_code, 401)
        self.assertEqual(self.client.get("/predictions").status_code, 401)
        self.assertEqual(self.client.get("/predictions/1").status_code, 401)
        self.assertEqual(self.client.delete("/predictions/1").status_code, 401)

        # Forged session cookie rejected
        self.client.cookies.set(auth.SESSION_COOKIE_NAME, "forged.jwt.token")
        self.assertEqual(self.client.get("/auth/me").status_code, 401)
        self.client.cookies.clear()

        # Existing email without password cannot be claimed via /auth/register or /auth/login
        with database.SessionLocal() as db:
            db.add(User(full_name="Protected Legacy", email="legacy@example.com", password_hash=None))
            db.commit()

        self.assertEqual(
            self.client.post(
                "/auth/register",
                json={"full_name": "Attacker", "email": "legacy@example.com", "password": "attacker123"},
            ).status_code,
            409,
        )
        self.assertEqual(
            self.client.post(
                "/auth/login",
                json={"email": "legacy@example.com", "password": "attacker123"},
            ).status_code,
            401,
        )

    def test_concurrent_multi_user_dashboards_ml_predictions_and_strict_isolation(self):
        # Register User 1 in Browser Session 1
        with TestClient(main.app) as client_u1, TestClient(main.app) as client_u2:
            r1 = client_u1.post(
                "/auth/register",
                json={"full_name": "Alice Bloom", "email": "alice@example.com", "password": "alicePass123"},
            )
            self.assertEqual(r1.status_code, 201)
            self.assertIn("no-store", r1.headers.get("cache-control", "").lower())
            u1_id = r1.json()["user"]["user_id"]

            # Verify hashed password stored
            with database.SessionLocal() as db:
                row = db.query(User).filter(User.user_id == u1_id).first()
                self.assertTrue(row.password_hash.startswith("pbkdf2_sha256$"))
                self.assertNotEqual(row.password_hash, "alicePass123")

            # Register User 2 simultaneously in Browser Session 2
            r2 = client_u2.post(
                "/auth/register",
                json={"full_name": "Bob Care", "email": "bob@example.com", "password": "bobPass456"},
            )
            self.assertEqual(r2.status_code, 201)
            u2_id = r2.json()["user"]["user_id"]
            self.assertNotEqual(u1_id, u2_id)

            # Wrong password cannot access Alice or Bob
            self.assertEqual(
                self.client.post("/auth/login", json={"email": "alice@example.com", "password": "bobPass456"}).status_code,
                401,
            )

            # Both users update their own independent profiles
            p1 = client_u1.put("/profile", json={"full_name": "Alice Updated", "age": 62, "height_cm": 168, "weight_kg": 64})
            p2 = client_u2.put("/profile", json={"full_name": "Bob Updated", "age": 28, "height_cm": 180, "weight_kg": 75})
            self.assertEqual(p1.json()["age"], 62)
            self.assertEqual(p2.json()["age"], 28)
            self.assertEqual(client_u1.get("/profile").json()["full_name"], "Alice Updated")
            self.assertEqual(client_u2.get("/profile").json()["full_name"], "Bob Updated")

            # Alice creates elevated-risk prediction; Bob creates low-risk prediction
            alice_pred = client_u1.post(
                "/predict",
                json={
                    "age": 62, "sex": "M", "chest_pain_type": "ASY", "resting_bp": 160, "cholesterol": 310,
                    "fasting_bs": 1, "resting_ecg": "ST", "max_hr": 108, "exercise_angina": "Y", "oldpeak": 2.4, "st_slope": "Flat",
                },
            )
            self.assertEqual(alice_pred.status_code, 201)
            self.assertEqual(alice_pred.json()["prediction_result"], 1)
            self.assertEqual(alice_pred.json()["risk_category"], "Elevated Risk Indicator")
            self.assertNotIn("Class", alice_pred.json()["risk_category"])
            alice_pred_id = alice_pred.json()["prediction_id"]

            bob_pred = client_u2.post(
                "/predict",
                json={
                    "age": 28, "sex": "F", "chest_pain_type": "ATA", "resting_bp": 115, "cholesterol": 185,
                    "fasting_bs": 0, "resting_ecg": "Normal", "max_hr": 175, "exercise_angina": "N", "oldpeak": 0.0, "st_slope": "Up",
                },
            )
            self.assertEqual(bob_pred.status_code, 201)
            self.assertEqual(bob_pred.json()["prediction_result"], 0)
            self.assertEqual(bob_pred.json()["risk_category"], "Lower Risk Indicator")
            bob_pred_id = bob_pred.json()["prediction_id"]

            # Each user ONLY sees their own prediction history & cannot access or delete the other user's record
            alice_list = client_u1.get("/predictions").json()
            bob_list = client_u2.get("/predictions").json()
            self.assertEqual([item["prediction_id"] for item in alice_list], [alice_pred_id])
            self.assertEqual([item["prediction_id"] for item in bob_list], [bob_pred_id])

            self.assertEqual(client_u2.get(f"/predictions/{alice_pred_id}").status_code, 404)
            self.assertEqual(client_u2.delete(f"/predictions/{alice_pred_id}").status_code, 404)
            self.assertEqual(client_u1.get(f"/predictions/{bob_pred_id}").status_code, 404)
            self.assertEqual(client_u1.delete(f"/predictions/{bob_pred_id}").status_code, 404)

            # Logging out Alice revokes Alice's session without affecting Bob's dashboard
            self.assertEqual(client_u1.post("/auth/logout").status_code, 200)
            self.assertEqual(client_u1.get("/predictions").status_code, 401)
            self.assertEqual(len(client_u2.get("/predictions").json()), 1)

            # Alice logs back in with exact ID + password -> regains access to Alice's dashboard
            relogin = client_u1.post("/auth/login", json={"email": "alice@example.com", "password": "alicePass123"})
            self.assertEqual(relogin.status_code, 200)
            self.assertEqual(len(client_u1.get("/predictions").json()), 1)
            self.assertEqual(client_u1.get("/predictions").json()[0]["prediction_id"], alice_pred_id)


if __name__ == "__main__":
    unittest.main()
