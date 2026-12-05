from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_agents():
    response = client.get("/api/agents")
    assert response.status_code == 200
    assert len(response.json()["agents"]) >= 10
