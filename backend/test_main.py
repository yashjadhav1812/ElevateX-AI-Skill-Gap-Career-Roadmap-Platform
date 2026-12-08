"""Smoke tests for ElevateX FastAPI backend (uses temporary SQLite DB)."""
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

_TMP_DB = Path(tempfile.gettempdir()) / "elevatex_test.db"
if _TMP_DB.exists():
    _TMP_DB.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{_TMP_DB}"
os.environ["JWT_SECRET"] = "test-secret-key-for-elevatex-unit-tests"
os.environ["LLM_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402
from main import app  # noqa: E402

client = TestClient(app)


def test_health_and_frontend():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
    home = client.get("/")
    assert home.status_code == 200
    assert "ElevateX" in home.text


def test_auth_and_profile_state_roundtrip():
    email = "student@example.com"
    reg = client.post("/api/auth/register", json={"name": "Test Student", "email": email, "password": "password123"})
    assert reg.status_code == 201

    login = client.post("/api/auth/login", json={"email": email, "password": "password123"})
    assert login.status_code == 200
    tok = login.json()["access_token"]
    hdr = {"Authorization": f"Bearer {tok}"}

    me = client.get("/api/me", headers=hdr)
    assert me.status_code == 200
    assert me.json()["email"] == email

    payload = {
        "target_role": "Machine Learning Engineer",
        "hours_per_week": 10,
        "skills": {"Python": {"level": "Proficient", "verified": True}},
        "assessments": [{"skill": "Python", "score": 3, "total": 3, "passed": True, "level": "Proficient"}],
        "roadmap_done": {"p1:Machine Learning Engineer:Statistics": True},
        "projects": [{"title": "Churn Pipeline", "skills": ["Python"], "status": "Completed", "url": ""}],
        "certs": [],
        "activity": [1, 0, 2, 0, 0, 0, 0],
    }
    put_resp = client.put("/api/profile/state", json=payload, headers=hdr)
    assert put_resp.status_code == 200
    assert put_resp.json()["target_role"] == "Machine Learning Engineer"

    get_resp = client.get("/api/profile/state", headers=hdr)
    assert get_resp.status_code == 200
    assert get_resp.json()["skills"]["Python"]["verified"] is True


def test_ai_status_unconfigured_graceful():
    r = client.get("/api/ai/status")
    assert r.status_code == 200
    assert "agent_tools" in r.json()
    chat = client.post("/api/ai/chat", json={"message": "Explain my skill gaps"})
    assert chat.status_code == 200
    assert chat.json()["configured"] is False


if __name__ == "__main__":
    test_health_and_frontend()
    test_auth_and_profile_state_roundtrip()
    test_ai_status_unconfigured_graceful()
    print("All backend smoke tests passed.")
