export type Faction =
  | 'nordic'
  | 'rusviet'
  | 'crimea'
  | 'saxony'
  | 'polania'
  | 'albion'
  | 'togawa'

export type PlayerMat =
  | 'industrial'
  | 'engineering'
  | 'patriotic'
  | 'mechanical'
  | 'agricultural'
  | 'militant'
  | 'innovative'

export type GameStatus = 'draft' | 'confirmed'

export interface PlayerResult {
  id: number
  seat: number
  display_name: string | null
  faction: Faction
  player_mat: PlayerMat | null
  coins: number
  stars: number
  popularity: number
  territories: number
  resources: number
  structure_bonus: number
  total_score: number
  is_winner: boolean
}

export interface Game {
  id: number
  status: GameStatus
  notes: string | null
  board_image_path: string | null
  player_count: number
  played_at: string | null
  created_at: string
  updated_at: string
  players: PlayerResult[]
}

export interface GameListItem {
  id: number
  status: GameStatus
  player_count: number
  played_at: string | null
  created_at: string
  winner_faction: string | null
  winner_score: number | null
}

export interface FactionStats {
  faction: Faction
  games_played: number
  wins: number
  win_rate: number
  avg_score: number | null
}

export interface CommunityStats {
  total_games: number
  total_player_results: number
  avg_score_overall: number | null
  by_faction: FactionStats[]
}

export interface PlayerResultCreate {
  seat: number
  display_name?: string | null
  faction: Faction
  player_mat?: PlayerMat | null
  coins: number
  stars: number
  popularity: number
  territories: number
  resources: number
  structure_bonus: number
}

export interface GameCreate {
  notes?: string | null
  played_at?: string | null
  players: PlayerResultCreate[]
  confirm?: boolean
}

export const FACTIONS: Faction[] = [
  'nordic',
  'rusviet',
  'crimea',
  'saxony',
  'polania',
  'albion',
  'togawa',
]

export const PLAYER_MATS: PlayerMat[] = [
  'industrial',
  'engineering',
  'patriotic',
  'mechanical',
  'agricultural',
  'militant',
  'innovative',
]

export const FACTION_LABELS: Record<Faction, string> = {
  nordic: 'Nordic',
  rusviet: 'Rusviet',
  crimea: 'Crimea',
  saxony: 'Saxony',
  polania: 'Polania',
  albion: 'Albion',
  togawa: 'Togawa',
}
