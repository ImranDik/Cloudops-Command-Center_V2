from app.main import create_app


def test_healthcheck():
    app = create_app()
    client = app.test_client()

    response = client.get("/healthcheck")

    assert response.status_code == 200

    data = response.get_json()

    assert data["status"] == "healthy"
    assert "environment" in data
    assert "version" in data
    assert "commitId" in data


def test_pingdom():
    app = create_app()
    client = app.test_client()

    response = client.get("/pingdom")

    assert response.status_code == 200


def test_info():
    app = create_app()
    client = app.test_client()

    response = client.get("/info")

    assert response.status_code == 200


def test_deployment():
    app = create_app()
    client = app.test_client()

    response = client.get("/deployment")

    assert response.status_code == 200