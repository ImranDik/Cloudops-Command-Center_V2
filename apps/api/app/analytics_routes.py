import json
from datetime import datetime, timedelta, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from sqlalchemy import case, func

from .extensions import db
from .models import (
    AntiCheatDetection,
    GameAnalyticsEvent,
    GameUpdate,
    MatchmakingQueue,
    MatchmakingSession,
    PlayerReport,
    User,
)
from .models.game_operations import iso_utc, utc_now


analytics_bp = Blueprint(
    "game_analytics", __name__, url_prefix="/game/analytics"
)

FILTER_FIELDS = ("environment", "region", "platform", "game_mode", "version")


def _parse_datetime(value, field_name):
    if not value:
        return None, None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc), None
    except (TypeError, ValueError):
        return None, f"{field_name} must be a valid ISO-8601 timestamp or date"


def _filters():
    result = {}
    for field in FILTER_FIELDS:
        value = request.args.get(field, "").strip()
        if len(value) > 80:
            return None, f"{field} must be 80 characters or fewer"
        result[field] = value or None

    date_from, error = _parse_datetime(request.args.get("date_from"), "date_from")
    if error:
        return None, error
    date_to_raw = request.args.get("date_to")
    date_to, error = _parse_datetime(date_to_raw, "date_to")
    if error:
        return None, error
    if date_to and date_to_raw and len(date_to_raw) == 10:
        date_to = date_to.replace(hour=23, minute=59, second=59, microsecond=999999)
    if date_from and date_to and date_from > date_to:
        return None, "date_from must be before or equal to date_to"
    result["date_from"] = date_from
    result["date_to"] = date_to
    return result, None


def _event_query(filters):
    query = GameAnalyticsEvent.query
    for field in FILTER_FIELDS:
        if filters[field]:
            query = query.filter(getattr(GameAnalyticsEvent, field) == filters[field])
    if filters["date_from"]:
        query = query.filter(GameAnalyticsEvent.occurred_at >= filters["date_from"])
    if filters["date_to"]:
        query = query.filter(GameAnalyticsEvent.occurred_at <= filters["date_to"])
    return query


def _range_query(query, start):
    return query.filter(GameAnalyticsEvent.occurred_at >= start)


def _count(query):
    return int(query.with_entities(func.count(GameAnalyticsEvent.id)).scalar() or 0)


def _distinct_players(query):
    return int(
        query.with_entities(func.count(func.distinct(GameAnalyticsEvent.user_id))).scalar()
        or 0
    )


def _rate(numerator, denominator):
    return round((numerator / denominator) * 100, 2) if denominator else 0


def _health(status, message):
    return {"status": status, "message": message}


@analytics_bp.get("/overview")
@jwt_required()
def analytics_overview():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    query = _event_query(filters)
    now = utc_now()

    total_players = _distinct_players(query)
    daily_players = _distinct_players(_range_query(query, now - timedelta(days=1)))
    weekly_players = _distinct_players(_range_query(query, now - timedelta(days=7)))
    monthly_players = _distinct_players(_range_query(query, now - timedelta(days=30)))
    new_players = _count(query.filter(GameAnalyticsEvent.event_type == "new_player"))
    matches_completed = _count(
        query.filter(GameAnalyticsEvent.event_type == "match_completed")
    )
    average_session = (
        query.filter(GameAnalyticsEvent.event_type == "session_end")
        .with_entities(func.avg(GameAnalyticsEvent.duration_seconds))
        .scalar()
        or 0
    )

    matchmaking_query = MatchmakingSession.query
    if filters["region"]:
        matchmaking_query = matchmaking_query.filter(
            MatchmakingSession.region == filters["region"]
        )
    if filters["game_mode"]:
        matchmaking_query = matchmaking_query.filter(
            MatchmakingSession.game_mode == filters["game_mode"]
        )
    if filters["date_from"]:
        matchmaking_query = matchmaking_query.filter(
            MatchmakingSession.started_at >= filters["date_from"]
        )
    if filters["date_to"]:
        matchmaking_query = matchmaking_query.filter(
            MatchmakingSession.started_at <= filters["date_to"]
        )
    average_wait = (
        matchmaking_query.with_entities(func.avg(MatchmakingSession.wait_seconds)).scalar()
        or 0
    )

    active_days = (
        query.with_entities(
            GameAnalyticsEvent.user_id.label("user_id"),
            func.count(func.distinct(func.date(GameAnalyticsEvent.occurred_at))).label(
                "active_days"
            ),
        )
        .group_by(GameAnalyticsEvent.user_id)
        .subquery()
    )
    returning_players = int(
        db.session.query(func.count(active_days.c.user_id))
        .filter(active_days.c.active_days >= 2)
        .scalar()
        or 0
    )

    report_query = PlayerReport.query
    detection_query = AntiCheatDetection.query
    if filters["date_from"]:
        report_query = report_query.filter(PlayerReport.created_at >= filters["date_from"])
        detection_query = detection_query.filter(
            AntiCheatDetection.detected_at >= filters["date_from"]
        )
    if filters["date_to"]:
        report_query = report_query.filter(PlayerReport.created_at <= filters["date_to"])
        detection_query = detection_query.filter(
            AntiCheatDetection.detected_at <= filters["date_to"]
        )
    report_count = report_query.count()
    detection_count = detection_query.count()

    current_update = GameUpdate.query.filter(
        GameUpdate.status.in_(["rolling_out", "published", "completed"])
    ).order_by(GameUpdate.release_date.desc(), GameUpdate.created_at.desc()).first()

    open_high_reports = PlayerReport.query.filter(
        PlayerReport.status.in_(["open", "investigating"]),
        PlayerReport.severity.in_(["high", "critical"]),
    ).count()
    unhealthy_queues = MatchmakingQueue.query.filter(
        (MatchmakingQueue.status == "degraded")
        | (MatchmakingQueue.avg_wait_seconds >= 180)
    ).count()
    pending_high_detections = AntiCheatDetection.query.filter(
        AntiCheatDetection.status.in_(["pending", "reviewing"]),
        AntiCheatDetection.severity.in_(["high", "critical"]),
    ).count()
    failed_updates = GameUpdate.query.filter(
        GameUpdate.status.in_(["cancelled", "rolled_back"])
    ).count()

    return jsonify(
        {
            "generated_at": iso_utc(now),
            "summary": {
                "total_active_players": total_players,
                "daily_active_players": daily_players,
                "weekly_active_players": weekly_players,
                "monthly_active_players": monthly_players,
                "new_players": new_players,
                "matches_completed": matches_completed,
                "average_session_duration_seconds": round(float(average_session), 2),
                "average_matchmaking_wait_seconds": round(float(average_wait), 2),
                "player_retention_percentage": _rate(
                    returning_players, total_players
                ),
                "report_rate_percentage": _rate(report_count, total_players),
                "anti_cheat_detection_rate_percentage": _rate(
                    detection_count, total_players
                ),
                "current_game_version": (
                    current_update.version if current_update else None
                ),
                "successful_update_rollout_percentage": (
                    current_update.rollout_percentage if current_update else 0
                ),
            },
            "health": {
                "reports": _health(
                    "warning" if open_high_reports else "healthy",
                    f"{open_high_reports} high-severity reports need attention",
                ),
                "matchmaking": _health(
                    "warning" if unhealthy_queues else "healthy",
                    f"{unhealthy_queues} queues are unhealthy",
                ),
                "anti_cheat": _health(
                    "warning" if pending_high_detections else "healthy",
                    f"{pending_high_detections} high-severity detections await review",
                ),
                "updates": _health(
                    "warning" if failed_updates else "healthy",
                    f"{failed_updates} updates were cancelled or rolled back",
                ),
            },
        }
    ), 200


@analytics_bp.get("/activity")
@jwt_required()
def analytics_activity():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    query = _event_query(filters)
    rows = (
        query.with_entities(
            func.date(GameAnalyticsEvent.occurred_at).label("day"),
            func.count(
                func.distinct(
                    case(
                        (
                            GameAnalyticsEvent.event_type.in_(
                                ["player_active", "session_start", "session_end"]
                            ),
                            GameAnalyticsEvent.user_id,
                        )
                    )
                )
            ).label("active_players"),
            func.sum(
                case(
                    (GameAnalyticsEvent.event_type == "new_player", 1),
                    else_=0,
                )
            ).label("new_players"),
            func.sum(
                case(
                    (GameAnalyticsEvent.event_type == "returning_player", 1),
                    else_=0,
                )
            ).label("returning_players"),
            func.sum(
                case(
                    (GameAnalyticsEvent.event_type == "match_completed", 1),
                    else_=0,
                )
            ).label("matches_completed"),
            func.avg(
                case(
                    (
                        GameAnalyticsEvent.event_type == "session_end",
                        GameAnalyticsEvent.duration_seconds,
                    )
                )
            ).label("average_session_duration_seconds"),
        )
        .group_by(func.date(GameAnalyticsEvent.occurred_at))
        .order_by(func.date(GameAnalyticsEvent.occurred_at))
        .all()
    )
    return jsonify(
        {
            "items": [
                {
                    "date": row.day,
                    "active_players": int(row.active_players or 0),
                    "new_players": int(row.new_players or 0),
                    "returning_players": int(row.returning_players or 0),
                    "matches_completed": int(row.matches_completed or 0),
                    "average_session_duration_seconds": round(
                        float(row.average_session_duration_seconds or 0), 2
                    ),
                }
                for row in rows
            ]
        }
    ), 200


@analytics_bp.get("/matchmaking")
@jwt_required()
def analytics_matchmaking():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    query = MatchmakingSession.query
    if filters["region"]:
        query = query.filter(MatchmakingSession.region == filters["region"])
    if filters["game_mode"]:
        query = query.filter(MatchmakingSession.game_mode == filters["game_mode"])
    if filters["date_from"]:
        query = query.filter(MatchmakingSession.started_at >= filters["date_from"])
    if filters["date_to"]:
        query = query.filter(MatchmakingSession.started_at <= filters["date_to"])
    rows = (
        query.with_entities(
            func.date(MatchmakingSession.started_at).label("day"),
            func.avg(MatchmakingSession.wait_seconds).label("average_wait_seconds"),
            func.count(MatchmakingSession.id).label("sessions"),
        )
        .group_by(func.date(MatchmakingSession.started_at))
        .order_by(func.date(MatchmakingSession.started_at))
        .all()
    )
    return jsonify(
        {
            "items": [
                {
                    "date": row.day,
                    "average_wait_seconds": round(
                        float(row.average_wait_seconds or 0), 2
                    ),
                    "sessions": int(row.sessions or 0),
                }
                for row in rows
            ],
            "queues": [queue.to_dict() for queue in MatchmakingQueue.query.all()],
        }
    ), 200


@analytics_bp.get("/reports")
@jwt_required()
def analytics_reports():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    query = PlayerReport.query
    if filters["date_from"]:
        query = query.filter(PlayerReport.created_at >= filters["date_from"])
    if filters["date_to"]:
        query = query.filter(PlayerReport.created_at <= filters["date_to"])
    category_rows = (
        query.with_entities(PlayerReport.category, func.count(PlayerReport.id))
        .group_by(PlayerReport.category)
        .all()
    )
    status_rows = (
        query.with_entities(PlayerReport.status, func.count(PlayerReport.id))
        .group_by(PlayerReport.status)
        .all()
    )
    return jsonify(
        {
            "by_category": [
                {"label": label, "value": int(value)}
                for label, value in category_rows
            ],
            "by_status": [
                {"label": label, "value": int(value)}
                for label, value in status_rows
            ],
        }
    ), 200


@analytics_bp.get("/anti-cheat")
@jwt_required()
def analytics_anti_cheat():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    query = AntiCheatDetection.query
    if filters["date_from"]:
        query = query.filter(
            AntiCheatDetection.detected_at >= filters["date_from"]
        )
    if filters["date_to"]:
        query = query.filter(
            AntiCheatDetection.detected_at <= filters["date_to"]
        )

    def grouped(column):
        return [
            {"label": label, "value": int(value)}
            for label, value in query.with_entities(
                column, func.count(AntiCheatDetection.id)
            )
            .group_by(column)
            .all()
        ]

    return jsonify(
        {
            "by_type": grouped(AntiCheatDetection.detection_type),
            "by_severity": grouped(AntiCheatDetection.severity),
            "by_outcome": grouped(AntiCheatDetection.status),
        }
    ), 200


@analytics_bp.get("/versions")
@jwt_required()
def analytics_versions():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    query = _event_query(filters).filter(GameAnalyticsEvent.version.isnot(None))
    rows = (
        query.with_entities(
            GameAnalyticsEvent.version,
            func.count(func.distinct(GameAnalyticsEvent.user_id)).label("players"),
        )
        .group_by(GameAnalyticsEvent.version)
        .order_by(func.count(func.distinct(GameAnalyticsEvent.user_id)).desc())
        .all()
    )
    return jsonify(
        {
            "adoption": [
                {"label": version, "value": int(players)}
                for version, players in rows
            ],
            "releases": [
                update.to_dict()
                for update in GameUpdate.query.order_by(
                    GameUpdate.created_at.desc()
                ).limit(20)
            ],
        }
    ), 200


@analytics_bp.get("/distribution")
@jwt_required()
def analytics_distribution():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    query = _event_query(filters)

    def grouped(column):
        return [
            {"label": label or "unknown", "value": int(value)}
            for label, value in query.with_entities(
                column, func.count(func.distinct(GameAnalyticsEvent.user_id))
            )
            .group_by(column)
            .all()
        ]

    return jsonify(
        {
            "regions": grouped(GameAnalyticsEvent.region),
            "platforms": grouped(GameAnalyticsEvent.platform),
        }
    ), 200


@analytics_bp.get("/events")
@jwt_required()
def analytics_events():
    filters, error = _filters()
    if error:
        return jsonify({"error": error}), 400
    try:
        limit = int(request.args.get("limit", 50))
    except (TypeError, ValueError):
        return jsonify({"error": "limit must be an integer"}), 400
    if limit < 1 or limit > 100:
        return jsonify({"error": "limit must be between 1 and 100"}), 400
    events = (
        _event_query(filters)
        .order_by(GameAnalyticsEvent.occurred_at.desc())
        .limit(limit)
        .all()
    )
    return jsonify({"items": [event.to_dict() for event in events]}), 200


def _text(data, field, *, required=False, maximum=100):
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


@analytics_bp.post("/events")
@jwt_required()
def ingest_analytics_event():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400
    event_type, error = _text(
        data, "event_type", required=True, maximum=60
    )
    if error:
        return jsonify({"error": error}), 400
    game, error = _text(data, "game", required=True, maximum=80)
    if error:
        return jsonify({"error": error}), 400
    environment, error = _text(
        data, "environment", required=True, maximum=30
    )
    if error:
        return jsonify({"error": error}), 400

    optional = {}
    for field, maximum in (
        ("game_mode", 50),
        ("region", 30),
        ("platform", 40),
        ("version", 50),
        ("session_id", 100),
    ):
        optional[field], error = _text(data, field, maximum=maximum)
        if error:
            return jsonify({"error": error}), 400

    numbers = {}
    for field in ("duration_seconds", "numeric_value"):
        value = data.get(field)
        if value is None:
            numbers[field] = None
            continue
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return jsonify({"error": f"{field} must be a number"}), 400
        if field == "duration_seconds" and value < 0:
            return jsonify({"error": "duration_seconds cannot be negative"}), 400
        numbers[field] = float(value)

    metadata = data.get("metadata", {})
    if not isinstance(metadata, dict):
        return jsonify({"error": "metadata must be a JSON object"}), 400
    if len(json.dumps(metadata)) > 10000:
        return jsonify({"error": "metadata must be 10,000 characters or fewer"}), 400
    occurred_at, error = _parse_datetime(data.get("occurred_at"), "occurred_at")
    if error:
        return jsonify({"error": error}), 400
    if occurred_at and occurred_at > utc_now() + timedelta(minutes=5):
        return jsonify({"error": "occurred_at cannot be in the future"}), 400
    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return jsonify({"error": "Authenticated user not found"}), 401
    if db.session.get(User, user_id) is None:
        return jsonify({"error": "Authenticated user not found"}), 401

    event = GameAnalyticsEvent(
        user_id=user_id,
        event_type=event_type,
        game=game,
        environment=environment,
        metadata_json=metadata,
        occurred_at=occurred_at or utc_now(),
        **optional,
        **numbers,
    )
    db.session.add(event)
    db.session.commit()
    return jsonify(event.to_dict()), 201
