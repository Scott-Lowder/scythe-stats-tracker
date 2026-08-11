"""Unit tests for Scythe scoring with popularity tiers."""

from app.models.enums import Faction
from app.schemas.game import PlayerResultCreate
from app.services.scoring import (
    assign_winners,
    compute_player_score,
    popularity_band_values,
)


def _player(**kwargs) -> PlayerResultCreate:
    base = dict(
        seat=1,
        faction=Faction.NORDIC,
        coins=0,
        stars=0,
        popularity=0,
        territories=0,
        resources=0,
        structure_bonus=0,
    )
    base.update(kwargs)
    return PlayerResultCreate(**base)


def test_popularity_bands():
    assert popularity_band_values(0) == (3, 2, 1)
    assert popularity_band_values(6) == (3, 2, 1)
    assert popularity_band_values(7) == (4, 3, 2)
    assert popularity_band_values(12) == (4, 3, 2)
    assert popularity_band_values(13) == (5, 4, 3)
    assert popularity_band_values(18) == (5, 4, 3)
    assert popularity_band_values(-2) == (3, 2, 1)
    assert popularity_band_values(99) == (5, 4, 3)


def test_low_band():
    # pop 5 → 3/2/1
    # 2*3 + 4*2 + (5//2)*1 + 10 = 6 + 8 + 2 + 10 = 26
    p = _player(stars=2, popularity=5, territories=4, resources=5, coins=10)
    assert compute_player_score(p) == 26


def test_mid_band():
    # pop 10 → 4/3/2
    # 3*4 + 6*3 + (8//2)*2 + 20 = 12 + 18 + 8 + 20 = 58
    p = _player(stars=3, popularity=10, territories=6, resources=8, coins=20)
    assert compute_player_score(p) == 58


def test_high_band():
    # pop 15 → 5/4/3
    # 4*5 + 5*4 + (7//2)*3 + 12 = 20 + 20 + 9 + 12 = 61
    p = _player(stars=4, popularity=15, territories=5, resources=7, coins=12)
    assert compute_player_score(p) == 61


def test_structure_bonus_not_included():
    a = _player(coins=10, structure_bonus=0)
    b = _player(coins=10, structure_bonus=99)
    assert compute_player_score(a) == compute_player_score(b) == 10


def test_assign_winners_ties():
    assert assign_winners([10, 30, 30, 5]) == [False, True, True, False]
    assert assign_winners([]) == []
