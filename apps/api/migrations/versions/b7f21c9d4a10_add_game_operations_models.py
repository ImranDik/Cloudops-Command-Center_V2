"""Add persisted game operations and analytics models.

Revision ID: b7f21c9d4a10
Revises: 6f42a7c91b20
Create Date: 2026-07-29 14:00:00
"""

from alembic import op
import sqlalchemy as sa


revision = "b7f21c9d4a10"
down_revision = "6f42a7c91b20"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "player_reports",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("report_number", sa.String(length=24), nullable=False),
        sa.Column("reported_player", sa.String(length=80), nullable=False),
        sa.Column("reporter_id", sa.Integer(), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("severity", sa.String(length=20), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("reason", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("platform", sa.String(length=50), nullable=True),
        sa.Column("game_version", sa.String(length=50), nullable=True),
        sa.Column("assigned_to_id", sa.Integer(), nullable=True),
        sa.Column("last_modified_by_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("actioned_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["assigned_to_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["last_modified_by_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["reporter_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_player_reports_category", "player_reports", ["category"], unique=False
    )
    op.create_index(
        "ix_player_reports_report_number",
        "player_reports",
        ["report_number"],
        unique=True,
    )
    op.create_index(
        "ix_player_reports_reported_player",
        "player_reports",
        ["reported_player"],
        unique=False,
    )
    op.create_index(
        "ix_player_reports_severity_status",
        "player_reports",
        ["severity", "status"],
        unique=False,
    )
    op.create_index(
        "ix_player_reports_status_created",
        "player_reports",
        ["status", "created_at"],
        unique=False,
    )
    op.create_table(
        "player_report_notes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("report_id", sa.Integer(), nullable=False),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"]),
        sa.ForeignKeyConstraint(
            ["report_id"], ["player_reports.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "matchmaking_queues",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("game_mode", sa.String(length=50), nullable=False),
        sa.Column("region", sa.String(length=30), nullable=False),
        sa.Column("queued_players", sa.Integer(), nullable=False),
        sa.Column("avg_wait_seconds", sa.Float(), nullable=False),
        sa.Column("target_skill_min", sa.Integer(), nullable=False),
        sa.Column("target_skill_max", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("last_controlled_by_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["last_controlled_by_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "name", "region", name="uq_matchmaking_queue_region"
        ),
    )
    op.create_index(
        "ix_matchmaking_queues_game_mode",
        "matchmaking_queues",
        ["game_mode"],
        unique=False,
    )
    op.create_index(
        "ix_matchmaking_queues_health",
        "matchmaking_queues",
        ["status", "avg_wait_seconds"],
        unique=False,
    )
    op.create_index(
        "ix_matchmaking_queues_region",
        "matchmaking_queues",
        ["region"],
        unique=False,
    )
    op.create_index(
        "ix_matchmaking_queues_status",
        "matchmaking_queues",
        ["status"],
        unique=False,
    )
    op.create_table(
        "matchmaking_sessions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("queue_id", sa.Integer(), nullable=False),
        sa.Column("session_id", sa.String(length=80), nullable=False),
        sa.Column("region", sa.String(length=30), nullable=False),
        sa.Column("game_mode", sa.String(length=50), nullable=False),
        sa.Column("players_matched", sa.Integer(), nullable=False),
        sa.Column("wait_seconds", sa.Float(), nullable=False),
        sa.Column("skill_spread", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["queue_id"], ["matchmaking_queues.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("session_id"),
    )
    op.create_index(
        "ix_matchmaking_sessions_region_mode",
        "matchmaking_sessions",
        ["region", "game_mode"],
        unique=False,
    )
    op.create_index(
        "ix_matchmaking_sessions_started",
        "matchmaking_sessions",
        ["started_at"],
        unique=False,
    )

    op.create_table(
        "game_updates",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("version", sa.String(length=50), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("environment", sa.String(length=30), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("release_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("rollout_percentage", sa.Integer(), nullable=False),
        sa.Column("patch_notes", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "version", "environment", name="uq_game_update_version_env"
        ),
    )
    op.create_index(
        "ix_game_updates_status_release",
        "game_updates",
        ["status", "release_date"],
        unique=False,
    )
    op.create_table(
        "game_update_history",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("update_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=40), nullable=False),
        sa.Column("from_status", sa.String(length=30), nullable=True),
        sa.Column("to_status", sa.String(length=30), nullable=False),
        sa.Column("rollout_percentage", sa.Integer(), nullable=False),
        sa.Column("actor_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"]),
        sa.ForeignKeyConstraint(
            ["update_id"], ["game_updates.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "anti_cheat_detections",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("player_name", sa.String(length=80), nullable=False),
        sa.Column("detection_type", sa.String(length=80), nullable=False),
        sa.Column("confidence", sa.Float(), nullable=False),
        sa.Column("severity", sa.String(length=20), nullable=False),
        sa.Column("game_session_id", sa.String(length=80), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("detected_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reviewer_id", sa.Integer(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_action", sa.String(length=40), nullable=True),
        sa.ForeignKeyConstraint(["reviewer_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_anti_cheat_detections_detection_type",
        "anti_cheat_detections",
        ["detection_type"],
        unique=False,
    )
    op.create_index(
        "ix_anti_cheat_detections_game_session_id",
        "anti_cheat_detections",
        ["game_session_id"],
        unique=False,
    )
    op.create_index(
        "ix_anti_cheat_detections_player_name",
        "anti_cheat_detections",
        ["player_name"],
        unique=False,
    )
    op.create_index(
        "ix_anti_cheat_severity_status",
        "anti_cheat_detections",
        ["severity", "status"],
        unique=False,
    )
    op.create_index(
        "ix_anti_cheat_status_detected",
        "anti_cheat_detections",
        ["status", "detected_at"],
        unique=False,
    )
    op.create_table(
        "anti_cheat_evidence",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("detection_id", sa.Integer(), nullable=False),
        sa.Column("evidence_type", sa.String(length=50), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("metadata_json", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["detection_id"], ["anti_cheat_detections.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "anti_cheat_actions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("detection_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=40), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("simulated", sa.Boolean(), nullable=False),
        sa.Column("actor_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"]),
        sa.ForeignKeyConstraint(
            ["detection_id"], ["anti_cheat_detections.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "game_support_tickets",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("ticket_number", sa.String(length=24), nullable=False),
        sa.Column("subject", sa.String(length=180), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("priority", sa.String(length=20), nullable=False),
        sa.Column("category", sa.String(length=60), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("player_name", sa.String(length=80), nullable=False),
        sa.Column("created_by_id", sa.Integer(), nullable=False),
        sa.Column("assigned_to_id", sa.Integer(), nullable=True),
        sa.Column("last_modified_by_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("closed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["assigned_to_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["last_modified_by_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_game_support_priority_status",
        "game_support_tickets",
        ["priority", "status"],
        unique=False,
    )
    op.create_index(
        "ix_game_support_status_updated",
        "game_support_tickets",
        ["status", "updated_at"],
        unique=False,
    )
    op.create_index(
        "ix_game_support_tickets_player_name",
        "game_support_tickets",
        ["player_name"],
        unique=False,
    )
    op.create_index(
        "ix_game_support_tickets_ticket_number",
        "game_support_tickets",
        ["ticket_number"],
        unique=True,
    )
    op.create_table(
        "game_support_messages",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("message_type", sa.String(length=30), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"]),
        sa.ForeignKeyConstraint(
            ["ticket_id"], ["game_support_tickets.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "game_analytics_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("event_type", sa.String(length=60), nullable=False),
        sa.Column("game", sa.String(length=80), nullable=False),
        sa.Column("game_mode", sa.String(length=50), nullable=True),
        sa.Column("region", sa.String(length=30), nullable=True),
        sa.Column("platform", sa.String(length=40), nullable=True),
        sa.Column("environment", sa.String(length=30), nullable=False),
        sa.Column("version", sa.String(length=50), nullable=True),
        sa.Column("session_id", sa.String(length=100), nullable=True),
        sa.Column("duration_seconds", sa.Float(), nullable=True),
        sa.Column("numeric_value", sa.Float(), nullable=True),
        sa.Column("metadata_json", sa.JSON(), nullable=True),
        sa.Column("occurred_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_game_analytics_events_event_type",
        "game_analytics_events",
        ["event_type"],
        unique=False,
    )
    op.create_index(
        "ix_game_analytics_events_session_id",
        "game_analytics_events",
        ["session_id"],
        unique=False,
    )
    op.create_index(
        "ix_game_analytics_filters",
        "game_analytics_events",
        ["environment", "region", "platform"],
        unique=False,
    )
    op.create_index(
        "ix_game_analytics_occurred_type",
        "game_analytics_events",
        ["occurred_at", "event_type"],
        unique=False,
    )
    op.create_index(
        "ix_game_analytics_version_mode",
        "game_analytics_events",
        ["version", "game_mode"],
        unique=False,
    )

    op.create_table(
        "jumper_player_stats",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("total_runs", sa.Integer(), nullable=False),
        sa.Column("courses_completed", sa.Integer(), nullable=False),
        sa.Column("highest_score", sa.Integer(), nullable=False),
        sa.Column("coin_balance", sa.Integer(), nullable=False),
        sa.Column("highest_level", sa.Integer(), nullable=False),
        sa.Column("best_completion_time", sa.Float(), nullable=True),
        sa.Column("total_completion_time", sa.Float(), nullable=False),
        sa.Column("best_achieved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index(
        "ix_jumper_leaderboard",
        "jumper_player_stats",
        ["highest_score", "highest_level", "best_completion_time"],
        unique=False,
    )
    op.create_table(
        "jumper_runs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("stats_id", sa.Integer(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("coins", sa.Integer(), nullable=False),
        sa.Column("level", sa.Integer(), nullable=False),
        sa.Column("completion_time", sa.Float(), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False),
        sa.Column("occurred_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["stats_id"], ["jumper_player_stats.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_jumper_runs_score_level",
        "jumper_runs",
        ["score", "level"],
        unique=False,
    )
    op.create_index(
        "ix_jumper_runs_user_occurred",
        "jumper_runs",
        ["user_id", "occurred_at"],
        unique=False,
    )


def downgrade():
    op.drop_index("ix_jumper_runs_user_occurred", table_name="jumper_runs")
    op.drop_index("ix_jumper_runs_score_level", table_name="jumper_runs")
    op.drop_table("jumper_runs")
    op.drop_index("ix_jumper_leaderboard", table_name="jumper_player_stats")
    op.drop_table("jumper_player_stats")
    op.drop_index("ix_game_analytics_version_mode", table_name="game_analytics_events")
    op.drop_index("ix_game_analytics_occurred_type", table_name="game_analytics_events")
    op.drop_index("ix_game_analytics_filters", table_name="game_analytics_events")
    op.drop_index(
        "ix_game_analytics_events_session_id", table_name="game_analytics_events"
    )
    op.drop_index(
        "ix_game_analytics_events_event_type", table_name="game_analytics_events"
    )
    op.drop_table("game_analytics_events")
    op.drop_table("game_support_messages")
    op.drop_index(
        "ix_game_support_tickets_ticket_number", table_name="game_support_tickets"
    )
    op.drop_index(
        "ix_game_support_tickets_player_name", table_name="game_support_tickets"
    )
    op.drop_index("ix_game_support_status_updated", table_name="game_support_tickets")
    op.drop_index("ix_game_support_priority_status", table_name="game_support_tickets")
    op.drop_table("game_support_tickets")
    op.drop_table("anti_cheat_actions")
    op.drop_table("anti_cheat_evidence")
    op.drop_index("ix_anti_cheat_status_detected", table_name="anti_cheat_detections")
    op.drop_index("ix_anti_cheat_severity_status", table_name="anti_cheat_detections")
    op.drop_index(
        "ix_anti_cheat_detections_player_name", table_name="anti_cheat_detections"
    )
    op.drop_index(
        "ix_anti_cheat_detections_game_session_id",
        table_name="anti_cheat_detections",
    )
    op.drop_index(
        "ix_anti_cheat_detections_detection_type",
        table_name="anti_cheat_detections",
    )
    op.drop_table("anti_cheat_detections")
    op.drop_table("game_update_history")
    op.drop_index("ix_game_updates_status_release", table_name="game_updates")
    op.drop_table("game_updates")
    op.drop_index(
        "ix_matchmaking_sessions_started", table_name="matchmaking_sessions"
    )
    op.drop_index(
        "ix_matchmaking_sessions_region_mode", table_name="matchmaking_sessions"
    )
    op.drop_table("matchmaking_sessions")
    op.drop_index("ix_matchmaking_queues_status", table_name="matchmaking_queues")
    op.drop_index("ix_matchmaking_queues_region", table_name="matchmaking_queues")
    op.drop_index("ix_matchmaking_queues_health", table_name="matchmaking_queues")
    op.drop_index("ix_matchmaking_queues_game_mode", table_name="matchmaking_queues")
    op.drop_table("matchmaking_queues")
    op.drop_table("player_report_notes")
    op.drop_index("ix_player_reports_status_created", table_name="player_reports")
    op.drop_index("ix_player_reports_severity_status", table_name="player_reports")
    op.drop_index("ix_player_reports_reported_player", table_name="player_reports")
    op.drop_index("ix_player_reports_report_number", table_name="player_reports")
    op.drop_index("ix_player_reports_category", table_name="player_reports")
    op.drop_table("player_reports")
