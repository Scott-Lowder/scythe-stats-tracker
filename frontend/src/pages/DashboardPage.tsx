import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchCommunityStats, fetchGames } from '../api/client'
import type { CommunityStats, GameListItem } from '../types'
import { FACTION_LABELS, type Faction } from '../types'

function formatPct(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`
}

function formatScore(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—'
  return n.toFixed(1)
}

export function DashboardPage() {
  const [stats, setStats] = useState<CommunityStats | null>(null)
  const [games, setGames] = useState<GameListItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [s, g] = await Promise.all([fetchCommunityStats(), fetchGames()])
        if (!cancelled) {
          setStats(s)
          setGames(g)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load dashboard')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return <p className="muted">Loading community stats…</p>
  }

  if (error) {
    return (
      <div className="error-box">
        <p>Could not reach the API.</p>
        <p className="muted">{error}</p>
        <p className="muted">
          Start the backend: <code>cd backend && uv run uvicorn app.main:app --reload</code>
        </p>
      </div>
    )
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <h1>Community dashboard</h1>
          <p className="muted">
            Aggregates from confirmed games. Scoring formula is still a placeholder — fix next.
          </p>
        </div>
        <Link className="button primary" to="/submit">
          Submit a game
        </Link>
      </header>

      <section className="stat-grid">
        <article className="stat-card">
          <h2>Games</h2>
          <p className="stat-value">{stats?.total_games ?? 0}</p>
        </article>
        <article className="stat-card">
          <h2>Player results</h2>
          <p className="stat-value">{stats?.total_player_results ?? 0}</p>
        </article>
        <article className="stat-card">
          <h2>Avg score</h2>
          <p className="stat-value">{formatScore(stats?.avg_score_overall)}</p>
        </article>
      </section>

      <section>
        <h2>Faction win rates</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Faction</th>
                <th>Games</th>
                <th>Wins</th>
                <th>Win rate</th>
                <th>Avg score</th>
              </tr>
            </thead>
            <tbody>
              {(stats?.by_faction ?? []).map((row) => (
                <tr key={row.faction}>
                  <td>{FACTION_LABELS[row.faction as Faction] ?? row.faction}</td>
                  <td>{row.games_played}</td>
                  <td>{row.wins}</td>
                  <td>{row.games_played ? formatPct(row.win_rate) : '—'}</td>
                  <td>{formatScore(row.avg_score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Recent games</h2>
        {games.length === 0 ? (
          <p className="muted">
            No games yet. <Link to="/submit">Submit the first one</Link>.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Players</th>
                  <th>Winner</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {games.map((g) => (
                  <tr key={g.id}>
                    <td>#{g.id}</td>
                    <td>{g.player_count}</td>
                    <td>
                      {g.winner_faction
                        ? (FACTION_LABELS[g.winner_faction as Faction] ?? g.winner_faction)
                        : '—'}
                    </td>
                    <td>{g.winner_score ?? '—'}</td>
                    <td>
                      <span className={`badge ${g.status}`}>{g.status}</span>
                    </td>
                    <td>
                      <Link to={`/games/${g.id}`}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
