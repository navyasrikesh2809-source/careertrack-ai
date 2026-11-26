"""enforce one primary resume per user

Revision ID: 7c42b30a8e15
Revises: 5a995d9fcae2
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "7c42b30a8e15"
down_revision: Union[str, None] = "5a995d9fcae2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index(
        "uq_resumes_user_primary",
        "resumes",
        ["user_id"],
        unique=True,
        postgresql_where=sa.text("is_primary"),
        sqlite_where=sa.text("is_primary"),
    )


def downgrade() -> None:
    op.drop_index("uq_resumes_user_primary", table_name="resumes")
