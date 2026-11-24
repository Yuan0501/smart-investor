"""rename stocks.create_at to created_at

Revision ID: 9b8f56c20115
Revises: 5bb6861bd730
Create Date: 2026-11-24 15:53:45.815428

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9b8f56c20115'
down_revision: Union[str, Sequence[str], None] = '5bb6861bd730'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Rename in place so existing rows keep their timestamps.
    op.alter_column('stocks', 'create_at', new_column_name='created_at')


def downgrade() -> None:
    """Downgrade schema."""
    op.alter_column('stocks', 'created_at', new_column_name='create_at')
