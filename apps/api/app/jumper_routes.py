from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from sqlalchemy import case, func

from .extensions import db
from .models import JumperPlayerStats, JumperRun, User
from .models.game_operations import utc_now


jumper_bp = Blueprint("jumper", __name__, url_prefix="/jumper")


def _current_user():
    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return None
    return db.session.get(User, user_id)


def _stats_for(user):
    stats = JumperPlayerStats.query.filter_by(user_id=user.id).first()
    if stats is None:
        stats = JumperPlayerStats(user_id=user.id)
        db.session.add(stats)
        db.session.flush()
    return stats


def _parse_date(value, field_name):
    if not value:
        return None, None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc), None
    except (TypeError, ValueError):
        return None, f"{field_name} must be a valid ISO-8601 timestamp or date"


def _date_range():
    date_from, error = _parse_date(request.args.get("date_from"), "date_from")
    if error:
        return None, None, error
    raw_to = request.args.get("date_to")
    date_to, error = _parse_date(raw_to, "date_to")
    if error:
        return None, None, error
    if date_to and raw_to and len(raw_to) == 10:
        date_to = date_to.replace(hour=23, minute=59, second=59, microsecond=999999)
    if date_from and date_to and date_from > date_to:
        return None, None, "date_from must be before or equal to date_to"
    return date_from, date_to, None


def _filtered_runs(user_id=None):
    date_from, date_to, error = _date_range()
    if error:
        return None, error
    query = JumperRun.query
    if user_id is not None:
        query = query.filter(JumperRun.user_id == user_id)
    if date_from:
        query = query.filter(JumperRun.occurred_at >= date_from)
    if date_to:
        query = query.filter(JumperRun.occurred_at <= date_to)
    return query, None


def _leaderboard_query():
    return JumperPlayerStats.query.order_by(
        JumperPlayerStats.coin_balance.desc(),
        JumperPlayerStats.leaderboard_reset_at.asc().nullsfirst(),
        JumperPlayerStats.user_id.asc(),
    )


def _leaderboard_payload(current_user_id, limit=100):
    ranked = _leaderboard_query().all()
    rank = next(
        (index for index, item in enumerate(ranked, start=1) if item.user_id == current_user_id),
        None,
    )
    leaderboard = []
    for index, item in enumerate(ranked[:limit], start=1):
        row = item.to_dict()
        row["rank"] = index
        leaderboard.append(row)
    return leaderboard, rank


def _analytics_payload(user, stats):
    runs_query, error = _filtered_runs(user.id)
    if error:
        return None, error
    runs = runs_query.order_by(JumperRun.occurred_at.desc()).all()
    chronological = list(reversed(runs))

    level_rows = (
        runs_query.with_entities(
            JumperRun.level,
            JumperRun.level_name,
            func.count(JumperRun.id).label("runs"),
            func.sum(
                case((JumperRun.completed.is_(True), 1), else_=0)
            ).label("completed"),
            func.max(JumperRun.score).label("highest_score"),
            func.avg(
                case(
                    (JumperRun.completed.is_(True), JumperRun.completion_time)
                )
            ).label("average_completion_time"),
        )
        .group_by(JumperRun.level, JumperRun.level_name)
        .order_by(JumperRun.level, JumperRun.level_name)
        .all()
    )
    leaderboard, rank = _leaderboard_payload(user.id)
    return {
        "player": stats.to_dict(),
        "player_rank": rank,
        "recent_runs": [run.to_dict() for run in runs[:20]],
        "leaderboard": leaderboard,
        "score_progression": [
            {
                "occurred_at": run.to_dict()["occurred_at"],
                "score": run.score,
            }
            for run in chronological
        ],
        "completion_time_progression": [
            {
                "occurred_at": run.to_dict()["occurred_at"],
                "completion_time": run.completion_time,
            }
            for run in chronological
            if run.completed
        ],
        "level_performance": [
            {
                "level": row.level,
                "level_name": row.level_name,
                "runs": int(row.runs or 0),
                "completed": int(row.completed or 0),
                "highest_score": int(row.highest_score or 0),
                "average_completion_time": (
                    round(float(row.average_completion_time), 2)
                    if row.average_completion_time is not None
                    else None
                ),
            }
            for row in level_rows
        ],
    }, None


@jumper_bp.get("/analytics")
@jwt_required()
def get_jumper_analytics():
    user = _current_user()
    if user is None:
        return jsonify({"error": "Authenticated user not found"}), 401
    stats = _stats_for(user)
    db.session.commit()
    payload, error = _analytics_payload(user, stats)
    if error:
        return jsonify({"error": error}), 400
    return jsonify(payload), 200


@jumper_bp.post("/results")
@jwt_required()
def submit_jumper_result():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400

    legacy_payload = any(
        field in data for field in ("final_score", "coins_earned", "level_played")
    )
    raw = {
        "score": data.get("score", data.get("final_score")),
        "coins": data.get("coins", data.get("coins_earned")),
        "game_coin_balance": data.get("game_coin_balance"),
        "level": data.get("level", data.get("level_played")),
        "level_name": data.get("level_name"),
        "completion_time": data.get("completion_time"),
        "completed": data.get("completed", True if legacy_payload else None),
        "client_result_id": data.get("client_result_id"),
    }
    for field in ("score", "coins", "level"):
        value = raw[field]
        if isinstance(value, bool) or not isinstance(value, int):
            return jsonify({"error": f"{field} must be an integer"}), 400
    if raw["score"] < 0:
        return jsonify({"error": "score must be non-negative"}), 400
    if raw["coins"] < 0:
        return jsonify({"error": "coins must be non-negative"}), 400
    if raw["game_coin_balance"] is not None:
        if (
            isinstance(raw["game_coin_balance"], bool)
            or not isinstance(raw["game_coin_balance"], int)
        ):
            return jsonify({"error": "game_coin_balance must be an integer"}), 400
        if raw["game_coin_balance"] < 0:
            return jsonify(
                {"error": "game_coin_balance must be non-negative"}
            ), 400
    if raw["level"] <= 0:
        return jsonify({"error": "level must be positive"}), 400
    if raw["level_name"] is None:
        raw["level_name"] = f"Level {raw['level']}"
    if not isinstance(raw["level_name"], str):
        return jsonify({"error": "level_name must be a string"}), 400
    raw["level_name"] = raw["level_name"].strip()
    if not raw["level_name"] or len(raw["level_name"]) > 120:
        return jsonify(
            {"error": "level_name must be between 1 and 120 characters"}
        ), 400
    if raw["client_result_id"] is not None:
        if not isinstance(raw["client_result_id"], str):
            return jsonify({"error": "client_result_id must be a string"}), 400
        raw["client_result_id"] = raw["client_result_id"].strip()
        if (
            not raw["client_result_id"]
            or len(raw["client_result_id"]) > 100
        ):
            return jsonify(
                {"error": "client_result_id must be between 1 and 100 characters"}
            ), 400
    completion_time = raw["completion_time"]
    if (
        isinstance(completion_time, bool)
        or not isinstance(completion_time, (int, float))
        or completion_time <= 0
    ):
        return jsonify({"error": "completion_time must be a positive number"}), 400
    if not isinstance(raw["completed"], bool):
        return jsonify({"error": "completed must be boolean"}), 400

    user = _current_user()
    if user is None:
        return jsonify({"error": "Authenticated user not found"}), 401

    if raw["client_result_id"]:
        existing_run = JumperRun.query.filter_by(
            user_id=user.id,
            client_result_id=raw["client_result_id"],
        ).first()
        if existing_run is not None:
            stats = _stats_for(user)
            db.session.commit()
            payload, error = _analytics_payload(user, stats)
            if error:
                return jsonify({"error": error}), 400
            payload["run"] = existing_run.to_dict()
            payload["duplicate"] = True
            payload["leaderboard_reset"] = {
                "triggered": False,
                "previous_coin_balance": None,
                "reset_count": stats.leaderboard_resets,
            }
            return jsonify(payload), 200

    stats = _stats_for(user)
    achieved_at = utc_now()
    run = JumperRun(
        user_id=user.id,
        stats_id=stats.id,
        score=raw["score"],
        coins=raw["coins"],
        level=raw["level"],
        level_name=raw["level_name"],
        completion_time=float(completion_time),
        completed=raw["completed"],
        client_result_id=raw["client_result_id"],
        occurred_at=achieved_at,
    )

    ranking_improved = (
        raw["score"] > stats.highest_score
        or (
            raw["score"] == stats.highest_score
            and raw["level"] > stats.highest_level
        )
        or (
            raw["score"] == stats.highest_score
            and raw["level"] == stats.highest_level
            and raw["completed"]
            and (
                stats.best_completion_time is None
                or completion_time < stats.best_completion_time
            )
        )
    )
    stats.total_runs += 1
    stats.highest_score = max(stats.highest_score, raw["score"])
    stats.highest_level = max(stats.highest_level, raw["level"])
    if (
        raw["game_coin_balance"] is not None
        and stats.leaderboard_resets == 0
    ):
        stats.coin_balance = raw["game_coin_balance"]
    else:
        stats.coin_balance += raw["coins"]
    if raw["completed"]:
        stats.courses_completed += 1
        stats.last_completed_level_name = raw["level_name"]
        stats.total_completion_time += float(completion_time)
        if (
            stats.best_completion_time is None
            or completion_time < stats.best_completion_time
        ):
            stats.best_completion_time = float(completion_time)
    if ranking_improved or stats.best_achieved_at is None:
        stats.best_achieved_at = achieved_at

    db.session.add(run)
    db.session.flush()

    ranked = _leaderboard_query().all()
    reached_number_one = (
        raw["coins"] > 0
        and stats.coin_balance > 0
        and len(ranked) > 1
        and ranked[0].user_id == user.id
    )
    previous_coin_balance = None
    if reached_number_one:
        previous_coin_balance = stats.coin_balance
        stats.coin_balance = 0
        stats.leaderboard_resets += 1
        stats.leaderboard_reset_at = achieved_at

    db.session.commit()
    payload, error = _analytics_payload(user, stats)
    if error:
        return jsonify({"error": error}), 400
    payload["run"] = run.to_dict()
    payload["duplicate"] = False
    payload["leaderboard_reset"] = {
        "triggered": reached_number_one,
        "previous_coin_balance": previous_coin_balance,
        "reset_count": stats.leaderboard_resets,
    }
    return jsonify(payload), 200


@jumper_bp.get("/runs")
@jwt_required()
def list_jumper_runs():
    user = _current_user()
    if user is None:
        return jsonify({"error": "Authenticated user not found"}), 401
    query, error = _filtered_runs(user.id)
    if error:
        return jsonify({"error": error}), 400
    try:
        page = int(request.args.get("page", 1))
        per_page = int(request.args.get("per_page", 20))
    except (TypeError, ValueError):
        return jsonify({"error": "page and per_page must be integers"}), 400
    if page < 1 or per_page < 1 or per_page > 100:
        return jsonify(
            {"error": "page must be positive and per_page must be between 1 and 100"}
        ), 400
    result = query.order_by(JumperRun.occurred_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify(
        {
            "items": [run.to_dict() for run in result.items],
            "pagination": {
                "page": result.page,
                "per_page": result.per_page,
                "total": result.total,
                "pages": result.pages,
            },
        }
    ), 200


@jumper_bp.get("/leaderboard")
@jwt_required()
def get_jumper_leaderboard():
    user = _current_user()
    if user is None:
        return jsonify({"error": "Authenticated user not found"}), 401
    _stats_for(user)
    db.session.commit()
    leaderboard, rank = _leaderboard_payload(user.id)
    return jsonify({"items": leaderboard, "player_rank": rank}), 200
