import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchCommunityStats, fetchGames } from '../api/client'
import type { CommunityStats, FactionSortKey, FactionStats, GameListItem, PlayerMat } from '../types'
import {
  FACTION_LABELS,
  FACTIONS,
  PLAYER_MAT_LABELS,
  PLAYER_MATS,
  type Faction,
} from '../types'

function formatPct(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`
}

function formatScore(n: number | null | undefined, digits = 1): string {
  if (n == null || Number.isNaN(n)) return '—'
  return n.toFixed(digits)
}

function matLabel(mat: PlayerMat | null): string {
  if (!mat) return 'Unspecified mat'
  return PLAYER_MAT_LABELS[mat] ?? mat
}

type PlayerCountPreset = 'any' | '1-3' | '4' | '5' | '6-7'

function presetToRange(preset: PlayerCountPreset): {
  min: number | null
  max: number | null
} {
  switch (preset) {
    case '1-3':
      return { min: 1, max: 3 }
    case '4':
      return { min: 4, max: 4 }
    case '5':
      return { min: 5, max: 5 }
    case '6-7':
      return { min: 6, max: 7 }
    default:
      return { min: null, max: null }
  }
}

function sortFactions(rows: FactionStats[], sortBy: FactionSortKey): FactionStats[] {
  const copy = [...rows]
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return FACTION_LABELS[a.faction].localeCompare(FACTION_LABELS[b.faction])
      case 'games_played':
        return b.games_played - a.games_played
      case 'avg_score':
        return (b.avg_score ?? -1) - (a.avg_score ?? -1)
      case 'avg_territories':
        return (b.avg_territories ?? -1) - (a.avg_territories ?? -1)
      case 'avg_popularity':
        return (b.avg_popularity ?? -1) - (a.avg_popularity ?? -1)
      case 'win_rate':
      default:
        // Prefer win rate, then sample size as a soft tiebreak
        if (b.win_rate !== a.win_rate) return b.win_rate - a.win_rate
        return b.games_played - a.games_played
    }
  })
  return copy
}

export function DashboardPage() {
  const [stats, setStats] = useState<CommunityStats | null>(null)
  const [games, setGames] = useState<GameListItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Filters / view controls
  const [playerCountPreset, setPlayerCountPreset] = useState<PlayerCountPreset>('any')
  const [factionFilter, setFactionFilter] = useState<Faction | ''>('')
  const [matFilter, setMatFilter] = useState<PlayerMat | ''>('')
  const [minGames, setMinGames] = useState(0)
  const [sortBy, setSortBy] = useState<FactionSortKey>('win_rate')
  const [hideEmpty, setHideEmpty] = useState(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  useEffect(() => {
    let cancelled = false
    const { min, max } = presetToRange(playerCountPreset)

    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const [s, g] = await Promise.all([
          fetchCommunityStats({
            min_player_count: min,
            max_player_count: max,
            faction: factionFilter || null,
            player_mat: matFilter || null,
          }),
          fetchGames(),
        ])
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
  }, [playerCountPreset, factionFilter, matFilter])

  const visibleFactions = useMemo(() => {
    let rows = stats?.by_faction ?? []
    if (hideEmpty) {
      rows = rows.filter((r) => r.games_played > 0)
    }
    if (minGames > 0) {
      rows = rows.filter((r) => r.games_played >= minGames)
    }
    return sortFactions(rows, sortBy)
  }, [stats, hideEmpty, minGames, sortBy])

  function toggleExpand(faction: string) {
    setExpanded((prev) => ({ ...prev, [faction]: !prev[faction] }))
  }

  function expandAll() {
    const next: Record<string, boolean> = {}
    for (const row of visibleFactions) {
      if (row.by_mat.length > 0) next[row.faction] = true
    }
    setExpanded(next)
  }

  function collapseAll() {
    setExpanded({})
  }

  if (loading && !stats) {
    return <p className="muted">Loading community stats…</p>
  }

  if (error && !stats) {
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
            Faction &amp; mat stats from confirmed games. Click a faction row to see each player
            mat. Totals use popularity-band values for stars, territories, and resources + coins.
          </p>
        </div>
        <Link className="button primary" to="/submit">
          Submit a game
        </Link>
      </header>

      {error && (
        <div className="error-box">
          <p>Refresh failed: {error}</p>
        </div>
      )}

      <section className="stat-grid">
        <article className="stat-card">
          <h2>Games (filtered)</h2>
          <p className="stat-value">{loading ? '…' : (stats?.total_games ?? 0)}</p>
        </article>
        <article className="stat-card">
          <h2>Player results</h2>
          <p className="stat-value">{loading ? '…' : (stats?.total_player_results ?? 0)}</p>
        </article>
        <article className="stat-card">
          <h2>Avg score</h2>
          <p className="stat-value">
            {loading ? '…' : formatScore(stats?.avg_score_overall)}
          </p>
        </article>
      </section>

      <section className="stack tight">
        <div className="section-header">
          <h2>Faction stats</h2>
          <div className="row">
            <button type="button" className="button small" onClick={expandAll}>
              Expand mats
            </button>
            <button type="button" className="button small" onClick={collapseAll}>
              Collapse
            </button>
          </div>
        </div>

        <div className="filter-bar">
          <label className="field compact">
            Table size
            <select
              value={playerCountPreset}
              onChange={(e) => setPlayerCountPreset(e.target.value as PlayerCountPreset)}
            >
              <option value="any">Any player count</option>
              <option value="1-3">1–3 players</option>
              <option value="4">4 players</option>
              <option value="5">5 players</option>
              <option value="6-7">6–7 players</option>
            </select>
          </label>

          <label className="field compact">
            Faction
            <select
              value={factionFilter}
              onChange={(e) => setFactionFilter((e.target.value || '') as Faction | '')}
            >
              <option value="">All factions</option>
              {FACTIONS.map((f) => (
                <option key={f} value={f}>
                  {FACTION_LABELS[f]}
                </option>
              ))}
            </select>
          </label>

          <label className="field compact">
            Player mat
            <select
              value={matFilter}
              onChange={(e) => setMatFilter((e.target.value || '') as PlayerMat | '')}
            >
              <option value="">All mats</option>
              {PLAYER_MATS.map((m) => (
                <option key={m} value={m}>
                  {PLAYER_MAT_LABELS[m]}
                </option>
              ))}
            </select>
          </label>

          <label className="field compact">
            Sort by
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as FactionSortKey)}
            >
              <option value="win_rate">Win rate</option>
              <option value="avg_score">Avg score</option>
              <option value="games_played">Games played</option>
              <option value="avg_territories">Avg territories</option>
              <option value="avg_popularity">Avg popularity</option>
              <option value="name">Name</option>
            </select>
          </label>

          <label className="field compact">
            Min games
            <select
              value={minGames}
              onChange={(e) => setMinGames(Number(e.target.value))}
            >
              <option value={0}>No minimum</option>
              <option value={1}>1+</option>
              <option value={3}>3+</option>
              <option value={5}>5+</option>
              <option value={10}>10+</option>
            </select>
          </label>

          <label className="check-field">
            <input
              type="checkbox"
              checked={hideEmpty}
              onChange={(e) => setHideEmpty(e.target.checked)}
            />
            Hide unused factions
          </label>
        </div>

        {visibleFactions.length === 0 ? (
          <p className="muted">
            No faction rows match these filters.{' '}
            <Link to="/submit">Submit a game</Link> or loosen the filters.
          </p>
        ) : (
          <div className="table-wrap stats-table-wrap">
            <table className="stats-table">
              <thead>
                <tr>
                  <th className="col-expand" aria-label="Expand" />
                  <th>Faction / mat</th>
                  <th title="Games played">G</th>
                  <th title="Wins">W</th>
                  <th title="Win rate">WR</th>
                  <th title="Average total score">Avg score</th>
                  <th title="Average territories controlled">Avg terr</th>
                  <th title="Average resources">Avg res</th>
                  <th title="Average popularity">Avg pop</th>
                  <th title="Average stars">Avg ★</th>
                  <th title="Average coins">Avg coins</th>
                </tr>
              </thead>
              <tbody>
                {visibleFactions.map((row) => {
                  const isOpen = Boolean(expanded[row.faction])
                  const hasMats = row.by_mat.length > 0
                  return (
                    <FactionBlock
                      key={row.faction}
                      row={row}
                      isOpen={isOpen}
                      hasMats={hasMats}
                      onToggle={() => toggleExpand(row.faction)}
                    />
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted tiny">
          Tip: expand a faction to compare player mats (Industrial, Agricultural, …). Filters for
          table size and mat re-query the API; sort / min games are client-side.
        </p>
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

function StatCells({
  games,
  wins,
  winRate,
  avgScore,
  avgTerritories,
  avgResources,
  avgPopularity,
  avgStars,
  avgCoins,
}: {
  games: number
  wins: number
  winRate: number
  avgScore: number | null
  avgTerritories: number | null
  avgResources: number | null
  avgPopularity: number | null
  avgStars: number | null
  avgCoins: number | null
}) {
  return (
    <>
      <td>{games}</td>
      <td>{wins}</td>
      <td>{games ? formatPct(winRate) : '—'}</td>
      <td>{formatScore(avgScore)}</td>
      <td>{formatScore(avgTerritories)}</td>
      <td>{formatScore(avgResources)}</td>
      <td>{formatScore(avgPopularity)}</td>
      <td>{formatScore(avgStars)}</td>
      <td>{formatScore(avgCoins)}</td>
    </>
  )
}

function FactionBlock({
  row,
  isOpen,
  hasMats,
  onToggle,
}: {
  row: FactionStats
  isOpen: boolean
  hasMats: boolean
  onToggle: () => void
}) {
  const label = FACTION_LABELS[row.faction as Faction] ?? row.faction
  return (
    <>
      <tr
        className={`faction-row${isOpen ? ' is-open' : ''}${row.games_played ? '' : ' is-empty'}`}
        onClick={hasMats ? onToggle : undefined}
        style={hasMats ? { cursor: 'pointer' } : undefined}
      >
        <td className="col-expand">
          {hasMats ? (
            <span className="expand-caret" aria-hidden>
              {isOpen ? '▾' : '▸'}
            </span>
          ) : null}
        </td>
        <td>
          <strong>{label}</strong>
          {hasMats ? (
            <span className="muted tiny"> · {row.by_mat.length} mat{row.by_mat.length === 1 ? '' : 's'}</span>
          ) : null}
        </td>
        <StatCells
          games={row.games_played}
          wins={row.wins}
          winRate={row.win_rate}
          avgScore={row.avg_score}
          avgTerritories={row.avg_territories}
          avgResources={row.avg_resources}
          avgPopularity={row.avg_popularity}
          avgStars={row.avg_stars}
          avgCoins={row.avg_coins}
        />
      </tr>
      {isOpen &&
        row.by_mat.map((mat) => (
          <tr key={`${row.faction}-${mat.player_mat ?? 'none'}`} className="mat-row">
            <td className="col-expand" />
            <td className="mat-label">{matLabel(mat.player_mat)}</td>
            <StatCells
              games={mat.games_played}
              wins={mat.wins}
              winRate={mat.win_rate}
              avgScore={mat.avg_score}
              avgTerritories={mat.avg_territories}
              avgResources={mat.avg_resources}
              avgPopularity={mat.avg_popularity}
              avgStars={mat.avg_stars}
              avgCoins={mat.avg_coins}
            />
          </tr>
        ))}
    </>
  )
}
