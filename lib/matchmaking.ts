import { createClient } from "@/lib/supabase/client"
import type { GameState as TrucoGameState } from "@/lib/truco-game"

export type MatchmakingStatus = "searching" | "found" | "in-game" | "idle"

export type GameSession = {
  id: string
  player1_id: string
  player2_id: string | null
  status: "waiting" | "playing" | "finished"
  game_state: TrucoGameState | null
  with_flor: boolean // Agregando configuración de flor
  created_at: string
  updated_at: string
  winner_id: string | null
}

export type PlayerProfile = {
  id: string
  display_name: string
  created_at: string
}

export class MatchmakingService {
  private supabase = createClient()
  private currentGameId: string | null = null
  private playerId: string | null = null
  private onGameFound?: (gameSession: GameSession) => void
  private onGameUpdate?: (gameSession: GameSession) => void
  private subscription: any = null

  constructor(playerId: string) {
    this.playerId = playerId
  }

  async getProfile(): Promise<PlayerProfile | null> {
    const { data, error } = await this.supabase.from("profiles").select("*").eq("id", this.playerId).single()

    if (error) return null
    return data
  }

  async createProfile(displayName: string): Promise<PlayerProfile> {
    const { data, error } = await this.supabase
      .from("profiles")
      .insert({
        id: this.playerId,
        display_name: displayName,
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  async findMatch(gameMode: 15 | 30, withFlor = true): Promise<GameSession> {
    // First, try to join an existing waiting game with the same flor configuration
    const { data: existingGame, error: findError } = await this.supabase
      .from("game_sessions")
      .select("*")
      .eq("status", "waiting")
      .eq("with_flor", withFlor) // Filtrar por configuración de flor
      .is("player2_id", null)
      .neq("player1_id", this.playerId)
      .limit(1)
      .single()

    if (existingGame && !findError) {
      // Join existing game
      const { data: updatedGame, error: updateError } = await this.supabase
        .from("game_sessions")
        .update({
          player2_id: this.playerId,
          status: "playing",
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingGame.id)
        .select()
        .single()

      if (updateError) throw updateError
      this.currentGameId = updatedGame.id
      return updatedGame
    }

    // Create new game session and wait for opponent
    const { data: newGame, error: createError } = await this.supabase
      .from("game_sessions")
      .insert({
        player1_id: this.playerId,
        status: "waiting",
        with_flor: withFlor, // Guardando configuración de flor
        game_state: { gameMode, targetScore: gameMode, withFlor }, // Incluyendo withFlor en game_state
      })
      .select()
      .single()

    if (createError) throw createError
    this.currentGameId = newGame.id
    return newGame
  }

  async updateGameState(gameState: TrucoGameState): Promise<void> {
    if (!this.currentGameId) return

    const { error } = await this.supabase
      .from("game_sessions")
      .update({
        game_state: gameState,
        updated_at: new Date().toISOString(),
      })
      .eq("id", this.currentGameId)

    if (error) throw error
  }

  async makeMove(moveType: string, moveData: any): Promise<void> {
    if (!this.currentGameId) return

    const { error } = await this.supabase.from("game_moves").insert({
      game_id: this.currentGameId,
      player_id: this.playerId,
      move_type: moveType,
      move_data: moveData,
    })

    if (error) throw error
  }

  subscribeToGame(onGameFound: (game: GameSession) => void, onGameUpdate: (game: GameSession) => void) {
    this.onGameFound = onGameFound
    this.onGameUpdate = onGameUpdate

    // Subscribe to game session changes
    this.subscription = this.supabase
      .channel("game-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "game_sessions",
          filter: `or(player1_id.eq.${this.playerId},player2_id.eq.${this.playerId})`,
        },
        (payload) => {
          const gameSession = payload.new as GameSession

          if (payload.eventType === "UPDATE") {
            if (
              gameSession.status === "playing" &&
              gameSession.player2_id &&
              gameSession.player1_id !== gameSession.player2_id
            ) {
              this.onGameFound?.(gameSession)
            } else {
              this.onGameUpdate?.(gameSession)
            }
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "game_moves",
          filter: `game_id.eq.${this.currentGameId}`,
        },
        (payload) => {
          // Handle opponent moves
          if (payload.new && payload.new.player_id !== this.playerId) {
            // Trigger game update to fetch latest state
            this.fetchCurrentGame().then((game) => {
              if (game) this.onGameUpdate?.(game)
            })
          }
        },
      )
      .subscribe()
  }

  async fetchCurrentGame(): Promise<GameSession | null> {
    if (!this.currentGameId) return null

    const { data, error } = await this.supabase.from("game_sessions").select("*").eq("id", this.currentGameId).single()

    if (error) return null
    return data
  }

  async leaveGame(): Promise<void> {
    if (!this.currentGameId) return

    const { error } = await this.supabase
      .from("game_sessions")
      .update({
        status: "finished",
        updated_at: new Date().toISOString(),
      })
      .eq("id", this.currentGameId)

    if (error) throw error
    this.currentGameId = null
  }

  unsubscribe() {
    if (this.subscription) {
      this.supabase.removeChannel(this.subscription)
      this.subscription = null
    }
  }

  getCurrentGameId(): string | null {
    return this.currentGameId
  }
}
