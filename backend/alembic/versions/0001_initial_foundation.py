"""Initial Phase 1 foundation migration.

Revision ID: 0001_initial_foundation
Revises:
Create Date: 2026-12-10 00:00:00

"""
from typing import Sequence, Union

revision: str = "0001_initial_foundation"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Phase 1 establishes Alembic migration infrastructure without business tables.
    pass


def downgrade() -> None:
    pass
