import type { CommunityStats, Game, GameCreate, GameListItem } from '../types'

const API_BASE = '/api/v1'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = (await res.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') {
        detail = body.detail
      } else if (body.detail) {
        detail = JSON.stringify(body.detail)
      }
    } catch {
      // ignore parse errors
    }
    throw new Error(detail || `Request failed (${res.status})`)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return res.json() as Promise<T>
}

export interface CommunityStatsQuery {
  min_player_count?: number | null
  max_player_count?: number | null
  faction?: string | null
  player_mat?: string | null
}

export function fetchCommunityStats(query: CommunityStatsQuery = {}): Promise<CommunityStats> {
  const params = new URLSearchParams()
  if (query.min_player_count != null) {
    params.set('min_player_count', String(query.min_player_count))
  }
  if (query.max_player_count != null) {
    params.set('max_player_count', String(query.max_player_count))
  }
  if (query.faction) {
    params.set('faction', query.faction)
  }
  if (query.player_mat) {
    params.set('player_mat', query.player_mat)
  }
  const qs = params.toString()
  return request<CommunityStats>(`/games/stats/community${qs ? `?${qs}` : ''}`)
}

export function fetchGames(): Promise<GameListItem[]> {
  return request<GameListItem[]>('/games')
}

export function fetchGame(id: number): Promise<Game> {
  return request<Game>(`/games/${id}`)
}

export function createGame(payload: GameCreate): Promise<Game> {
  return request<Game>('/games', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function deleteGame(id: number): Promise<void> {
  return request<void>(`/games/${id}`, { method: 'DELETE' })
}
