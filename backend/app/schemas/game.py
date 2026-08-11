from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import Faction, GameStatus, PlayerMat


class PlayerResultBase(BaseModel):
    seat: int = Field(ge=1, le=7)
    display_name: str | None = None
    faction: Faction
    player_mat: PlayerMat | None = None
    coins: int = Field(default=0, ge=0)
    stars: int = Field(default=0, ge=0, le=6)
    popularity: int = Field(default=0, ge=0, le=18)
    territories: int = Field(default=0, ge=0)
    resources: int = Field(default=0, ge=0)
    structure_bonus: int = Field(default=0, ge=0)


class PlayerResultCreate(PlayerResultBase):
    pass


class PlayerResultRead(PlayerResultBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    total_score: int
    is_winner: bool
    estimated_stars: int | None = None
    estimated_popularity: int | None = None
    estimated_territories: int | None = None
    estimated_resources: int | None = None


class GameCreate(BaseModel):
    notes: str | None = None
    played_at: datetime | None = None
    players: list[PlayerResultCreate] = Field(min_length=1, max_length=7)
    # If true, game counts toward community stats immediately
    confirm: bool = True

    @field_validator("players")
    @classmethod
    def unique_factions(cls, players: list[PlayerResultCreate]) -> list[PlayerResultCreate]:
        factions = [p.faction for p in players]
        if len(factions) != len(set(factions)):
            raise ValueError("Each faction may only appear once per game")
        seats = [p.seat for p in players]
        if len(seats) != len(set(seats)):
            raise ValueError("Each seat must be unique")
        return players


class GameRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: GameStatus
    notes: str | None
    board_image_path: str | None
    player_count: int
    played_at: datetime | None
    created_at: datetime
    updated_at: datetime
    players: list[PlayerResultRead]


class GameListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: GameStatus
    player_count: int
    played_at: datetime | None
    created_at: datetime
    winner_faction: str | None = None
    winner_score: int | None = None


class ComponentAverages(BaseModel):
    """Mean score components across a set of player results."""

    avg_score: float | None = None
    avg_coins: float | None = None
    avg_stars: float | None = None
    avg_popularity: float | None = None
    avg_territories: float | None = None
    avg_resources: float | None = None
    avg_structure_bonus: float | None = None


class MatStats(ComponentAverages):
    """Stats for one player mat within a faction (or overall)."""

    # None means "mat not recorded" for that player result
    player_mat: PlayerMat | None = None
    games_played: int
    wins: int
    win_rate: float


class FactionStats(ComponentAverages):
    faction: Faction
    games_played: int
    wins: int
    win_rate: float
    by_mat: list[MatStats] = Field(default_factory=list)


class CommunityStats(BaseModel):
    total_games: int
    total_player_results: int
    avg_score_overall: float | None
    # Echo of filters applied (helps the UI stay honest)
    filters: dict[str, int | str | None] | None = None
    by_faction: list[FactionStats]
