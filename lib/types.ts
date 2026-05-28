export interface Profile {
  id: number
  name: string
  email: string | null
  avatar: string
  color: string
  is_admin: boolean
  is_simulated: boolean
  created_at: string
}

export interface Team {
  id: number
  name: string
  code: string
  flag: string
  group_letter: string
  fun_fact: string | null
  created_at: string
}

export interface Match {
  id: number
  home_team_id: number
  away_team_id: number
  phase: 'groups' | 'round_of_16' | 'quarter' | 'semi' | 'final' | 'third_place'
  group_name: string | null
  match_date: string
  status: 'scheduled' | 'live' | 'finished' | 'cancelled'
  home_score: number | null
  away_score: number | null
  multiplier: number
  fun_fact_duel: string | null
  fun_fact_home: string | null
  fun_fact_away: string | null
  locked: boolean
  created_at: string
  // Joined
  home_team?: Team
  away_team?: Team
}

export interface Prediction {
  id: number
  user_id: number
  match_id: number
  home_score: number
  away_score: number
  points: number
  exact: number
  close: number
  winner: number
  created_at: string
}

export interface AwardCategory {
  id: number
  name: string
  description: string | null
  points: number
  icon: string
  display_order: number
  created_at: string
}

export interface AwardOption {
  id: number
  category_id: number
  name: string
  country: string | null
  flag: string | null
  created_at: string
}

export interface AwardPrediction {
  id: number
  user_id: number
  category_id: number
  option_id: number
  points: number
  created_at: string
  // Joined
  option?: AwardOption
  category?: AwardCategory
}

export interface AwardResult {
  id: number
  category_id: number
  option_id: number
  set_by: number
  created_at: string
}

export interface RankedUser extends Profile {
  total_points: number
  match_points: number
  award_points: number
  exact_count: number
  close_count: number
  winner_count: number
}
