"""Domain enums for Scythe.

Scoring / faction notes are provisional — confirm with the user as we build.
"""

from enum import StrEnum


class Faction(StrEnum):
    """Base-game factions. Expansions can be added later."""

    NORDIC = "nordic"
    RUSVIET = "rusviet"
    CRIMEA = "crimea"
    SAXONY = "saxony"
    POLANIA = "polania"
    ALBION = "albion"  # Invaders from Afar
    TOGAWA = "togawa"  # Invaders from Afar


class PlayerMat(StrEnum):
    """Base player mats. Names follow common community usage."""

    INDUSTRIAL = "industrial"
    ENGINEERING = "engineering"
    PATRIOTIC = "patriotic"
    MECHANICAL = "mechanical"
    AGRICULTURAL = "agricultural"
    # Invaders mats (provisional names)
    MILITANT = "militant"
    INNOVATIVE = "innovative"


class GameStatus(StrEnum):
    DRAFT = "draft"  # upload / in review
    CONFIRMED = "confirmed"  # counts toward community stats
