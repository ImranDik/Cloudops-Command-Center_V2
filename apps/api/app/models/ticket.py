from datetime import datetime, timezone

from ..extensions import db

class Ticket(db.Model):
    __tablename__ = "tickets"

    id = db.Column(db.Integer, primary_key=True)

    ticket_number = db.Column(
        db.String(20),
        unique=True,
        nullable=True,
        index=True,
    )

    title = db.Column(
        db.String(200),
        nullable=False,
    )

    description = db.Column(
        db.Text,
        nullable=False,
    )

    ticket_type = db.Column(
        db.String(50),
        nullable=False,
        default="incident",
    )

    priority = db.Column(
        db.String(20),
        nullable=False,
        default="medium",
    )

    status = db.Column(
        db.String(30),
        nullable=False,
        default="open",
    )

    category = db.Column(
        db.String(80),
        nullable=True,
    )

    environment = db.Column(
        db.String(50),
        nullable=True,
    )

    affected_service = db.Column(
        db.String(120),
        nullable=True,
    )

    created_by_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
    )

    assigned_to_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=True,
    )

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    resolved_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    created_by = db.relationship(
        "User",
        foreign_keys=[created_by_id],
        backref="created_tickets",
    )

    assigned_to = db.relationship(
        "User",
        foreign_keys=[assigned_to_id],
        backref="assigned_tickets",
    )

    def to_dict(self):
        return {
            "id": self.id,
            "ticket_number": self.ticket_number,
            "title": self.title,
            "description": self.description,
            "ticket_type": self.ticket_type,
            "priority": self.priority,
            "status": self.status,
            "category": self.category,
            "environment": self.environment,
            "affected_service": self.affected_service,
            "created_by": (
                {
                    "id": self.created_by.id,
                    "username": self.created_by.username,
                }
                if self.created_by
                else None
            ),
            "assigned_to": (
                {
                    "id": self.assigned_to.id,
                    "username": self.assigned_to.username,
                }
                if self.assigned_to
                else None
            ),
            "created_at": (
                self.created_at.isoformat()
                if self.created_at
                else None
            ),
            "updated_at": (
                self.updated_at.isoformat()
                if self.updated_at
                else None
            ),
            "resolved_at": (
                self.resolved_at.isoformat()
                if self.resolved_at
                else None
            ),
        }