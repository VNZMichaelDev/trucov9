import { createClient } from "@/lib/supabase/client"
import type { GameState } from "@/lib/truco-game"

export interface GameSnapshot {
  id: string
  game_id: string
  game_state: GameState
  round: number
  hand: number
  created_at: string
}

export class GamePersistence {
  // Save a game state snapshot
  async saveGameSnapshot(gameId: string, gameState: GameState): Promise<void> {
    try {
      const supabase = await createClient()
      const { error } = await supabase.from("game_snapshots").insert({
        game_id: gameId,
        game_state: gameState,
        round: gameState.round,
        hand: gameState.hand,
      })

      if (error) {
        console.error("[v0] Failed to save game snapshot:", error)
      }
    } catch (error) {
      console.error("[v0] Error saving game snapshot:", error)
    }
  }

  // Get game history for a specific game
  async getGameHistory(gameId: string): Promise<GameSnapshot[]> {
    try {
      const supabase = await createClient()
      const { data, error } = await supabase
        .from("game_snapshots")
        .select("*")
        .eq("game_id", gameId)
        .order("created_at", { ascending: true })

      if (error) {
        console.error("[v0] Failed to get game history:", error)
        return []
      }

      return data || []
    } catch (error) {
      console.error("[v0] Error getting game history:", error)
      return []
    }
  }

  // Clean up old snapshots (keep only last 10 per game)
  async cleanupOldSnapshots(gameId: string): Promise<void> {
    try {
      const supabase = await createClient()
      const { data: snapshots } = await supabase
        .from("game_snapshots")
        .select("id")
        .eq("game_id", gameId)
        .order("created_at", { ascending: false })
        .limit(20) // Get more than we need

      if (snapshots && snapshots.length > 10) {
        const toDelete = snapshots.slice(10).map((s) => s.id)
        await supabase.from("game_snapshots").delete().in("id", toDelete)
      }
    } catch (error) {
      console.error("[v0] Error cleaning up snapshots:", error)
    }
  }
}
