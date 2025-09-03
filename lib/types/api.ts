import type { GameState } from "@/lib/truco-game"

export interface GameSession {
  id: string
  player1_id: string
  player2_id: string | null
  game_state: GameState
  status: "waiting" | "active" | "finished"
  winner_id: string | null
  created_at: string
  updated_at: string
  profiles?: {
    display_name: string
  }
  profiles_player2?: {
    display_name: string
  }
}

export interface GameMove {
  id: string
  game_id: string
  player_id: string
  move_type: string
  move_data: Record<string, any>
  created_at: string
}

export interface CreateGameRequest {
  targetScore?: 15 | 30
}

export interface MakeMoveRequest {
  type: "play_card" | "cantar_envido" | "responder_envido" | "cantar_truco" | "responder_truco"
  data: {
    cardId?: string
    envidoType?: string
    trucoLevel?: string
    accept?: boolean
  }
}
