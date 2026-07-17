from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.models.enums import Faction, GameStatus
from app.models.game import Game, PlayerResult
from app.schemas.game import (
    CommunityStats,
    FactionStats,
    GameCreate,
    GameListItem,
    GameRead,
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
def community_stats(db: Session = Depends(get_db)) -> CommunityStats:
    """Aggregate stats from confirmed games only."""
    confirmed = GameStatus.CONFIRMED.value
    total_games = (
        db.scalar(select(func.count()).select_from(Game).where(Game.status == confirmed))
        or 0
    )

    player_rows = db.scalars(
        select(PlayerResult)
        .join(Game, Game.id == PlayerResult.game_id)
        .where(Game.status == confirmed)
    ).all()

    by_faction: dict[str, dict[str, int]] = {}
    total_score_sum = 0
    for p in player_rows:
        bucket = by_faction.setdefault(
            p.faction,
            {"games": 0, "wins": 0, "score_sum": 0},
        )
        bucket["games"] += 1
        bucket["wins"] += 1 if p.is_winner else 0
        bucket["score_sum"] += p.total_score
        total_score_sum += p.total_score

    faction_stats: list[FactionStats] = []
    for faction in Faction:
        b = by_faction.get(faction.value)
        if not b:
            faction_stats.append(
                FactionStats(
                    faction=faction,
                    games_played=0,
                    wins=0,
                    win_rate=0.0,
                    avg_score=None,
                )
            )
            continue
        games_played = b["games"]
        wins = b["wins"]
        faction_stats.append(
            FactionStats(
                faction=faction,
                games_played=games_played,
                wins=wins,
                win_rate=(wins / games_played) if games_played else 0.0,
                avg_score=(b["score_sum"] / games_played) if games_played else None,
            )
        )

    n = len(player_rows)
    return CommunityStats(
        total_games=total_games,
        total_player_results=n,
        avg_score_overall=(total_score_sum / n) if n else None,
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
