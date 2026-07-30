"""Create tickets table.

Revision ID: 6f42a7c91b20
Revises: 8c8950ec2c98
Create Date: 2026-07-29 00:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "6f42a7c91b20"
down_revision = "8c8950ec2c98"
branch_labels = None
depends_on = None


def upgrade():
    # Local launcher builds historically called db.create_all() before
    # migrations ran. Adopt that existing table without replacing its data.
    if sa.inspect(op.get_bind()).has_table("tickets"):
        return

    op.create_table(
        "tickets",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("ticket_number", sa.String(length=20), nullable=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("ticket_type", sa.String(length=50), nullable=False),
        sa.Column("priority", sa.String(length=20), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("category", sa.String(length=80), nullable=True),
        sa.Column("environment", sa.String(length=50), nullable=True),
        sa.Column("affected_service", sa.String(length=120), nullable=True),
        sa.Column("created_by_id", sa.Integer(), nullable=False),
        sa.Column("assigned_to_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("resolved_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["assigned_to_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("tickets", schema=None) as batch_op:
        batch_op.create_index(
            batch_op.f("ix_tickets_ticket_number"),
            ["ticket_number"],
            unique=True,
        )


def downgrade():
    if not sa.inspect(op.get_bind()).has_table("tickets"):
        return

    with op.batch_alter_table("tickets", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_tickets_ticket_number"))

    op.drop_table("tickets")
