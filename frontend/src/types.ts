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

export interface ComponentAverages {
  avg_score: number | null
  avg_coins: number | null
  avg_stars: number | null
  avg_popularity: number | null
  avg_territories: number | null
  avg_resources: number | null
  avg_structure_bonus: number | null
}

export interface MatStats extends ComponentAverages {
  player_mat: PlayerMat | null
  games_played: number
  wins: number
  win_rate: number
}

export interface FactionStats extends ComponentAverages {
  faction: Faction
  games_played: number
  wins: number
  win_rate: number
  by_mat: MatStats[]
}

export interface CommunityStatsFilters {
  min_player_count: number | null
  max_player_count: number | null
  faction: string | null
  player_mat: string | null
}

export interface CommunityStats {
  total_games: number
  total_player_results: number
  avg_score_overall: number | null
  filters?: CommunityStatsFilters | null
  by_faction: FactionStats[]
}

export type FactionSortKey =
  | 'win_rate'
  | 'avg_score'
  | 'games_played'
  | 'avg_territories'
  | 'avg_popularity'
  | 'name'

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

export const PLAYER_MAT_LABELS: Record<PlayerMat, string> = {
  industrial: 'Industrial',
  engineering: 'Engineering',
  patriotic: 'Patriotic',
  mechanical: 'Mechanical',
  agricultural: 'Agricultural',
  militant: 'Militant',
  innovative: 'Innovative',
}
