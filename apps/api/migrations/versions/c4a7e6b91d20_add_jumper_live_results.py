"""Add live Jumper course results and coin ladder resets.

Revision ID: c4a7e6b91d20
Revises: b7f21c9d4a10
"""

from alembic import op
import sqlalchemy as sa


revision = "c4a7e6b91d20"
down_revision = "b7f21c9d4a10"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("jumper_player_stats") as batch_op:
        batch_op.add_column(
            sa.Column("last_completed_level_name", sa.String(length=120), nullable=True)
        )
        batch_op.add_column(
            sa.Column(
                "leaderboard_resets",
                sa.Integer(),
                nullable=False,
                server_default="0",
            )
        )
        batch_op.add_column(
            sa.Column("leaderboard_reset_at", sa.DateTime(timezone=True), nullable=True)
        )
        batch_op.drop_index("ix_jumper_leaderboard")
        batch_op.create_index(
            "ix_jumper_leaderboard",
            ["coin_balance", "leaderboard_reset_at"],
            unique=False,
        )

    with op.batch_alter_table("jumper_runs") as batch_op:
        batch_op.add_column(
            sa.Column(
                "level_name",
                sa.String(length=120),
                nullable=False,
                server_default="Unknown course",
            )
        )
        batch_op.add_column(
            sa.Column("client_result_id", sa.String(length=100), nullable=True)
        )
        batch_op.create_index(
            "uq_jumper_run_user_client_result",
            ["user_id", "client_result_id"],
            unique=True,
        )


def downgrade():
    with op.batch_alter_table("jumper_runs") as batch_op:
        batch_op.drop_index("uq_jumper_run_user_client_result")
        batch_op.drop_column("client_result_id")
        batch_op.drop_column("level_name")

    with op.batch_alter_table("jumper_player_stats") as batch_op:
        batch_op.drop_index("ix_jumper_leaderboard")
        batch_op.create_index(
            "ix_jumper_leaderboard",
            ["highest_score", "highest_level", "best_completion_time"],
            unique=False,
        )
        batch_op.drop_column("leaderboard_reset_at")
        batch_op.drop_column("leaderboard_resets")
        batch_op.drop_column("last_completed_level_name")
