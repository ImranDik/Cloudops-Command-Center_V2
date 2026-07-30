from datetime import datetime, timezone

import pytest
from flask_jwt_extended import create_access_token
from werkzeug.security import generate_password_hash

from app.extensions import db
from app.main import create_app
from app.models import (
    AntiCheatDetection,
    AntiCheatEvidence,
    MatchmakingQueue,
    MatchmakingSession,
    User,
)


@pytest.fixture()
def app():
    application = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
            "LOCAL_BOOTSTRAP_DATABASE": False,
            "JWT_SECRET_KEY": "game-operations-test-key-at-least-32-bytes",
        }
    )
    with application.app_context():
        db.create_all()
        for username, role in (
            ("viewer", "viewer"),
            ("user", "user"),
            ("moderator", "moderator"),
            ("engineer", "engineer"),
            ("admin", "admin"),
            ("ranked_a", "viewer"),
            ("ranked_b", "viewer"),
            ("ranked_c", "viewer"),
        ):
            db.session.add(
                User(
                    username=username,
                    email=f"{username}@example.com",
                    password_hash=generate_password_hash("a secure test passphrase"),
                    role=role,
                )
            )
        db.session.commit()
    yield application
    with application.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def headers(app):
    def make(role):
        with app.app_context():
            user = User.query.filter_by(username=role).one()
            token = create_access_token(
                identity=str(user.id),
                additional_claims={"username": user.username, "role": user.role},
            )
        return {"Authorization": f"Bearer {token}"}

    return make


def test_game_routes_require_authentication(client):
    for path in (
        "/game/player-reports",
        "/game/matchmaking/queues",
        "/game/updates",
        "/game/anti-cheat/detections",
        "/game/support/tickets",
        "/game/analytics/overview",
        "/jumper/analytics",
    ):
        assert client.get(path).status_code == 401


def test_player_report_creation_filtering_permissions_and_notes(
    client, app, headers
):
    assert (
        client.post(
            "/game/player-reports",
            headers=headers("viewer"),
            json={
                "reported_player": "TargetPlayer",
                "category": "cheating",
                "severity": "high",
                "reason": "Suspicious aim",
                "description": "Repeated impossible aim corrections.",
            },
        ).status_code
        == 403
    )

    response = client.post(
        "/game/player-reports",
        headers=headers("user"),
        json={
            "reported_player": "TargetPlayer",
            "reporter": "spoofed-name",
            "category": "cheating",
            "severity": "high",
            "reason": "Suspicious aim",
            "description": "Repeated impossible aim corrections.",
            "platform": "PC",
            "game_version": "2.4.1",
        },
    )
    assert response.status_code == 201
    report = response.get_json()
    assert report["reporter"]["username"] == "user"
    assert report["report_number"] == "PR-000001"

    filtered = client.get(
        "/game/player-reports?search=target&severity=high&category=cheating",
        headers=headers("user"),
    )
    assert filtered.status_code == 200
    assert filtered.get_json()["pagination"]["total"] == 1

    forbidden = client.put(
        f"/game/player-reports/{report['id']}",
        headers=headers("user"),
        json={"status": "investigating"},
    )
    assert forbidden.status_code == 403

    missing_confirmation = client.put(
        f"/game/player-reports/{report['id']}",
        headers=headers("moderator"),
        json={"status": "actioned"},
    )
    assert missing_confirmation.status_code == 400

    with app.app_context():
        moderator_id = User.query.filter_by(username="moderator").one().id
    updated = client.put(
        f"/game/player-reports/{report['id']}",
        headers=headers("moderator"),
        json={
            "status": "actioned",
            "confirmed": True,
            "assigned_to_id": moderator_id,
        },
    )
    assert updated.status_code == 200
    assert updated.get_json()["status"] == "actioned"
    assert updated.get_json()["assigned_to"]["username"] == "moderator"

    note = client.post(
        f"/game/player-reports/{report['id']}/notes",
        headers=headers("moderator"),
        json={"body": "Evidence reviewed and retained."},
    )
    assert note.status_code == 201
    viewer_details = client.get(
        f"/game/player-reports/{report['id']}", headers=headers("user")
    )
    assert "notes" not in viewer_details.get_json()

    moderator_details = client.get(
        f"/game/player-reports/{report['id']}", headers=headers("moderator")
    )
    assert (
        moderator_details.get_json()["notes"][0]["body"]
        == "Evidence reviewed and retained."
    )


def test_matchmaking_filters_and_role_protected_queue_controls(
    client, app, headers
):
    with app.app_context():
        queue = MatchmakingQueue(
            name="Ranked",
            game_mode="ranked",
            region="OCE",
            queued_players=42,
            avg_wait_seconds=210,
            target_skill_min=1000,
            target_skill_max=1600,
            status="active",
        )
        db.session.add(queue)
        db.session.flush()
        db.session.add(
            MatchmakingSession(
                queue_id=queue.id,
                session_id="match-session-1",
                region="OCE",
                game_mode="ranked",
                players_matched=10,
                wait_seconds=72,
                skill_spread=120,
            )
        )
        db.session.commit()
        queue_id = queue.id

    listing = client.get(
        "/game/matchmaking/queues?region=OCE&mode=ranked",
        headers=headers("viewer"),
    )
    assert listing.status_code == 200
    assert listing.get_json()["items"][0]["health"] == "unhealthy"

    assert (
        client.post(
            f"/game/matchmaking/queues/{queue_id}/pause",
            headers=headers("viewer"),
        ).status_code
        == 403
    )
    paused = client.post(
        f"/game/matchmaking/queues/{queue_id}/pause",
        headers=headers("engineer"),
    )
    assert paused.status_code == 200
    assert paused.get_json()["status"] == "paused"
    resumed = client.post(
        f"/game/matchmaking/queues/{queue_id}/resume",
        headers=headers("admin"),
    )
    assert resumed.status_code == 200
    assert resumed.get_json()["status"] == "active"

    sessions = client.get(
        "/game/matchmaking/sessions?region=OCE&mode=ranked",
        headers=headers("viewer"),
    )
    assert sessions.get_json()["pagination"]["total"] == 1


def test_game_update_lifecycle_validation_and_permissions(client, headers):
    payload = {
        "version": "2.5.0",
        "title": "Arena update",
        "environment": "production",
        "patch_notes": "Adds the new arena and fixes queue stability.",
    }
    assert (
        client.post(
            "/game/updates", headers=headers("viewer"), json=payload
        ).status_code
        == 403
    )
    created = client.post(
        "/game/updates", headers=headers("engineer"), json=payload
    )
    assert created.status_code == 201
    update_id = created.get_json()["id"]

    duplicate = client.post(
        "/game/updates", headers=headers("engineer"), json=payload
    )
    assert duplicate.status_code == 409
    no_confirmation = client.post(
        f"/game/updates/{update_id}/publish",
        headers=headers("engineer"),
        json={},
    )
    assert no_confirmation.status_code == 400
    published = client.post(
        f"/game/updates/{update_id}/publish",
        headers=headers("engineer"),
        json={"confirmed": True},
    )
    assert published.status_code == 200
    assert published.get_json()["status"] == "rolling_out"

    completed = client.put(
        f"/game/updates/{update_id}",
        headers=headers("engineer"),
        json={"rollout_percentage": 100},
    )
    assert completed.status_code == 200
    assert completed.get_json()["status"] == "completed"
    rolled_back = client.post(
        f"/game/updates/{update_id}/rollback",
        headers=headers("admin"),
        json={"confirmed": True},
    )
    assert rolled_back.status_code == 200
    assert rolled_back.get_json()["status"] == "rolled_back"


def test_anti_cheat_review_and_simulated_action_audit(client, app, headers):
    with app.app_context():
        detection = AntiCheatDetection(
            player_name="Suspect",
            detection_type="aim_assistance",
            confidence=98.5,
            severity="critical",
            game_session_id="session-77",
            status="pending",
        )
        db.session.add(detection)
        db.session.flush()
        db.session.add(
            AntiCheatEvidence(
                detection_id=detection.id,
                evidence_type="telemetry",
                summary="Aim delta exceeds the configured threshold.",
                metadata_json={"sample_count": 120},
            )
        )
        db.session.commit()
        detection_id = detection.id

    listing = client.get(
        "/game/anti-cheat/detections?severity=critical",
        headers=headers("viewer"),
    )
    assert listing.status_code == 200
    assert listing.get_json()["summary"]["high_severity"] == 1
    assert (
        client.put(
            f"/game/anti-cheat/detections/{detection_id}/status",
            headers=headers("viewer"),
            json={"status": "reviewing"},
        ).status_code
        == 403
    )
    reviewed = client.put(
        f"/game/anti-cheat/detections/{detection_id}/status",
        headers=headers("moderator"),
        json={"status": "confirmed"},
    )
    assert reviewed.status_code == 200
    assert reviewed.get_json()["reviewer"] == "moderator"

    missing_confirmation = client.post(
        f"/game/anti-cheat/detections/{detection_id}/actions",
        headers=headers("moderator"),
        json={"action": "warning", "reason": "Reviewed evidence"},
    )
    assert missing_confirmation.status_code == 400
    action = client.post(
        f"/game/anti-cheat/detections/{detection_id}/actions",
        headers=headers("moderator"),
        json={
            "action": "temporary_suspension",
            "reason": "Reviewed telemetry supports the detection.",
            "confirmed": True,
        },
    )
    assert action.status_code == 201
    assert action.get_json()["action"]["simulated"] is True
    assert "no external account" in action.get_json()["message"]


def test_game_support_messages_assignment_and_role_controls(client, app, headers):
    created = client.post(
        "/game/support/tickets",
        headers=headers("viewer"),
        json={
            "subject": "Unable to join ranked games",
            "description": "Queue returns an error after ten seconds.",
            "priority": "high",
            "category": "matchmaking",
            "player_name": "viewer",
        },
    )
    assert created.status_code == 201
    ticket_id = created.get_json()["id"]

    forbidden_note = client.post(
        f"/game/support/tickets/{ticket_id}/messages",
        headers=headers("viewer"),
        json={"body": "private", "message_type": "internal_note"},
    )
    assert forbidden_note.status_code == 403

    with app.app_context():
        moderator_id = User.query.filter_by(username="moderator").one().id
    updated = client.put(
        f"/game/support/tickets/{ticket_id}",
        headers=headers("moderator"),
        json={"status": "in_progress", "assigned_to_id": moderator_id},
    )
    assert updated.status_code == 200
    assert updated.get_json()["assigned_to"]["username"] == "moderator"

    note = client.post(
        f"/game/support/tickets/{ticket_id}/messages",
        headers=headers("moderator"),
        json={"body": "Escalated to the queue team.", "message_type": "internal_note"},
    )
    assert note.status_code == 201
    moderator_details = client.get(
        f"/game/support/tickets/{ticket_id}", headers=headers("moderator")
    )
    assert len(moderator_details.get_json()["messages"]) == 2
    viewer_details = client.get(
        f"/game/support/tickets/{ticket_id}", headers=headers("viewer")
    )
    assert len(viewer_details.get_json()["messages"]) == 1


def test_analytics_empty_datasets_filters_and_authenticated_ingestion(
    client, headers
):
    empty = client.get("/game/analytics/overview", headers=headers("viewer"))
    assert empty.status_code == 200
    assert empty.get_json()["summary"]["total_active_players"] == 0
    assert (
        client.get(
            "/game/analytics/activity", headers=headers("viewer")
        ).get_json()["items"]
        == []
    )

    invalid = client.get(
        "/game/analytics/overview?date_from=not-a-date",
        headers=headers("viewer"),
    )
    assert invalid.status_code == 400
    reversed_range = client.get(
        "/game/analytics/overview?date_from=2026-08-01&date_to=2026-07-01",
        headers=headers("viewer"),
    )
    assert reversed_range.status_code == 400

    event = client.post(
        "/game/analytics/events",
        headers=headers("viewer"),
        json={
            "user_id": 999999,
            "event_type": "player_active",
            "game": "Nebula Arena",
            "game_mode": "ranked",
            "region": "OCE",
            "platform": "PC",
            "environment": "production",
            "version": "2.5.0",
            "session_id": "analytics-session",
            "duration_seconds": 120,
            "metadata": {"source": "test"},
            "occurred_at": datetime.now(timezone.utc).isoformat(),
        },
    )
    assert event.status_code == 201
    assert "user_id" not in event.get_json()

    overview = client.get(
        "/game/analytics/overview?environment=production&region=OCE",
        headers=headers("viewer"),
    )
    assert overview.get_json()["summary"]["total_active_players"] == 1
    distribution = client.get(
        "/game/analytics/distribution?environment=production",
        headers=headers("viewer"),
    )
    assert distribution.get_json()["regions"] == [{"label": "OCE", "value": 1}]


def test_jumper_result_validation_persistence_and_deterministic_leaderboard(
    client, headers
):
    invalid = client.post(
        "/jumper/results",
        headers=headers("ranked_a"),
        json={
            "score": -1,
            "coins": 0,
            "level": 1,
            "completion_time": 10,
            "completed": True,
        },
    )
    assert invalid.status_code == 400
    invalid_boolean = client.post(
        "/jumper/results",
        headers=headers("ranked_a"),
        json={
            "score": 10,
            "coins": 0,
            "level": 1,
            "completion_time": 10,
            "completed": "yes",
        },
    )
    assert invalid_boolean.status_code == 400

    for username, completion_time in (
        ("ranked_a", 30),
        ("ranked_b", 20),
        ("ranked_c", 20),
    ):
        response = client.post(
            "/jumper/results",
            headers=headers(username),
            json={
                "username": "spoofed",
                "score": 100,
                "coins": 5,
                "level": 3,
                "level_name": "Volcanic Isolation",
                "completion_time": completion_time,
                "completed": True,
            },
        )
        assert response.status_code == 200
        assert response.get_json()["player"]["username"] == username

    refreshed = client.get("/jumper/analytics", headers=headers("ranked_a"))
    assert refreshed.status_code == 200
    assert refreshed.get_json()["player"]["total_runs"] == 1
    assert refreshed.get_json()["recent_runs"][0]["score"] == 100
    assert (
        refreshed.get_json()["recent_runs"][0]["level_name"]
        == "Volcanic Isolation"
    )

    leaderboard = client.get(
        "/jumper/leaderboard", headers=headers("ranked_a")
    ).get_json()["items"]
    ranked_names = [item["username"] for item in leaderboard[:3]]
    assert ranked_names == ["ranked_a", "ranked_b", "ranked_c"]


def test_jumper_coin_ladder_live_level_names_idempotency_and_rank_one_reset(
    client, headers
):
    def submit(username, result_id, coins, level_name, score=100):
        return client.post(
            "/jumper/results",
            headers=headers(username),
            json={
                "client_result_id": result_id,
                "score": score,
                "coins": coins,
                "level": 1,
                "level_name": level_name,
                "completion_time": 42.125,
                "completed": True,
            },
        )

    assert submit("ranked_b", "run-b-0001", 20, "Foundry Run").status_code == 200
    assert submit("ranked_c", "run-c-0001", 10, "Ice Cavern").status_code == 200

    climbed = submit("ranked_a", "run-a-0001", 15, "Volcanic Isolation")
    assert climbed.status_code == 200
    climbed_payload = climbed.get_json()
    assert climbed_payload["player"]["coin_balance"] == 15
    assert climbed_payload["player"]["last_completed_level_name"] == (
        "Volcanic Isolation"
    )
    assert climbed_payload["player_rank"] == 2
    assert climbed_payload["leaderboard_reset"]["triggered"] is False

    reached_number_one = submit(
        "ranked_a",
        "run-a-0002",
        6,
        "Cloud Factory",
        score=250,
    )
    assert reached_number_one.status_code == 200
    reset_payload = reached_number_one.get_json()
    assert reset_payload["leaderboard_reset"] == {
        "triggered": True,
        "previous_coin_balance": 21,
        "reset_count": 1,
    }
    assert reset_payload["player"]["coin_balance"] == 0
    assert reset_payload["player"]["leaderboard_resets"] == 1
    assert reset_payload["player"]["last_completed_level_name"] == "Cloud Factory"
    assert reset_payload["player_rank"] == 3

    duplicate = submit(
        "ranked_a",
        "run-a-0002",
        6,
        "Cloud Factory",
        score=250,
    )
    duplicate_payload = duplicate.get_json()
    assert duplicate.status_code == 200
    assert duplicate_payload["duplicate"] is True
    assert duplicate_payload["player"]["coin_balance"] == 0
    assert duplicate_payload["player"]["total_runs"] == 2
    assert duplicate_payload["player"]["leaderboard_resets"] == 1

    reached_number_one_again = submit(
        "ranked_a",
        "run-a-0003",
        21,
        "Sky Temple",
        score=300,
    ).get_json()
    assert reached_number_one_again["leaderboard_reset"]["triggered"] is True
    assert reached_number_one_again["player"]["leaderboard_resets"] == 2
    assert reached_number_one_again["player_rank"] == 3


def test_jumper_uses_embedded_game_coin_balance(client, headers):
    first = client.post(
        "/jumper/results",
        headers=headers("ranked_a"),
        json={
            "client_result_id": "embedded-balance-0001",
            "score": 225,
            "coins": 7,
            "game_coin_balance": 42,
            "level": 2,
            "level_name": "Cloud Factory",
            "completion_time": 31.75,
            "completed": True,
        },
    )
    assert first.status_code == 200
    assert first.get_json()["player"]["coin_balance"] == 42

    second = client.post(
        "/jumper/results",
        headers=headers("ranked_a"),
        json={
            "client_result_id": "embedded-balance-0002",
            "score": 180,
            "coins": 3,
            "game_coin_balance": 45,
            "level": 3,
            "level_name": "Sky Temple",
            "completion_time": 40.5,
            "completed": True,
        },
    )
    assert second.status_code == 200
    second_payload = second.get_json()
    assert second_payload["player"]["coin_balance"] == 45
    assert second_payload["recent_runs"][0]["level_name"] == "Sky Temple"
    assert second_payload["recent_runs"][0]["score"] == 180
    assert second_payload["recent_runs"][0]["completion_time"] == 40.5

    invalid = client.post(
        "/jumper/results",
        headers=headers("ranked_a"),
        json={
            "score": 100,
            "coins": 1,
            "game_coin_balance": "46",
            "level": 1,
            "completion_time": 10,
            "completed": True,
        },
    )
    assert invalid.status_code == 400
    assert invalid.get_json()["error"] == (
        "game_coin_balance must be an integer"
    )
