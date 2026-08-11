import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { createGame } from '../api/client'
import {
  FACTIONS,
  FACTION_LABELS,
  PLAYER_MATS,
  type Faction,
  type PlayerMat,
  type PlayerResultCreate,
} from '../types'

function emptyPlayer(seat: number): PlayerResultCreate {
  return {
    seat,
    display_name: '',
    faction: FACTIONS[seat - 1] ?? 'nordic',
    player_mat: 'industrial',
    coins: 0,
    stars: 0,
    popularity: 0,
    territories: 0,
    resources: 0,
    structure_bonus: 0,
  }
}

export function SubmitGamePage() {
  const navigate = useNavigate()
  const [notes, setNotes] = useState('')
  const [players, setPlayers] = useState<PlayerResultCreate[]>([
    emptyPlayer(1),
    emptyPlayer(2),
  ])
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const usedFactions = useMemo(() => new Set(players.map((p) => p.faction)), [players])

  function updatePlayer(index: number, patch: Partial<PlayerResultCreate>) {
    setPlayers((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)))
  }

  function addPlayer() {
    if (players.length >= 7) return
    setPlayers((prev) => [...prev, emptyPlayer(prev.length + 1)])
  }

  function removePlayer(index: number) {
    if (players.length <= 1) return
    setPlayers((prev) =>
      prev.filter((_, i) => i !== index).map((p, i) => ({ ...p, seat: i + 1 })),
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const game = await createGame({
        notes: notes.trim() || null,
        confirm: true,
        players: players.map((p) => ({
          ...p,
          display_name: p.display_name?.trim() || null,
          player_mat: p.player_mat || null,
        })),
      })
      navigate(`/games/${game.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submit failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <h1>Submit a game</h1>
          <p className="muted">
            Manual entry for now. Photo upload + CV review comes later. Total = stars, territories,
            and resource pairs each multiplied by their popularity-band value (0–6 / 7–12 / 13–18),
            plus coins.
          </p>
        </div>
      </header>

      <form className="stack" onSubmit={onSubmit}>
        <label className="field">
          <span>Notes (optional)</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Friday night game, base + Invaders…"
          />
        </label>

        {players.map((player, index) => (
          <fieldset key={player.seat} className="player-card">
            <legend>
              Seat {player.seat}
              {players.length > 1 && (
                <button
                  type="button"
                  className="linkish"
                  onClick={() => removePlayer(index)}
                >
                  Remove
                </button>
              )}
            </legend>

            <div className="form-grid">
              <label className="field">
                <span>Name</span>
                <input
                  type="text"
                  value={player.display_name ?? ''}
                  onChange={(e) => updatePlayer(index, { display_name: e.target.value })}
                  placeholder="Player name"
                />
              </label>

              <label className="field">
                <span>Faction</span>
                <select
                  value={player.faction}
                  onChange={(e) =>
                    updatePlayer(index, { faction: e.target.value as Faction })
                  }
                >
                  {FACTIONS.map((f) => (
                    <option
                      key={f}
                      value={f}
                      disabled={usedFactions.has(f) && player.faction !== f}
                    >
                      {FACTION_LABELS[f]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Player mat</span>
                <select
                  value={player.player_mat ?? ''}
                  onChange={(e) =>
                    updatePlayer(index, {
                      player_mat: (e.target.value || null) as PlayerMat | null,
                    })
                  }
                >
                  <option value="">—</option>
                  {PLAYER_MATS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Coins</span>
                <input
                  type="number"
                  min={0}
                  value={player.coins}
                  onChange={(e) =>
                    updatePlayer(index, { coins: Number(e.target.value) || 0 })
                  }
                />
              </label>

              <label className="field">
                <span>Stars (0–6)</span>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={player.stars}
                  onChange={(e) =>
                    updatePlayer(index, { stars: Number(e.target.value) || 0 })
                  }
                />
              </label>

              <label className="field">
                <span>Popularity</span>
                <input
                  type="number"
                  min={0}
                  max={18}
                  value={player.popularity}
                  onChange={(e) =>
                    updatePlayer(index, { popularity: Number(e.target.value) || 0 })
                  }
                />
              </label>

              <label className="field">
                <span>Territories</span>
                <input
                  type="number"
                  min={0}
                  value={player.territories}
                  onChange={(e) =>
                    updatePlayer(index, { territories: Number(e.target.value) || 0 })
                  }
                />
              </label>

              <label className="field">
                <span>Resources</span>
                <input
                  type="number"
                  min={0}
                  value={player.resources}
                  onChange={(e) =>
                    updatePlayer(index, { resources: Number(e.target.value) || 0 })
                  }
                />
              </label>

              <label className="field">
                <span>Structure bonus</span>
                <input
                  type="number"
                  min={0}
                  value={player.structure_bonus}
                  onChange={(e) =>
                    updatePlayer(index, {
                      structure_bonus: Number(e.target.value) || 0,
                    })
                  }
                />
              </label>
            </div>
          </fieldset>
        ))}

        <div className="row">
          <button type="button" className="button" onClick={addPlayer} disabled={players.length >= 7}>
            Add player
          </button>
          <button type="submit" className="button primary" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit game'}
          </button>
        </div>

        {error && <p className="error-box">{error}</p>}
      </form>
    </div>
  )
}
