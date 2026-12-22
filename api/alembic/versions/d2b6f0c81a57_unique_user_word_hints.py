"""one row per revealed hint

`user_word_hints` recorded which hints a player had used, but nothing stopped
the same hint being recorded twice. A double-clicked button did exactly that,
and used up two of the player's hints for one.

Duplicates are deleted first, or the constraint could not be created. That
gives the player back a hint they never received.

Revision ID: d2b6f0c81a57
Revises: c3f81a92de04
Create Date: 2026-12-22

"""
from typing import Sequence, Union

from alembic import op

revision: str = 'd2b6f0c81a57'
down_revision: Union[str, Sequence[str], None] = 'c3f81a92de04'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

COLUMNS = ['user_id', 'daily_word_id', 'word_hint_id']


def upgrade() -> None:
    op.execute(
        "DELETE FROM user_word_hints a USING user_word_hints b "
        "WHERE a.id > b.id AND a.user_id = b.user_id "
        "AND a.daily_word_id = b.daily_word_id AND a.word_hint_id = b.word_hint_id"
    )
    # The constraint brings its own index over the same columns.
    op.drop_index('ix_user_word_hints_user_hint_daily', table_name='user_word_hints')
    op.create_unique_constraint('uq_user_word_hint_per_game', 'user_word_hints', COLUMNS)


def downgrade() -> None:
    op.drop_constraint('uq_user_word_hint_per_game', 'user_word_hints', type_='unique')
    op.create_index(
        'ix_user_word_hints_user_hint_daily',
        'user_word_hints',
        ['user_id', 'word_hint_id', 'daily_word_id'],
        unique=False,
    )
