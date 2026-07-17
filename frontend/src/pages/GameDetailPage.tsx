import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchGame } from '../api/client'
import type { Game } from '../types'
import { FACTION_LABELS, type Faction } from '../types'

export function GameDetailPage() {
  const { gameId } = useParams()
  const [game, setGame] = useState<Game | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const id = Number(gameId)
    if (!Number.isFinite(id)) {
      setError('Invalid game id')
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const g = await fetchGame(id)
        if (!cancelled) setGame(g)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load game')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [gameId])

  if (loading) return <p className="muted">Loading game…</p>
  if (error) return <p className="error-box">{error}</p>
  if (!game) return <p className="muted">Game not found.</p>

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <p className="muted">
            <Link to="/">← Dashboard</Link>
          </p>
          <h1>Game #{game.id}</h1>
          <p className="muted">
            <span className={`badge ${game.status}`}>{game.status}</span>
            {' · '}
            {game.player_count} players
            {game.notes ? ` · ${game.notes}` : ''}
          </p>
        </div>
      </header>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Seat</th>
              <th>Name</th>
              <th>Faction</th>
              <th>Mat</th>
              <th>Coins</th>
              <th>Stars</th>
              <th>Pop.</th>
              <th>Terr.</th>
              <th>Res.</th>
              <th>Struct.</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {[...game.players]
              .sort((a, b) => b.total_score - a.total_score)
              .map((p) => (
                <tr key={p.id} className={p.is_winner ? 'winner-row' : undefined}>
                  <td>{p.seat}</td>
                  <td>{p.display_name ?? '—'}</td>
                  <td>
                    {FACTION_LABELS[p.faction as Faction] ?? p.faction}
                    {p.is_winner ? ' ★' : ''}
                  </td>
                  <td>{p.player_mat ?? '—'}</td>
                  <td>{p.coins}</td>
                  <td>{p.stars}</td>
                  <td>{p.popularity}</td>
                  <td>{p.territories}</td>
                  <td>{p.resources}</td>
                  <td>{p.structure_bonus}</td>
                  <td>
                    <strong>{p.total_score}</strong>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <p className="muted">
        Totals use a temporary formula (coins + territories + resources÷2 + structure bonus).
        Stars and popularity are stored but not yet applied correctly.
      </p>
    </div>
  )
}
