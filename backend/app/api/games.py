from collections import defaultdict
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.models.enums import Faction, GameStatus, PlayerMat
from app.models.game import Game, PlayerResult
from app.schemas.game import (
    CommunityStats,
    FactionStats,
    GameCreate,
    GameListItem,
    GameRead,
    MatStats,
)
from app.services.scoring import assign_winners, compute_player_score

router = APIRouter(prefix="/games", tags=["games"])


def _to_list_item(game: Game) -> GameListItem:
    winner = next((p for p in game.players if p.is_winner), None)
    return GameListItem(
        id=game.id,
        status=GameStatus(game.status),
        player_count=game.player_count,
        played_at=game.played_at,
        created_at=game.created_at,
        winner_faction=winner.faction if winner else None,
        winner_score=winner.total_score if winner else None,
    )


def _avg(total: float, n: int) -> float | None:
    return (total / n) if n else None


def _empty_bucket() -> dict[str, Any]:
    return {
        "games": 0,
        "wins": 0,
        "score_sum": 0,
        "coins_sum": 0,
        "stars_sum": 0,
        "popularity_sum": 0,
        "territories_sum": 0,
        "resources_sum": 0,
        "structure_bonus_sum": 0,
    }


def _accumulate(bucket: dict[str, Any], p: PlayerResult) -> None:
    bucket["games"] += 1
    bucket["wins"] += 1 if p.is_winner else 0
    bucket["score_sum"] += p.total_score
    bucket["coins_sum"] += p.coins
    bucket["stars_sum"] += p.stars
    bucket["popularity_sum"] += p.popularity
    bucket["territories_sum"] += p.territories
    bucket["resources_sum"] += p.resources
    bucket["structure_bonus_sum"] += p.structure_bonus


def _averages_from_bucket(bucket: dict[str, Any]) -> dict[str, float | None]:
    n = bucket["games"]
    return {
        "avg_score": _avg(bucket["score_sum"], n),
        "avg_coins": _avg(bucket["coins_sum"], n),
        "avg_stars": _avg(bucket["stars_sum"], n),
        "avg_popularity": _avg(bucket["popularity_sum"], n),
        "avg_territories": _avg(bucket["territories_sum"], n),
        "avg_resources": _avg(bucket["resources_sum"], n),
        "avg_structure_bonus": _avg(bucket["structure_bonus_sum"], n),
    }


def _mat_stats_from_bucket(mat_key: str | None, bucket: dict[str, Any]) -> MatStats:
    n = bucket["games"]
    wins = bucket["wins"]
    mat_enum: PlayerMat | None = None
    if mat_key is not None:
        try:
            mat_enum = PlayerMat(mat_key)
        except ValueError:
            mat_enum = None
    return MatStats(
        player_mat=mat_enum,
        games_played=n,
        wins=wins,
        win_rate=(wins / n) if n else 0.0,
        **_averages_from_bucket(bucket),
    )


@router.get("", response_model=list[GameListItem])
def list_games(
    status_filter: GameStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> list[GameListItem]:
    stmt = (
        select(Game)
        .options(selectinload(Game.players))
        .order_by(Game.created_at.desc())
        .limit(limit)
    )
    if status_filter is not None:
        stmt = stmt.where(Game.status == status_filter.value)
    games = db.scalars(stmt).all()
    return [_to_list_item(g) for g in games]


@router.get("/stats/community", response_model=CommunityStats)
def community_stats(
    min_player_count: int | None = Query(
        default=None, ge=1, le=7, description="Only games with at least this many players"
    ),
    max_player_count: int | None = Query(
        default=None, ge=1, le=7, description="Only games with at most this many players"
    ),
    faction: Faction | None = Query(
        default=None, description="If set, only return this faction (with its mat breakdown)"
    ),
    player_mat: PlayerMat | None = Query(
        default=None, description="Only include player results that used this mat"
    ),
    db: Session = Depends(get_db),
) -> CommunityStats:
    """Aggregate stats from confirmed games, with optional filters."""
    confirmed = GameStatus.CONFIRMED.value

    game_filters = [Game.status == confirmed]
    if min_player_count is not None:
        game_filters.append(Game.player_count >= min_player_count)
    if max_player_count is not None:
        game_filters.append(Game.player_count <= max_player_count)

    total_games = (
        db.scalar(select(func.count()).select_from(Game).where(*game_filters)) or 0
    )

    player_stmt = (
        select(PlayerResult)
        .join(Game, Game.id == PlayerResult.game_id)
        .where(*game_filters)
    )
    if faction is not None:
        player_stmt = player_stmt.where(PlayerResult.faction == faction.value)
    if player_mat is not None:
        player_stmt = player_stmt.where(PlayerResult.player_mat == player_mat.value)

    player_rows = db.scalars(player_stmt).all()

    # faction -> overall bucket, and faction -> mat_key -> bucket
    by_faction: dict[str, dict[str, Any]] = defaultdict(_empty_bucket)
    by_faction_mat: dict[str, dict[str | None, dict[str, Any]]] = defaultdict(
        lambda: defaultdict(_empty_bucket)
    )
    total_score_sum = 0

    for p in player_rows:
        _accumulate(by_faction[p.faction], p)
        _accumulate(by_faction_mat[p.faction][p.player_mat], p)
        total_score_sum += p.total_score

    factions_to_emit: list[Faction] = [faction] if faction is not None else list(Faction)

    faction_stats: list[FactionStats] = []
    for fac in factions_to_emit:
        b = by_faction.get(fac.value)
        if not b or b["games"] == 0:
            faction_stats.append(
                FactionStats(
                    faction=fac,
                    games_played=0,
                    wins=0,
                    win_rate=0.0,
                    by_mat=[],
                )
            )
            continue

        n = b["games"]
        wins = b["wins"]
        mat_buckets = by_faction_mat.get(fac.value, {})
        # Prefer known mats in enum order, then unknown, then any odd keys
        ordered_mat_keys: list[str | None] = []
        for m in PlayerMat:
            if m.value in mat_buckets:
                ordered_mat_keys.append(m.value)
        if None in mat_buckets:
            ordered_mat_keys.append(None)
        for key in mat_buckets:
            if key not in ordered_mat_keys:
                ordered_mat_keys.append(key)

        faction_stats.append(
            FactionStats(
                faction=fac,
                games_played=n,
                wins=wins,
                win_rate=(wins / n) if n else 0.0,
                by_mat=[_mat_stats_from_bucket(k, mat_buckets[k]) for k in ordered_mat_keys],
                **_averages_from_bucket(b),
            )
        )

    n_players = len(player_rows)
    return CommunityStats(
        total_games=total_games,
        total_player_results=n_players,
        avg_score_overall=(total_score_sum / n_players) if n_players else None,
        filters={
            "min_player_count": min_player_count,
            "max_player_count": max_player_count,
            "faction": faction.value if faction else None,
            "player_mat": player_mat.value if player_mat else None,
        },
        by_faction=faction_stats,
    )


@router.get("/{game_id}", response_model=GameRead)
def get_game(game_id: int, db: Session = Depends(get_db)) -> Game:
    game = db.scalar(
        select(Game).options(selectinload(Game.players)).where(Game.id == game_id)
    )
    if game is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
    return game


@router.post("", response_model=GameRead, status_code=status.HTTP_201_CREATED)
def create_game(payload: GameCreate, db: Session = Depends(get_db)) -> Game:
    scores = [compute_player_score(p) for p in payload.players]
    winners = assign_winners(scores)

    game = Game(
        status=GameStatus.CONFIRMED.value if payload.confirm else GameStatus.DRAFT.value,
        notes=payload.notes,
        player_count=len(payload.players),
        played_at=payload.played_at,
    )
    for player, total, is_winner in zip(payload.players, scores, winners, strict=True):
        game.players.append(
            PlayerResult(
                seat=player.seat,
                display_name=player.display_name,
                faction=player.faction.value,
                player_mat=player.player_mat.value if player.player_mat else None,
                coins=player.coins,
                stars=player.stars,
                popularity=player.popularity,
                territories=player.territories,
                resources=player.resources,
                structure_bonus=player.structure_bonus,
                total_score=total,
                is_winner=is_winner,
            )
        )

    db.add(game)
    db.commit()
    db.refresh(game)
    game = db.scalar(
        select(Game).options(selectinload(Game.players)).where(Game.id == game.id)
    )
    assert game is not None
    return game


@router.delete("/{game_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_game(game_id: int, db: Session = Depends(get_db)) -> None:
    game = db.get(Game, game_id)
    if game is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")
    db.delete(game)
    db.commit()
