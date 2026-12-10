"""Multi-LLM Gateway tables (provider_configs, gateway_requests).

Revision ID: 0002_multi_llm_gateway_tables
Revises: 0001_initial_foundation
Create Date: 2026-12-10 00:10:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_multi_llm_gateway_tables"
down_revision: Union[str, None] = "0001_initial_foundation"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "provider_configs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("provider_name", sa.String(length=64), nullable=False),
        sa.Column("display_name", sa.String(length=128), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False),
        sa.Column("default_timeout_seconds", sa.Float(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("provider_name"),
    )
    op.create_index("ix_provider_configs_provider_name", "provider_configs", ["provider_name"])

    op.create_table(
        "gateway_requests",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("request_id", sa.String(length=64), nullable=False),
        sa.Column("provider", sa.String(length=64), nullable=False),
        sa.Column("model", sa.String(length=128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("latency_ms", sa.Float(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("input_tokens", sa.Integer(), nullable=True),
        sa.Column("output_tokens", sa.Integer(), nullable=True),
        sa.Column("total_tokens", sa.Integer(), nullable=True),
        sa.Column("estimated_cost_usd", sa.Float(), nullable=True),
        sa.Column("finish_reason", sa.String(length=64), nullable=True),
        sa.Column("error_category", sa.String(length=64), nullable=True),
        sa.Column("prompt_preview", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("request_id"),
    )
    op.create_index("ix_gateway_requests_request_id", "gateway_requests", ["request_id"])
    op.create_index("ix_gateway_requests_provider", "gateway_requests", ["provider"])
    op.create_index("ix_gateway_requests_model", "gateway_requests", ["model"])
    op.create_index("ix_gateway_requests_created_at", "gateway_requests", ["created_at"])
    op.create_index("ix_gateway_requests_status", "gateway_requests", ["status"])


def downgrade() -> None:
    op.drop_index("ix_gateway_requests_status", table_name="gateway_requests")
    op.drop_index("ix_gateway_requests_created_at", table_name="gateway_requests")
    op.drop_index("ix_gateway_requests_model", table_name="gateway_requests")
    op.drop_index("ix_gateway_requests_provider", table_name="gateway_requests")
    op.drop_index("ix_gateway_requests_request_id", table_name="gateway_requests")
    op.drop_table("gateway_requests")

    op.drop_index("ix_provider_configs_provider_name", table_name="provider_configs")
    op.drop_table("provider_configs")
