from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required

from .extensions import db
from .models import Ticket, User


tickets_bp = Blueprint("tickets", __name__)

VALID_STATUSES = {"open", "in_progress", "investigating", "resolved", "closed"}
VALID_PRIORITIES = {"low", "medium", "high", "critical"}
VALID_TYPES = {"incident", "request", "problem", "change"}
TICKET_ROLES = {"admin", "engineer", "user"}
ADMIN_ROLES = {"admin", "engineer"}


def _current_user_id():
    try:
        return int(get_jwt_identity())
    except (TypeError, ValueError):
        return None


def _next_ticket_number():
    latest = Ticket.query.order_by(Ticket.id.desc()).first()
    next_id = (latest.id + 1) if latest else 1
    return f"TKT-{next_id:06d}"


def _validate_choice(data, field, valid_values):
    value = data.get(field)
    if value is None:
        return None
    value = str(value).strip().lower()
    if value not in valid_values:
        return f"Invalid {field}. Allowed values: {', '.join(sorted(valid_values))}"
    data[field] = value
    return None


@tickets_bp.get("/tickets")
@jwt_required()
def list_tickets():
    claims = get_jwt()
    role = claims.get("role")
    if role not in TICKET_ROLES:
        return jsonify({"error": "This role cannot access tickets"}), 403

    query = Ticket.query
    if role not in ADMIN_ROLES:
        query = query.filter(Ticket.created_by_id == _current_user_id())

    status = request.args.get("status", "").strip().lower()
    priority = request.args.get("priority", "").strip().lower()
    ticket_type = request.args.get("ticket_type", "").strip().lower()
    assigned_to_id = request.args.get("assigned_to_id", "").strip()

    if status:
        query = query.filter(Ticket.status == status)
    if priority:
        query = query.filter(Ticket.priority == priority)
    if ticket_type:
        query = query.filter(Ticket.ticket_type == ticket_type)
    if assigned_to_id.isdigit():
        query = query.filter(Ticket.assigned_to_id == int(assigned_to_id))

    tickets = query.order_by(Ticket.created_at.desc()).all()
    return jsonify([ticket.to_dict() for ticket in tickets]), 200


@tickets_bp.get("/tickets/<int:ticket_id>")
@jwt_required()
def get_ticket(ticket_id):
    claims = get_jwt()
    if claims.get("role") not in TICKET_ROLES:
        return jsonify({"error": "This role cannot access tickets"}), 403

    ticket = db.session.get(Ticket, ticket_id)
    if ticket is None:
        return jsonify({"error": "Ticket not found"}), 404
    if (
        claims.get("role") not in ADMIN_ROLES
        and ticket.created_by_id != _current_user_id()
    ):
        return jsonify({"error": "You can only view your own tickets"}), 403
    return jsonify(ticket.to_dict()), 200


@tickets_bp.post("/tickets")
@jwt_required()
def create_ticket():
    if get_jwt().get("role") not in TICKET_ROLES:
        return jsonify({"error": "This role cannot create tickets"}), 403

    data = request.get_json() or {}
    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()

    if not title or not description:
        return jsonify({"error": "Title and description are required"}), 400

    for field, values in (
        ("status", VALID_STATUSES),
        ("priority", VALID_PRIORITIES),
        ("ticket_type", VALID_TYPES),
    ):
        error = _validate_choice(data, field, values)
        if error:
            return jsonify({"error": error}), 400

    assigned_to_id = data.get("assigned_to_id")
    if assigned_to_id in ("", None):
        assigned_to_id = None
    else:
        try:
            assigned_to_id = int(assigned_to_id)
        except (TypeError, ValueError):
            return jsonify({"error": "assigned_to_id must be a user ID"}), 400
        if db.session.get(User, assigned_to_id) is None:
            return jsonify({"error": "Assigned user not found"}), 400

    user_id = _current_user_id()
    if user_id is None or db.session.get(User, user_id) is None:
        return jsonify({"error": "Authenticated user not found"}), 401

    ticket = Ticket(
        ticket_number=_next_ticket_number(),
        title=title,
        description=description,
        ticket_type=data.get("ticket_type", "incident"),
        priority=data.get("priority", "medium"),
        status=data.get("status", "open"),
        category=str(data.get("category", "")).strip() or None,
        environment=str(data.get("environment", "")).strip() or None,
        affected_service=str(data.get("affected_service", "")).strip() or None,
        created_by_id=user_id,
        assigned_to_id=assigned_to_id,
    )

    db.session.add(ticket)
    db.session.commit()
    return jsonify(ticket.to_dict()), 201


@tickets_bp.put("/tickets/<int:ticket_id>")
@jwt_required()
def update_ticket(ticket_id):
    if get_jwt().get("role") not in TICKET_ROLES:
        return jsonify({"error": "This role cannot edit tickets"}), 403

    ticket = db.session.get(Ticket, ticket_id)
    if ticket is None:
        return jsonify({"error": "Ticket not found"}), 404

    claims = get_jwt()
    user_id = _current_user_id()
    if (
        claims.get("role") not in ADMIN_ROLES
        and ticket.created_by_id != user_id
    ):
        return jsonify({"error": "You can only edit your own tickets"}), 403

    data = request.get_json() or {}
    for field, values in (
        ("status", VALID_STATUSES),
        ("priority", VALID_PRIORITIES),
        ("ticket_type", VALID_TYPES),
    ):
        error = _validate_choice(data, field, values)
        if error:
            return jsonify({"error": error}), 400

    for field in ("title", "description"):
        if field in data:
            value = str(data[field]).strip()
            if not value:
                return jsonify({"error": f"{field.replace('_', ' ').title()} cannot be empty"}), 400
            setattr(ticket, field, value)

    for field in ("ticket_type", "priority", "category", "environment", "affected_service"):
        if field in data:
            value = data[field]
            setattr(ticket, field, str(value).strip() or None)

    if "assigned_to_id" in data:
        assigned_to_id = data["assigned_to_id"]
        if assigned_to_id in ("", None):
            ticket.assigned_to_id = None
        else:
            try:
                assigned_to_id = int(assigned_to_id)
            except (TypeError, ValueError):
                return jsonify({"error": "assigned_to_id must be a user ID"}), 400
            if db.session.get(User, assigned_to_id) is None:
                return jsonify({"error": "Assigned user not found"}), 400
            ticket.assigned_to_id = assigned_to_id

    if "status" in data:
        previous_status = ticket.status
        ticket.status = data["status"]
        if ticket.status in {"resolved", "closed"} and previous_status not in {"resolved", "closed"}:
            ticket.resolved_at = datetime.now(timezone.utc)
        elif ticket.status not in {"resolved", "closed"}:
            ticket.resolved_at = None

    db.session.commit()
    return jsonify(ticket.to_dict()), 200


@tickets_bp.delete("/tickets/<int:ticket_id>")
@jwt_required()
def delete_ticket(ticket_id):
    if get_jwt().get("role") not in TICKET_ROLES:
        return jsonify({"error": "This role cannot delete tickets"}), 403

    ticket = db.session.get(Ticket, ticket_id)
    if ticket is None:
        return jsonify({"error": "Ticket not found"}), 404

    claims = get_jwt()
    user_id = _current_user_id()
    if claims.get("role") not in ADMIN_ROLES and ticket.created_by_id != user_id:
        return jsonify({
            "error": "Only an admin, engineer, or the ticket creator can delete this ticket"
        }), 403

    db.session.delete(ticket)
    db.session.commit()
    return "", 204
