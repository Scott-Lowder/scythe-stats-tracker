"""SQLAlchemy models for games and player results.

SCORE MODEL (provisional — please correct):
- Final score ≈ coins + stars*★value? + popularity track + territories + resources/2?
- Scythe actually scores: popularity modifies territory & resource scoring;
  stars are objectives; coins are cash.
- We store *components* and compute total on the server so formulas can change.

Open questions for you:
1. Exact formula for popularity × territories / resources?
2. Do stars award fixed points or only end-game objectives (no point value)?
3. Structures / workers / mechs affect territory — do we store counts or just territory total?
4. Base game only for v1, or Invaders factions too?
"""

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Game(Base):
    __tablename__ = "games"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    status: Mapped[str] = mapped_column(String(32), default="draft", index=True)
    # Optional free-text notes from the uploader
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Path relative to upload_dir, if a board photo was provided
    board_image_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    player_count: Mapped[int] = mapped_column(Integer)
    played_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    players: Mapped[list["PlayerResult"]] = relationship(
        back_populates="game",
        cascade="all, delete-orphan",
        order_by="PlayerResult.seat",
    )


class PlayerResult(Base):
    __tablename__ = "player_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    game_id: Mapped[int] = mapped_column(ForeignKey("games.id", ondelete="CASCADE"), index=True)
    seat: Mapped[int] = mapped_column(Integer)  # 1..N table order
    display_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    faction: Mapped[str] = mapped_column(String(32), index=True)
    player_mat: Mapped[str | None] = mapped_column(String(32), nullable=True)

    # Score components (confirmed values after user review)
    coins: Mapped[int] = mapped_column(Integer, default=0)
    stars: Mapped[int] = mapped_column(Integer, default=0)  # 0–6 typically
    popularity: Mapped[int] = mapped_column(Integer, default=0)  # track position 0–18?
    territories: Mapped[int] = mapped_column(Integer, default=0)
    resources: Mapped[int] = mapped_column(Integer, default=0)
    # Structure bonus / other — TBD with correct rules
    structure_bonus: Mapped[int] = mapped_column(Integer, default=0)
    # Server-computed total; stored so dashboard queries stay simple
    total_score: Mapped[int] = mapped_column(Integer, default=0)
    is_winner: Mapped[bool] = mapped_column(default=False)

    # Optional raw CV estimates before correction (JSON-ish later; ints for scaffold)
    estimated_stars: Mapped[int | None] = mapped_column(Integer, nullable=True)
    estimated_popularity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    estimated_territories: Mapped[int | None] = mapped_column(Integer, nullable=True)
    estimated_resources: Mapped[int | None] = mapped_column(Integer, nullable=True)

    game: Mapped["Game"] = relationship(back_populates="players")
