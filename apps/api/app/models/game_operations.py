from datetime import datetime, timezone

from ..extensions import db


def utc_now():
    return datetime.now(timezone.utc)


def iso_utc(value):
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


class PlayerReport(db.Model):
    __tablename__ = "player_reports"
    __table_args__ = (
        db.Index("ix_player_reports_status_created", "status", "created_at"),
        db.Index("ix_player_reports_severity_status", "severity", "status"),
    )

    id = db.Column(db.Integer, primary_key=True)
    report_number = db.Column(db.String(24), unique=True, nullable=False, index=True)
    reported_player = db.Column(db.String(80), nullable=False, index=True)
    reporter_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    category = db.Column(db.String(50), nullable=False, index=True)
    severity = db.Column(db.String(20), nullable=False, default="medium")
    status = db.Column(db.String(20), nullable=False, default="open")
    reason = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False)
    platform = db.Column(db.String(50), nullable=True)
    game_version = db.Column(db.String(50), nullable=True)
    assigned_to_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    last_modified_by_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=True
    )
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )
    actioned_at = db.Column(db.DateTime(timezone=True), nullable=True)

    reporter = db.relationship("User", foreign_keys=[reporter_id])
    assigned_to = db.relationship("User", foreign_keys=[assigned_to_id])
    last_modified_by = db.relationship("User", foreign_keys=[last_modified_by_id])
    notes = db.relationship(
        "ReportNote",
        back_populates="report",
        cascade="all, delete-orphan",
        order_by="ReportNote.created_at",
    )

    def to_dict(self, include_notes=False):
        result = {
            "id": self.id,
            "report_number": self.report_number,
            "reported_player": self.reported_player,
            "reporter": (
                {"id": self.reporter.id, "username": self.reporter.username}
                if self.reporter
                else None
            ),
            "category": self.category,
            "severity": self.severity,
            "status": self.status,
            "reason": self.reason,
            "description": self.description,
            "platform": self.platform,
            "game_version": self.game_version,
            "assigned_to": (
                {"id": self.assigned_to.id, "username": self.assigned_to.username}
                if self.assigned_to
                else None
            ),
            "last_modified_by": (
                self.last_modified_by.username if self.last_modified_by else None
            ),
            "created_at": iso_utc(self.created_at),
            "updated_at": iso_utc(self.updated_at),
            "actioned_at": iso_utc(self.actioned_at),
        }
        if include_notes:
            result["notes"] = [note.to_dict() for note in self.notes]
        return result


class ReportNote(db.Model):
    __tablename__ = "player_report_notes"

    id = db.Column(db.Integer, primary_key=True)
    report_id = db.Column(
        db.Integer, db.ForeignKey("player_reports.id", ondelete="CASCADE"), nullable=False
    )
    author_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    body = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    report = db.relationship("PlayerReport", back_populates="notes")
    author = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "body": self.body,
            "author": (
                {"id": self.author.id, "username": self.author.username}
                if self.author
                else None
            ),
            "created_at": iso_utc(self.created_at),
        }


class MatchmakingQueue(db.Model):
    __tablename__ = "matchmaking_queues"
    __table_args__ = (
        db.UniqueConstraint("name", "region", name="uq_matchmaking_queue_region"),
        db.Index("ix_matchmaking_queues_health", "status", "avg_wait_seconds"),
    )

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    game_mode = db.Column(db.String(50), nullable=False, index=True)
    region = db.Column(db.String(30), nullable=False, index=True)
    queued_players = db.Column(db.Integer, nullable=False, default=0)
    avg_wait_seconds = db.Column(db.Float, nullable=False, default=0)
    target_skill_min = db.Column(db.Integer, nullable=False, default=0)
    target_skill_max = db.Column(db.Integer, nullable=False, default=1000)
    status = db.Column(db.String(20), nullable=False, default="active", index=True)
    last_controlled_by_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=True
    )
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    last_controlled_by = db.relationship("User")
    sessions = db.relationship(
        "MatchmakingSession", back_populates="queue", cascade="all, delete-orphan"
    )

    def to_dict(self):
        unhealthy = self.status == "degraded" or self.avg_wait_seconds >= 180
        return {
            "id": self.id,
            "name": self.name,
            "game_mode": self.game_mode,
            "region": self.region,
            "queued_players": self.queued_players,
            "avg_wait_seconds": self.avg_wait_seconds,
            "target_skill_min": self.target_skill_min,
            "target_skill_max": self.target_skill_max,
            "status": self.status,
            "health": "unhealthy" if unhealthy else "healthy",
            "warning": (
                "Average wait time exceeds three minutes."
                if self.avg_wait_seconds >= 180
                else ("Queue is reporting degraded health." if unhealthy else None)
            ),
            "last_controlled_by": (
                self.last_controlled_by.username if self.last_controlled_by else None
            ),
            "updated_at": iso_utc(self.updated_at),
        }


class MatchmakingSession(db.Model):
    __tablename__ = "matchmaking_sessions"
    __table_args__ = (
        db.Index("ix_matchmaking_sessions_started", "started_at"),
        db.Index("ix_matchmaking_sessions_region_mode", "region", "game_mode"),
    )

    id = db.Column(db.Integer, primary_key=True)
    queue_id = db.Column(
        db.Integer, db.ForeignKey("matchmaking_queues.id"), nullable=False
    )
    session_id = db.Column(db.String(80), unique=True, nullable=False)
    region = db.Column(db.String(30), nullable=False)
    game_mode = db.Column(db.String(50), nullable=False)
    players_matched = db.Column(db.Integer, nullable=False, default=0)
    wait_seconds = db.Column(db.Float, nullable=False, default=0)
    skill_spread = db.Column(db.Integer, nullable=False, default=0)
    status = db.Column(db.String(30), nullable=False, default="matched")
    started_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    completed_at = db.Column(db.DateTime(timezone=True), nullable=True)

    queue = db.relationship("MatchmakingQueue", back_populates="sessions")

    def to_dict(self):
        return {
            "id": self.id,
            "session_id": self.session_id,
            "queue_id": self.queue_id,
            "queue_name": self.queue.name if self.queue else None,
            "region": self.region,
            "game_mode": self.game_mode,
            "players_matched": self.players_matched,
            "wait_seconds": self.wait_seconds,
            "skill_spread": self.skill_spread,
            "status": self.status,
            "started_at": iso_utc(self.started_at),
            "completed_at": iso_utc(self.completed_at),
        }


class GameUpdate(db.Model):
    __tablename__ = "game_updates"
    __table_args__ = (
        db.UniqueConstraint("version", "environment", name="uq_game_update_version_env"),
        db.Index("ix_game_updates_status_release", "status", "release_date"),
    )

    id = db.Column(db.Integer, primary_key=True)
    version = db.Column(db.String(50), nullable=False)
    title = db.Column(db.String(160), nullable=False)
    environment = db.Column(db.String(30), nullable=False, default="staging")
    status = db.Column(db.String(30), nullable=False, default="draft")
    release_date = db.Column(db.DateTime(timezone=True), nullable=True)
    author_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    rollout_percentage = db.Column(db.Integer, nullable=False, default=0)
    patch_notes = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    author = db.relationship("User")
    history = db.relationship(
        "GameUpdateHistory",
        back_populates="update",
        cascade="all, delete-orphan",
        order_by="GameUpdateHistory.created_at",
    )

    def to_dict(self, include_history=False):
        result = {
            "id": self.id,
            "version": self.version,
            "title": self.title,
            "environment": self.environment,
            "status": self.status,
            "release_date": iso_utc(self.release_date),
            "author": self.author.username if self.author else None,
            "rollout_percentage": self.rollout_percentage,
            "patch_notes": self.patch_notes,
            "created_at": iso_utc(self.created_at),
            "updated_at": iso_utc(self.updated_at),
        }
        if include_history:
            result["history"] = [entry.to_dict() for entry in self.history]
        return result


class GameUpdateHistory(db.Model):
    __tablename__ = "game_update_history"

    id = db.Column(db.Integer, primary_key=True)
    update_id = db.Column(
        db.Integer, db.ForeignKey("game_updates.id", ondelete="CASCADE"), nullable=False
    )
    action = db.Column(db.String(40), nullable=False)
    from_status = db.Column(db.String(30), nullable=True)
    to_status = db.Column(db.String(30), nullable=False)
    rollout_percentage = db.Column(db.Integer, nullable=False, default=0)
    actor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    update = db.relationship("GameUpdate", back_populates="history")
    actor = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "action": self.action,
            "from_status": self.from_status,
            "to_status": self.to_status,
            "rollout_percentage": self.rollout_percentage,
            "actor": self.actor.username if self.actor else None,
            "created_at": iso_utc(self.created_at),
        }


class AntiCheatDetection(db.Model):
    __tablename__ = "anti_cheat_detections"
    __table_args__ = (
        db.Index("ix_anti_cheat_status_detected", "status", "detected_at"),
        db.Index("ix_anti_cheat_severity_status", "severity", "status"),
    )

    id = db.Column(db.Integer, primary_key=True)
    player_name = db.Column(db.String(80), nullable=False, index=True)
    detection_type = db.Column(db.String(80), nullable=False, index=True)
    confidence = db.Column(db.Float, nullable=False)
    severity = db.Column(db.String(20), nullable=False)
    game_session_id = db.Column(db.String(80), nullable=False, index=True)
    status = db.Column(db.String(30), nullable=False, default="pending")
    detected_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    reviewer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    reviewed_at = db.Column(db.DateTime(timezone=True), nullable=True)
    last_action = db.Column(db.String(40), nullable=True)

    reviewer = db.relationship("User")
    evidence = db.relationship(
        "AntiCheatEvidence",
        back_populates="detection",
        cascade="all, delete-orphan",
    )
    actions = db.relationship(
        "AntiCheatAction",
        back_populates="detection",
        cascade="all, delete-orphan",
        order_by="AntiCheatAction.created_at",
    )

    def to_dict(self, include_details=False):
        result = {
            "id": self.id,
            "player_name": self.player_name,
            "detection_type": self.detection_type,
            "confidence": self.confidence,
            "severity": self.severity,
            "game_session_id": self.game_session_id,
            "status": self.status,
            "detected_at": iso_utc(self.detected_at),
            "reviewer": self.reviewer.username if self.reviewer else None,
            "reviewed_at": iso_utc(self.reviewed_at),
            "last_action": self.last_action,
        }
        if include_details:
            result["evidence"] = [item.to_dict() for item in self.evidence]
            result["actions"] = [item.to_dict() for item in self.actions]
        return result


class AntiCheatEvidence(db.Model):
    __tablename__ = "anti_cheat_evidence"

    id = db.Column(db.Integer, primary_key=True)
    detection_id = db.Column(
        db.Integer,
        db.ForeignKey("anti_cheat_detections.id", ondelete="CASCADE"),
        nullable=False,
    )
    evidence_type = db.Column(db.String(50), nullable=False)
    summary = db.Column(db.Text, nullable=False)
    metadata_json = db.Column(db.JSON, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    detection = db.relationship("AntiCheatDetection", back_populates="evidence")

    def to_dict(self):
        return {
            "id": self.id,
            "evidence_type": self.evidence_type,
            "summary": self.summary,
            "metadata": self.metadata_json or {},
            "created_at": iso_utc(self.created_at),
        }


class AntiCheatAction(db.Model):
    __tablename__ = "anti_cheat_actions"

    id = db.Column(db.Integer, primary_key=True)
    detection_id = db.Column(
        db.Integer,
        db.ForeignKey("anti_cheat_detections.id", ondelete="CASCADE"),
        nullable=False,
    )
    action = db.Column(db.String(40), nullable=False)
    reason = db.Column(db.Text, nullable=False)
    simulated = db.Column(db.Boolean, nullable=False, default=True)
    actor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    detection = db.relationship("AntiCheatDetection", back_populates="actions")
    actor = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "action": self.action,
            "reason": self.reason,
            "simulated": self.simulated,
            "actor": self.actor.username if self.actor else None,
            "created_at": iso_utc(self.created_at),
        }


class GameSupportTicket(db.Model):
    __tablename__ = "game_support_tickets"
    __table_args__ = (
        db.Index("ix_game_support_status_updated", "status", "updated_at"),
        db.Index("ix_game_support_priority_status", "priority", "status"),
    )

    id = db.Column(db.Integer, primary_key=True)
    ticket_number = db.Column(db.String(24), unique=True, nullable=False, index=True)
    subject = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text, nullable=False)
    priority = db.Column(db.String(20), nullable=False, default="medium")
    category = db.Column(db.String(60), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="open")
    player_name = db.Column(db.String(80), nullable=False, index=True)
    created_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    assigned_to_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    last_modified_by_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=True
    )
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )
    closed_at = db.Column(db.DateTime(timezone=True), nullable=True)

    created_by = db.relationship("User", foreign_keys=[created_by_id])
    assigned_to = db.relationship("User", foreign_keys=[assigned_to_id])
    last_modified_by = db.relationship("User", foreign_keys=[last_modified_by_id])
    messages = db.relationship(
        "GameSupportMessage",
        back_populates="ticket",
        cascade="all, delete-orphan",
        order_by="GameSupportMessage.created_at",
    )

    def to_dict(self, include_messages=False, include_internal=False):
        result = {
            "id": self.id,
            "ticket_number": self.ticket_number,
            "subject": self.subject,
            "description": self.description,
            "priority": self.priority,
            "category": self.category,
            "status": self.status,
            "player_name": self.player_name,
            "created_by": (
                self.created_by.username if self.created_by else None
            ),
            "assigned_to": (
                {"id": self.assigned_to.id, "username": self.assigned_to.username}
                if self.assigned_to
                else None
            ),
            "created_at": iso_utc(self.created_at),
            "updated_at": iso_utc(self.updated_at),
            "closed_at": iso_utc(self.closed_at),
        }
        if include_messages:
            result["messages"] = [
                item.to_dict()
                for item in self.messages
                if include_internal or item.message_type != "internal_note"
            ]
        return result


class GameSupportMessage(db.Model):
    __tablename__ = "game_support_messages"

    id = db.Column(db.Integer, primary_key=True)
    ticket_id = db.Column(
        db.Integer,
        db.ForeignKey("game_support_tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    author_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    message_type = db.Column(db.String(30), nullable=False, default="reply")
    body = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    ticket = db.relationship("GameSupportTicket", back_populates="messages")
    author = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "message_type": self.message_type,
            "body": self.body,
            "author": self.author.username if self.author else None,
            "created_at": iso_utc(self.created_at),
        }


class GameAnalyticsEvent(db.Model):
    __tablename__ = "game_analytics_events"
    __table_args__ = (
        db.Index("ix_game_analytics_occurred_type", "occurred_at", "event_type"),
        db.Index("ix_game_analytics_filters", "environment", "region", "platform"),
        db.Index("ix_game_analytics_version_mode", "version", "game_mode"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    event_type = db.Column(db.String(60), nullable=False, index=True)
    game = db.Column(db.String(80), nullable=False)
    game_mode = db.Column(db.String(50), nullable=True)
    region = db.Column(db.String(30), nullable=True)
    platform = db.Column(db.String(40), nullable=True)
    environment = db.Column(db.String(30), nullable=False, default="production")
    version = db.Column(db.String(50), nullable=True)
    session_id = db.Column(db.String(100), nullable=True, index=True)
    duration_seconds = db.Column(db.Float, nullable=True)
    numeric_value = db.Column(db.Float, nullable=True)
    metadata_json = db.Column(db.JSON, nullable=True)
    occurred_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    def to_dict(self):
        return {
            "id": self.id,
            "event_type": self.event_type,
            "game": self.game,
            "game_mode": self.game_mode,
            "region": self.region,
            "platform": self.platform,
            "environment": self.environment,
            "version": self.version,
            "session_id": self.session_id,
            "duration_seconds": self.duration_seconds,
            "numeric_value": self.numeric_value,
            "occurred_at": iso_utc(self.occurred_at),
        }


class JumperPlayerStats(db.Model):
    __tablename__ = "jumper_player_stats"
    __table_args__ = (
        db.Index(
            "ix_jumper_leaderboard",
            "coin_balance",
            "leaderboard_reset_at",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False
    )
    total_runs = db.Column(db.Integer, nullable=False, default=0)
    courses_completed = db.Column(db.Integer, nullable=False, default=0)
    highest_score = db.Column(db.Integer, nullable=False, default=0)
    coin_balance = db.Column(db.Integer, nullable=False, default=0)
    highest_level = db.Column(db.Integer, nullable=False, default=1)
    last_completed_level_name = db.Column(db.String(120), nullable=True)
    best_completion_time = db.Column(db.Float, nullable=True)
    total_completion_time = db.Column(db.Float, nullable=False, default=0)
    best_achieved_at = db.Column(db.DateTime(timezone=True), nullable=True)
    leaderboard_resets = db.Column(db.Integer, nullable=False, default=0)
    leaderboard_reset_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    user = db.relationship("User")
    runs = db.relationship(
        "JumperRun", back_populates="stats", cascade="all, delete-orphan"
    )

    def to_dict(self):
        completion_rate = (
            round((self.courses_completed / self.total_runs) * 100, 1)
            if self.total_runs
            else 0
        )
        average_time = (
            round(self.total_completion_time / self.courses_completed, 2)
            if self.courses_completed
            else None
        )
        return {
            "user_id": self.user_id,
            "username": self.user.username if self.user else None,
            "total_runs": self.total_runs,
            "courses_completed": self.courses_completed,
            "completion_rate": completion_rate,
            "highest_score": self.highest_score,
            "coin_balance": self.coin_balance,
            "highest_level": self.highest_level,
            "last_completed_level_name": self.last_completed_level_name,
            "best_completion_time": self.best_completion_time,
            "average_completion_time": average_time,
            "best_achieved_at": iso_utc(self.best_achieved_at),
            "leaderboard_resets": self.leaderboard_resets,
            "leaderboard_reset_at": iso_utc(self.leaderboard_reset_at),
        }


class JumperRun(db.Model):
    __tablename__ = "jumper_runs"
    __table_args__ = (
        db.Index("ix_jumper_runs_user_occurred", "user_id", "occurred_at"),
        db.Index("ix_jumper_runs_score_level", "score", "level"),
        db.Index(
            "uq_jumper_run_user_client_result",
            "user_id",
            "client_result_id",
            unique=True,
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    stats_id = db.Column(
        db.Integer, db.ForeignKey("jumper_player_stats.id"), nullable=False
    )
    score = db.Column(db.Integer, nullable=False)
    coins = db.Column(db.Integer, nullable=False)
    level = db.Column(db.Integer, nullable=False)
    level_name = db.Column(db.String(120), nullable=False)
    completion_time = db.Column(db.Float, nullable=False)
    completed = db.Column(db.Boolean, nullable=False)
    client_result_id = db.Column(db.String(100), nullable=True)
    occurred_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    user = db.relationship("User")
    stats = db.relationship("JumperPlayerStats", back_populates="runs")

    def to_dict(self):
        return {
            "id": self.id,
            "score": self.score,
            "coins": self.coins,
            "level": self.level,
            "level_name": self.level_name,
            "completion_time": self.completion_time,
            "completed": self.completed,
            "client_result_id": self.client_result_id,
            "occurred_at": iso_utc(self.occurred_at),
        }
