from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from sqlalchemy import or_

from .decorators.roles import roles_required
from .extensions import db
from .models import (
    AntiCheatAction,
    AntiCheatDetection,
    GameSupportMessage,
    GameSupportTicket,
    GameUpdate,
    GameUpdateHistory,
    MatchmakingQueue,
    MatchmakingSession,
    PlayerReport,
    ReportNote,
    User,
)
from .models.game_operations import utc_now


game_bp = Blueprint("game", __name__, url_prefix="/game")

REPORT_STATUSES = {"open", "investigating", "actioned", "dismissed"}
REPORT_SEVERITIES = {"low", "medium", "high", "critical"}
REPORT_CATEGORIES = {
    "cheating",
    "toxicity",
    "exploit",
    "harassment",
    "griefing",
    "other",
}
QUEUE_STATUSES = {"active", "paused", "degraded"}
UPDATE_STATUSES = {
    "draft",
    "rolling_out",
    "published",
    "completed",
    "cancelled",
    "rolled_back",
}
UPDATE_ENVIRONMENTS = {"development", "staging", "production"}
DETECTION_STATUSES = {"pending", "reviewing", "confirmed", "false_positive"}
DETECTION_SEVERITIES = {"low", "medium", "high", "critical"}
ACCOUNT_ACTIONS = {"warning", "temporary_suspension", "permanent_ban"}
SUPPORT_STATUSES = {"open", "in_progress", "waiting_on_player", "resolved", "closed"}
SUPPORT_PRIORITIES = {"low", "medium", "high", "critical"}
PRIVILEGED_MODERATION_ROLES = {"admin", "engineer", "moderator"}
OPERATIONS_ROLES = {"admin", "engineer"}


def _current_user():
    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return None
    return db.session.get(User, user_id)


def _is_role(*roles):
    return get_jwt().get("role") in set(roles)


def _text(data, field, *, required=False, maximum=255):
    value = data.get(field)
    if value is None:
        if required:
            return None, f"{field.replace('_', ' ').title()} is required"
        return None, None
    if not isinstance(value, str):
        return None, f"{field.replace('_', ' ').title()} must be text"
    value = value.strip()
    if required and not value:
        return None, f"{field.replace('_', ' ').title()} is required"
    if len(value) > maximum:
        return None, (
            f"{field.replace('_', ' ').title()} must be {maximum} characters or fewer"
        )
    return value or None, None


def _choice(data, field, allowed, *, required=False):
    value, error = _text(data, field, required=required, maximum=80)
    if error or value is None:
        return value, error
    value = value.lower()
    if value not in allowed:
        return None, (
            f"Invalid {field}. Allowed values: {', '.join(sorted(allowed))}"
        )
    return value, None


def _parse_datetime(value, field_name):
    if not value:
        return None, None
    try:
        normalized = value.replace("Z", "+00:00")
        parsed = datetime.fromisoformat(normalized)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc), None
    except (TypeError, ValueError):
        return None, f"{field_name} must be a valid ISO-8601 timestamp or date"


def _date_range():
    date_from, error = _parse_datetime(request.args.get("date_from"), "date_from")
    if error:
        return None, None, error
    date_to_raw = request.args.get("date_to")
    date_to, error = _parse_datetime(date_to_raw, "date_to")
    if error:
        return None, None, error
    if date_to and date_to_raw and len(date_to_raw) == 10:
        date_to = date_to.replace(hour=23, minute=59, second=59, microsecond=999999)
    if date_from and date_to and date_from > date_to:
        return None, None, "date_from must be before or equal to date_to"
    return date_from, date_to, None


def _pagination():
    try:
        page = int(request.args.get("page", 1))
        per_page = int(request.args.get("per_page", 20))
    except (TypeError, ValueError):
        return None, None, "page and per_page must be integers"
    if page < 1:
        return None, None, "page must be at least 1"
    if per_page < 1 or per_page > 100:
        return None, None, "per_page must be between 1 and 100"
    return page, per_page, None


def _pagination_payload(pagination):
    return {
        "page": pagination.page,
        "per_page": pagination.per_page,
        "total": pagination.total,
        "pages": pagination.pages,
    }


def _user_id(value, *, required=False):
    if value in (None, ""):
        if required:
            return None, "A user ID is required"
        return None, None
    if isinstance(value, bool):
        return None, "User ID must be an integer"
    try:
        value = int(value)
    except (TypeError, ValueError):
        return None, "User ID must be an integer"
    if db.session.get(User, value) is None:
        return None, "User not found"
    return value, None


@game_bp.get("/player-reports")
@jwt_required()
@roles_required("admin", "engineer", "moderator", "user")
def list_player_reports():
    page, per_page, error = _pagination()
    if error:
        return jsonify({"error": error}), 400
    date_from, date_to, error = _date_range()
    if error:
        return jsonify({"error": error}), 400

    query = PlayerReport.query.join(PlayerReport.reporter)
    if _is_role("user"):
        query = query.filter(PlayerReport.reporter_id == _current_user().id)
    search = request.args.get("search", "").strip()
    status = request.args.get("status", "").strip().lower()
    severity = request.args.get("severity", "").strip().lower()
    category = request.args.get("category", "").strip().lower()

    if status and status not in REPORT_STATUSES:
        return jsonify({"error": "Invalid report status filter"}), 400
    if severity and severity not in REPORT_SEVERITIES:
        return jsonify({"error": "Invalid report severity filter"}), 400
    if category and category not in REPORT_CATEGORIES:
        return jsonify({"error": "Invalid report category filter"}), 400
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                PlayerReport.report_number.ilike(pattern),
                PlayerReport.reported_player.ilike(pattern),
                PlayerReport.reason.ilike(pattern),
                User.username.ilike(pattern),
            )
        )
    if status:
        query = query.filter(PlayerReport.status == status)
    if severity:
        query = query.filter(PlayerReport.severity == severity)
    if category:
        query = query.filter(PlayerReport.category == category)
    if date_from:
        query = query.filter(PlayerReport.created_at >= date_from)
    if date_to:
        query = query.filter(PlayerReport.created_at <= date_to)

    result = query.order_by(PlayerReport.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify(
        {
            "items": [item.to_dict() for item in result.items],
            "pagination": _pagination_payload(result),
        }
    ), 200


@game_bp.post("/player-reports")
@jwt_required()
@roles_required("admin", "engineer", "moderator", "user")
def create_player_report():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400

    reported_player, error = _text(
        data, "reported_player", required=True, maximum=80
    )
    if error:
        return jsonify({"error": error}), 400
    reason, error = _text(data, "reason", required=True, maximum=160)
    if error:
        return jsonify({"error": error}), 400
    description, error = _text(data, "description", required=True, maximum=5000)
    if error:
        return jsonify({"error": error}), 400
    category, error = _choice(
        data, "category", REPORT_CATEGORIES, required=True
    )
    if error:
        return jsonify({"error": error}), 400
    severity, error = _choice(
        data, "severity", REPORT_SEVERITIES, required=True
    )
    if error:
        return jsonify({"error": error}), 400
    platform, error = _text(data, "platform", maximum=50)
    if error:
        return jsonify({"error": error}), 400
    game_version, error = _text(data, "game_version", maximum=50)
    if error:
        return jsonify({"error": error}), 400

    user = _current_user()
    if user is None:
        return jsonify({"error": "Authenticated user not found"}), 401

    report = PlayerReport(
        report_number="pending",
        reported_player=reported_player,
        reporter_id=user.id,
        category=category,
        severity=severity,
        status="open",
        reason=reason,
        description=description,
        platform=platform,
        game_version=game_version,
    )
    db.session.add(report)
    db.session.flush()
    report.report_number = f"PR-{report.id:06d}"
    db.session.commit()
    return jsonify(report.to_dict()), 201


@game_bp.get("/player-reports/<int:report_id>")
@jwt_required()
@roles_required("admin", "engineer", "moderator", "user")
def get_player_report(report_id):
    report = db.session.get(PlayerReport, report_id)
    if report is None:
        return jsonify({"error": "Player report not found"}), 404
    if _is_role("user") and report.reporter_id != _current_user().id:
        return jsonify({"error": "You can only view your own reports"}), 403
    return jsonify(
        report.to_dict(include_notes=_is_role("admin", "engineer", "moderator"))
    ), 200


@game_bp.put("/player-reports/<int:report_id>")
@jwt_required()
@roles_required("admin", "engineer", "moderator")
def update_player_report(report_id):
    report = db.session.get(PlayerReport, report_id)
    if report is None:
        return jsonify({"error": "Player report not found"}), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not data:
        return jsonify({"error": "At least one update field is required"}), 400

    if "status" in data:
        status, error = _choice(data, "status", REPORT_STATUSES, required=True)
        if error:
            return jsonify({"error": error}), 400
        if status in {"actioned", "dismissed"} and data.get("confirmed") is not True:
            return jsonify({"error": "Final status changes require confirmation"}), 400
        report.status = status
        report.actioned_at = (
            utc_now() if status in {"actioned", "dismissed"} else None
        )
    if "severity" in data:
        severity, error = _choice(
            data, "severity", REPORT_SEVERITIES, required=True
        )
        if error:
            return jsonify({"error": error}), 400
        report.severity = severity
    if "category" in data:
        category, error = _choice(
            data, "category", REPORT_CATEGORIES, required=True
        )
        if error:
            return jsonify({"error": error}), 400
        report.category = category
    if "assigned_to_id" in data:
        assigned_to_id, error = _user_id(data["assigned_to_id"])
        if error:
            return jsonify({"error": error}), 400
        report.assigned_to_id = assigned_to_id

    report.last_modified_by_id = _current_user().id
    db.session.commit()
    return jsonify(report.to_dict(include_notes=True)), 200


@game_bp.post("/player-reports/<int:report_id>/notes")
@jwt_required()
@roles_required("admin", "engineer", "moderator")
def add_player_report_note(report_id):
    report = db.session.get(PlayerReport, report_id)
    if report is None:
        return jsonify({"error": "Player report not found"}), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400
    body, error = _text(data, "body", required=True, maximum=5000)
    if error:
        return jsonify({"error": error}), 400
    user = _current_user()
    note = ReportNote(report_id=report.id, author_id=user.id, body=body)
    report.last_modified_by_id = user.id
    db.session.add(note)
    db.session.commit()
    return jsonify(note.to_dict()), 201


@game_bp.get("/matchmaking/queues")
@jwt_required()
def list_matchmaking_queues():
    query = MatchmakingQueue.query
    region = request.args.get("region", "").strip()
    mode = request.args.get("mode", "").strip()
    status = request.args.get("status", "").strip().lower()
    if status and status not in QUEUE_STATUSES:
        return jsonify({"error": "Invalid queue status filter"}), 400
    if region:
        query = query.filter(MatchmakingQueue.region == region)
    if mode:
        query = query.filter(MatchmakingQueue.game_mode == mode)
    if status:
        query = query.filter(MatchmakingQueue.status == status)
    queues = query.order_by(
        MatchmakingQueue.status.desc(), MatchmakingQueue.avg_wait_seconds.desc()
    ).all()
    return jsonify({"items": [queue.to_dict() for queue in queues]}), 200


@game_bp.get("/matchmaking/queues/<int:queue_id>")
@jwt_required()
def get_matchmaking_queue(queue_id):
    queue = db.session.get(MatchmakingQueue, queue_id)
    if queue is None:
        return jsonify({"error": "Matchmaking queue not found"}), 404
    payload = queue.to_dict()
    payload["recent_sessions"] = [
        session.to_dict()
        for session in MatchmakingSession.query.filter_by(queue_id=queue.id)
        .order_by(MatchmakingSession.started_at.desc())
        .limit(20)
        .all()
    ]
    return jsonify(payload), 200


@game_bp.get("/matchmaking/sessions")
@jwt_required()
def list_matchmaking_sessions():
    page, per_page, error = _pagination()
    if error:
        return jsonify({"error": error}), 400
    query = MatchmakingSession.query
    region = request.args.get("region", "").strip()
    mode = request.args.get("mode", "").strip()
    if region:
        query = query.filter(MatchmakingSession.region == region)
    if mode:
        query = query.filter(MatchmakingSession.game_mode == mode)
    result = query.order_by(MatchmakingSession.started_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify(
        {
            "items": [item.to_dict() for item in result.items],
            "pagination": _pagination_payload(result),
        }
    ), 200


def _control_queue(queue_id, target_status):
    queue = db.session.get(MatchmakingQueue, queue_id)
    if queue is None:
        return jsonify({"error": "Matchmaking queue not found"}), 404
    expected = "active" if target_status == "paused" else "paused"
    if queue.status != expected:
        return jsonify(
            {"error": f"Only {expected} queues can be set to {target_status}"}
        ), 409
    queue.status = target_status
    queue.last_controlled_by_id = _current_user().id
    db.session.commit()
    return jsonify(queue.to_dict()), 200


@game_bp.post("/matchmaking/queues/<int:queue_id>/pause")
@jwt_required()
@roles_required("admin", "engineer")
def pause_matchmaking_queue(queue_id):
    return _control_queue(queue_id, "paused")


@game_bp.post("/matchmaking/queues/<int:queue_id>/resume")
@jwt_required()
@roles_required("admin", "engineer")
def resume_matchmaking_queue(queue_id):
    return _control_queue(queue_id, "active")


@game_bp.get("/updates")
@jwt_required()
def list_game_updates():
    page, per_page, error = _pagination()
    if error:
        return jsonify({"error": error}), 400
    query = GameUpdate.query
    search = request.args.get("search", "").strip()
    environment = request.args.get("environment", "").strip().lower()
    status = request.args.get("status", "").strip().lower()
    if environment and environment not in UPDATE_ENVIRONMENTS:
        return jsonify({"error": "Invalid update environment filter"}), 400
    if status and status not in UPDATE_STATUSES:
        return jsonify({"error": "Invalid update status filter"}), 400
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                GameUpdate.version.ilike(pattern),
                GameUpdate.title.ilike(pattern),
                GameUpdate.patch_notes.ilike(pattern),
            )
        )
    if environment:
        query = query.filter(GameUpdate.environment == environment)
    if status:
        query = query.filter(GameUpdate.status == status)
    result = query.order_by(GameUpdate.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify(
        {
            "items": [item.to_dict() for item in result.items],
            "pagination": _pagination_payload(result),
        }
    ), 200


@game_bp.post("/updates")
@jwt_required()
@roles_required("admin", "engineer")
def create_game_update():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400
    values = {}
    for field, maximum in (
        ("version", 50),
        ("title", 160),
        ("patch_notes", 10000),
    ):
        values[field], error = _text(
            data, field, required=True, maximum=maximum
        )
        if error:
            return jsonify({"error": error}), 400
    environment, error = _choice(
        data, "environment", UPDATE_ENVIRONMENTS, required=True
    )
    if error:
        return jsonify({"error": error}), 400
    exists = GameUpdate.query.filter_by(
        version=values["version"], environment=environment
    ).first()
    if exists:
        return jsonify(
            {"error": "That version already exists in this environment"}
        ), 409
    update = GameUpdate(
        **values,
        environment=environment,
        status="draft",
        author_id=_current_user().id,
    )
    db.session.add(update)
    db.session.flush()
    db.session.add(
        GameUpdateHistory(
            update_id=update.id,
            action="created",
            to_status="draft",
            rollout_percentage=0,
            actor_id=_current_user().id,
        )
    )
    db.session.commit()
    return jsonify(update.to_dict(include_history=True)), 201


@game_bp.get("/updates/<int:update_id>")
@jwt_required()
def get_game_update(update_id):
    update = db.session.get(GameUpdate, update_id)
    if update is None:
        return jsonify({"error": "Game update not found"}), 404
    return jsonify(update.to_dict(include_history=True)), 200


@game_bp.put("/updates/<int:update_id>")
@jwt_required()
@roles_required("admin", "engineer")
def update_game_update(update_id):
    update = db.session.get(GameUpdate, update_id)
    if update is None:
        return jsonify({"error": "Game update not found"}), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not data:
        return jsonify({"error": "At least one update field is required"}), 400

    editable_fields = {"version", "title", "environment", "patch_notes"}
    if editable_fields.intersection(data) and update.status != "draft":
        return jsonify({"error": "Only draft updates can be edited"}), 409

    for field, maximum in (
        ("version", 50),
        ("title", 160),
        ("patch_notes", 10000),
    ):
        if field in data:
            value, error = _text(data, field, required=True, maximum=maximum)
            if error:
                return jsonify({"error": error}), 400
            setattr(update, field, value)
    if "environment" in data:
        environment, error = _choice(
            data, "environment", UPDATE_ENVIRONMENTS, required=True
        )
        if error:
            return jsonify({"error": error}), 400
        update.environment = environment
    if "rollout_percentage" in data:
        if update.status not in {"rolling_out", "published"}:
            return jsonify(
                {"error": "Rollout progress can only be changed during a rollout"}
            ), 409
        value = data["rollout_percentage"]
        if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 100:
            return jsonify(
                {"error": "rollout_percentage must be an integer from 0 to 100"}
            ), 400
        previous = update.status
        update.rollout_percentage = value
        if value == 100:
            update.status = "completed"
        db.session.add(
            GameUpdateHistory(
                update_id=update.id,
                action="progress_updated",
                from_status=previous,
                to_status=update.status,
                rollout_percentage=value,
                actor_id=_current_user().id,
            )
        )
    db.session.commit()
    return jsonify(update.to_dict(include_history=True)), 200


def _transition_update(update_id, action):
    update = db.session.get(GameUpdate, update_id)
    if update is None:
        return jsonify({"error": "Game update not found"}), 404
    data = request.get_json(silent=True) or {}
    if data.get("confirmed") is not True:
        return jsonify({"error": f"{action.title()} requires confirmation"}), 400

    allowed_from = {
        "publish": {"draft"},
        "cancel": {"draft", "rolling_out", "published"},
        "rollback": {"rolling_out", "published", "completed"},
    }
    targets = {
        "publish": "rolling_out",
        "cancel": "cancelled",
        "rollback": "rolled_back",
    }
    if update.status not in allowed_from[action]:
        return jsonify(
            {"error": f"Cannot {action} an update with status {update.status}"}
        ), 409
    previous = update.status
    update.status = targets[action]
    if action == "publish":
        update.release_date = utc_now()
        update.rollout_percentage = max(update.rollout_percentage, 1)
    elif action == "rollback":
        update.rollout_percentage = 0
    db.session.add(
        GameUpdateHistory(
            update_id=update.id,
            action=action,
            from_status=previous,
            to_status=update.status,
            rollout_percentage=update.rollout_percentage,
            actor_id=_current_user().id,
        )
    )
    db.session.commit()
    return jsonify(update.to_dict(include_history=True)), 200


@game_bp.post("/updates/<int:update_id>/publish")
@jwt_required()
@roles_required("admin", "engineer")
def publish_game_update(update_id):
    return _transition_update(update_id, "publish")


@game_bp.post("/updates/<int:update_id>/cancel")
@jwt_required()
@roles_required("admin", "engineer")
def cancel_game_update(update_id):
    return _transition_update(update_id, "cancel")


@game_bp.post("/updates/<int:update_id>/rollback")
@jwt_required()
@roles_required("admin", "engineer")
def rollback_game_update(update_id):
    return _transition_update(update_id, "rollback")


@game_bp.get("/anti-cheat/detections")
@jwt_required()
def list_anti_cheat_detections():
    page, per_page, error = _pagination()
    if error:
        return jsonify({"error": error}), 400
    date_from, date_to, error = _date_range()
    if error:
        return jsonify({"error": error}), 400
    query = AntiCheatDetection.query
    search = request.args.get("search", "").strip()
    status = request.args.get("status", "").strip().lower()
    severity = request.args.get("severity", "").strip().lower()
    detection_type = request.args.get("detection_type", "").strip()
    if status and status not in DETECTION_STATUSES:
        return jsonify({"error": "Invalid detection status filter"}), 400
    if severity and severity not in DETECTION_SEVERITIES:
        return jsonify({"error": "Invalid detection severity filter"}), 400
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                AntiCheatDetection.player_name.ilike(pattern),
                AntiCheatDetection.game_session_id.ilike(pattern),
                AntiCheatDetection.detection_type.ilike(pattern),
            )
        )
    if status:
        query = query.filter(AntiCheatDetection.status == status)
    if severity:
        query = query.filter(AntiCheatDetection.severity == severity)
    if detection_type:
        query = query.filter(AntiCheatDetection.detection_type == detection_type)
    if date_from:
        query = query.filter(AntiCheatDetection.detected_at >= date_from)
    if date_to:
        query = query.filter(AntiCheatDetection.detected_at <= date_to)
    result = query.order_by(AntiCheatDetection.detected_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    summary = {
        status_name: AntiCheatDetection.query.filter_by(status=status_name).count()
        for status_name in DETECTION_STATUSES
    }
    summary["high_severity"] = AntiCheatDetection.query.filter(
        AntiCheatDetection.severity.in_(["high", "critical"])
    ).count()
    return jsonify(
        {
            "items": [item.to_dict() for item in result.items],
            "pagination": _pagination_payload(result),
            "summary": summary,
        }
    ), 200


@game_bp.get("/anti-cheat/detections/<int:detection_id>")
@jwt_required()
def get_anti_cheat_detection(detection_id):
    detection = db.session.get(AntiCheatDetection, detection_id)
    if detection is None:
        return jsonify({"error": "Anti-cheat detection not found"}), 404
    return jsonify(detection.to_dict(include_details=True)), 200


@game_bp.put("/anti-cheat/detections/<int:detection_id>/status")
@jwt_required()
@roles_required("admin", "moderator")
def update_anti_cheat_detection_status(detection_id):
    detection = db.session.get(AntiCheatDetection, detection_id)
    if detection is None:
        return jsonify({"error": "Anti-cheat detection not found"}), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400
    status, error = _choice(data, "status", DETECTION_STATUSES, required=True)
    if error:
        return jsonify({"error": error}), 400
    detection.status = status
    detection.reviewer_id = _current_user().id
    detection.reviewed_at = utc_now()
    db.session.commit()
    return jsonify(detection.to_dict(include_details=True)), 200


@game_bp.post("/anti-cheat/detections/<int:detection_id>/actions")
@jwt_required()
@roles_required("admin", "moderator")
def apply_anti_cheat_action(detection_id):
    detection = db.session.get(AntiCheatDetection, detection_id)
    if detection is None:
        return jsonify({"error": "Anti-cheat detection not found"}), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400
    action, error = _choice(data, "action", ACCOUNT_ACTIONS, required=True)
    if error:
        return jsonify({"error": error}), 400
    reason, error = _text(data, "reason", required=True, maximum=2000)
    if error:
        return jsonify({"error": error}), 400
    if data.get("confirmed") is not True:
        return jsonify({"error": "Account actions require confirmation"}), 400
    user = _current_user()
    record = AntiCheatAction(
        detection_id=detection.id,
        action=action,
        reason=reason,
        simulated=True,
        actor_id=user.id,
    )
    detection.last_action = action
    detection.reviewer_id = user.id
    detection.reviewed_at = utc_now()
    db.session.add(record)
    db.session.commit()
    return jsonify(
        {
            "message": "Simulated account action recorded; no external account was changed.",
            "action": record.to_dict(),
            "detection": detection.to_dict(include_details=True),
        }
    ), 201


@game_bp.get("/support/tickets")
@jwt_required()
def list_game_support_tickets():
    page, per_page, error = _pagination()
    if error:
        return jsonify({"error": error}), 400
    query = GameSupportTicket.query
    search = request.args.get("search", "").strip()
    status = request.args.get("status", "").strip().lower()
    priority = request.args.get("priority", "").strip().lower()
    category = request.args.get("category", "").strip()
    if status and status not in SUPPORT_STATUSES:
        return jsonify({"error": "Invalid support status filter"}), 400
    if priority and priority not in SUPPORT_PRIORITIES:
        return jsonify({"error": "Invalid support priority filter"}), 400
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                GameSupportTicket.ticket_number.ilike(pattern),
                GameSupportTicket.subject.ilike(pattern),
                GameSupportTicket.player_name.ilike(pattern),
                GameSupportTicket.description.ilike(pattern),
            )
        )
    if status:
        query = query.filter(GameSupportTicket.status == status)
    if priority:
        query = query.filter(GameSupportTicket.priority == priority)
    if category:
        query = query.filter(GameSupportTicket.category == category)
    result = query.order_by(GameSupportTicket.updated_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify(
        {
            "items": [item.to_dict() for item in result.items],
            "pagination": _pagination_payload(result),
        }
    ), 200


@game_bp.post("/support/tickets")
@jwt_required()
def create_game_support_ticket():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400
    values = {}
    for field, maximum in (
        ("subject", 180),
        ("description", 5000),
        ("player_name", 80),
        ("category", 60),
    ):
        values[field], error = _text(
            data, field, required=True, maximum=maximum
        )
        if error:
            return jsonify({"error": error}), 400
    priority, error = _choice(
        data, "priority", SUPPORT_PRIORITIES, required=True
    )
    if error:
        return jsonify({"error": error}), 400
    user = _current_user()
    ticket = GameSupportTicket(
        ticket_number="pending",
        priority=priority,
        status="open",
        created_by_id=user.id,
        **values,
    )
    db.session.add(ticket)
    db.session.flush()
    ticket.ticket_number = f"GST-{ticket.id:06d}"
    db.session.add(
        GameSupportMessage(
            ticket_id=ticket.id,
            author_id=user.id,
            message_type="reply",
            body=values["description"],
        )
    )
    db.session.commit()
    return jsonify(ticket.to_dict(include_messages=True)), 201


@game_bp.get("/support/tickets/<int:ticket_id>")
@jwt_required()
def get_game_support_ticket(ticket_id):
    ticket = db.session.get(GameSupportTicket, ticket_id)
    if ticket is None:
        return jsonify({"error": "Game support ticket not found"}), 404
    return jsonify(
        ticket.to_dict(
            include_messages=True,
            include_internal=_is_role("admin", "moderator"),
        )
    ), 200


@game_bp.put("/support/tickets/<int:ticket_id>")
@jwt_required()
@roles_required("admin", "moderator")
def update_game_support_ticket(ticket_id):
    ticket = db.session.get(GameSupportTicket, ticket_id)
    if ticket is None:
        return jsonify({"error": "Game support ticket not found"}), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not data:
        return jsonify({"error": "At least one update field is required"}), 400
    if "status" in data:
        status, error = _choice(data, "status", SUPPORT_STATUSES, required=True)
        if error:
            return jsonify({"error": error}), 400
        ticket.status = status
        ticket.closed_at = utc_now() if status in {"resolved", "closed"} else None
    if "priority" in data:
        priority, error = _choice(
            data, "priority", SUPPORT_PRIORITIES, required=True
        )
        if error:
            return jsonify({"error": error}), 400
        ticket.priority = priority
    if "assigned_to_id" in data:
        assigned_to_id, error = _user_id(data["assigned_to_id"])
        if error:
            return jsonify({"error": error}), 400
        ticket.assigned_to_id = assigned_to_id
    ticket.last_modified_by_id = _current_user().id
    db.session.commit()
    return jsonify(
        ticket.to_dict(include_messages=True, include_internal=True)
    ), 200


@game_bp.post("/support/tickets/<int:ticket_id>/messages")
@jwt_required()
def add_game_support_message(ticket_id):
    ticket = db.session.get(GameSupportTicket, ticket_id)
    if ticket is None:
        return jsonify({"error": "Game support ticket not found"}), 404
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400
    body, error = _text(data, "body", required=True, maximum=5000)
    if error:
        return jsonify({"error": error}), 400
    message_type = data.get("message_type", "reply")
    if message_type not in {"reply", "internal_note"}:
        return jsonify({"error": "message_type must be reply or internal_note"}), 400
    if message_type == "internal_note" and not _is_role("admin", "moderator"):
        return jsonify({"error": "Internal notes require moderator access"}), 403
    message = GameSupportMessage(
        ticket_id=ticket.id,
        author_id=_current_user().id,
        message_type=message_type,
        body=body,
    )
    ticket.last_modified_by_id = _current_user().id
    db.session.add(message)
    db.session.commit()
    return jsonify(message.to_dict()), 201
