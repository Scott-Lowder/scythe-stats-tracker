"""Scythe end-game scoring.

IMPORTANT: This is a *placeholder* formula until we confirm real rules with you.

Real Scythe scoring (high level, from memory — VERIFY):
- Popularity track has three bands that change how territories and resources score.
- Coins are worth 1 each.
- Stars: completing objectives places stars; they do NOT have a separate point value
  beyond enabling end of game / presence on board — actually wait: stars themselves
  are not points; objectives matter for ending the game. Popularity/territory/resources/coins are.
- Structure bonus tile gives points based on structures in a pattern.

Placeholder used for scaffold (clearly wrong, replace soon):
    total = coins + territories + (resources // 2) + structure_bonus

We still store stars & popularity so the review UI and CV can populate them.
"""

from app.schemas.game import PlayerResultCreate


def compute_player_score(player: PlayerResultCreate) -> int:
    """Compute one player's total. Replace with real Scythe formula."""
    # TODO(scoring): implement popularity-band multipliers for territories & resources
    # TODO(scoring): confirm whether structure_bonus is separate or part of board end scoring
    return (
        player.coins
        + player.territories
        + (player.resources // 2)
        + player.structure_bonus
    )


def assign_winners(scores: list[int]) -> list[bool]:
    """Mark all players tied for highest score as winners."""
    if not scores:
        return []
    best = max(scores)
    return [s == best and best >= 0 for s in scores]
