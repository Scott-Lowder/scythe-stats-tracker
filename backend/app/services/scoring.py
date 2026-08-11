"""Scythe end-game scoring (project formula + popularity tiers).

    total = (stars × star_value)
          + (territories × territory_value)
          + ((resources // 2) × resource_pair_value)
          + coins

Star / territory / resource-pair values come from the popularity track band:

| Popularity | Per star | Per territory | Per 2 resources |
|------------|----------|---------------|-----------------|
| 0–6        | 3        | 2             | 1               |
| 7–12       | 4        | 3             | 2               |
| 13–18      | 5        | 4             | 3               |

Notes:
- ``structure_bonus`` is still stored on player results but is **not** in this total.
- Popularity outside 0–18 is clamped so bad form/CV input still scores cleanly.
"""

from __future__ import annotations

from app.schemas.game import PlayerResultCreate


def popularity_band_values(popularity: int) -> tuple[int, int, int]:
    """Return (per_star, per_territory, per_two_resources) for a popularity value."""
    p = max(0, min(int(popularity), 18))
    if p <= 6:
        return 3, 2, 1
    if p <= 12:
        return 4, 3, 2
    return 5, 4, 3


def compute_player_score(player: PlayerResultCreate) -> int:
    """Compute one player's total from stored components."""
    star_v, terr_v, res_v = popularity_band_values(player.popularity)
    resource_pairs = player.resources // 2
    return (
        player.stars * star_v
        + player.territories * terr_v
        + resource_pairs * res_v
        + player.coins
    )


def assign_winners(scores: list[int]) -> list[bool]:
    """Mark all players tied for highest score as winners."""
    if not scores:
        return []
    best = max(scores)
    return [s == best and best >= 0 for s in scores]
