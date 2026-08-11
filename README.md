# Scythe Stats Tracker

A full-stack web app for logging finished **Scythe** games and browsing community stats (faction win rates, average scores, etc.).

Users will eventually upload an overhead photo of the finished board; the system will estimate score components and let the user correct them before confirming. **v0 scaffold ships manual entry only** so the product works end-to-end before computer vision.

## Status

Scaffold ready:

- React + TypeScript frontend (Vite)
- FastAPI backend + SQLite
- Manual game submit → store → community dashboard
- End-game scoring: stars/territories/resource pairs × popularity-band values + coins

## Stack

| Layer | Choice |
|-------|--------|
| Frontend | React, TypeScript, Vite, React Router |
| Backend | FastAPI, SQLAlchemy, Pydantic |
| Database | SQLite (local); PostgreSQL later if needed |
| CV (later) | OpenCV, optionally PyTorch |

## Project layout

```
backend/          FastAPI app
  app/
    api/          HTTP routes
    core/         config, database
    models/       SQLAlchemy + enums
    schemas/      Pydantic request/response
    services/     scoring logic
  data/           SQLite DB + uploads (gitignored contents)
frontend/         React app
```

## Prerequisites

- Node.js 20+ and npm
- Python 3.11+ (project uses `uv`; 3.13 works)
- [uv](https://docs.astral.sh/uv/) for the backend

## Run locally

### Backend

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

- API: http://127.0.0.1:8000  
- Interactive docs: http://127.0.0.1:8000/docs  
- Health: http://127.0.0.1:8000/health  

### Frontend

```bash
cd frontend
npm install
npm run dev
```

- App: http://127.0.0.1:5173  
- Vite proxies `/api` and `/health` to the backend.

## Manual smoke test

1. Start backend + frontend.
2. Open **Submit game**, enter 2+ players, submit.
3. Dashboard should show game count, faction rows, and recent games.
4. Open a game detail page and confirm stored components + totals.

## Scoring

Implemented in `backend/app/services/scoring.py`:

```text
total = (stars × star_value)
      + (territories × territory_value)
      + ((resources // 2) × resource_pair_value)
      + coins
```

Values come from the popularity track band:

| Popularity | Per star | Per territory | Per 2 resources |
|------------|----------|---------------|-----------------|
| 0–6        | 3        | 2             | 1               |
| 7–12       | 4        | 3             | 2               |
| 13–18      | 5        | 4             | 3               |

- **Structure bonus** is stored for later but **not** included in the total.
- Existing games keep the total stored at submit time; re-submit to recompute under a new formula.

## Planned features

1. Correct end-game score calculation  
2. Photo upload + review/edit UI  
3. Board detection / warp (OpenCV)  
4. Detectors for stars, popularity, etc.  
5. Richer dashboard filters and charts  
6. Deployed demo for the resume  

## API sketch

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness |
| GET | `/api/v1/games` | List games |
| POST | `/api/v1/games` | Create game (manual) |
| GET | `/api/v1/games/{id}` | Game detail |
| DELETE | `/api/v1/games/{id}` | Delete game |
| GET | `/api/v1/games/stats/community` | Community aggregates |
