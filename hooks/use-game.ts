"use client"

import { createClient } from "@/lib/supabase/client"
import type { GameSession, MakeMoveRequest } from "@/lib/types/api"
import type { GameState } from "@/lib/truco-game"
import { useEffect, useState } from "react"

export interface UseGameReturn {
  game: GameSession | null
  gameState: GameState | null
  loading: boolean
  error: string | null
  makeMove: (move: MakeMoveRequest) => Promise<void>
  refreshGame: () => Promise<void>
}

export function useGame(gameId: string): UseGameReturn {
  const [game, setGame] = useState<GameSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchGame = async () => {
    try {
      setError(null)
      const response = await fetch(`/api/games/${gameId}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch game")
      }

      setGame(data.game)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  const makeMove = async (move: MakeMoveRequest) => {
    try {
      setError(null)
      const response = await fetch(`/api/games/${gameId}/moves`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(move),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to make move")
      }

      // Game state will be updated via realtime subscription
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
    }
  }

  const refreshGame = async () => {
    setLoading(true)
    await fetchGame()
  }

  useEffect(() => {
    fetchGame()

    // Set up realtime subscription for game updates
    const channel = supabase
      .channel(`game-${gameId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_sessions",
          filter: `id=eq.${gameId}`,
        },
        (payload) => {
          console.log("[v0] Game state updated via realtime:", payload)
          setGame(payload.new as GameSession)
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [gameId])

  return {
    game,
    gameState: game?.game_state || null,
    loading,
    error,
    makeMove,
    refreshGame,
  }
}
