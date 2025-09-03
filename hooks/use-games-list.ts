"use client"

import { createClient } from "@/lib/supabase/client"
import type { GameSession } from "@/lib/types/api"
import { useEffect, useState } from "react"

export interface UseGamesListReturn {
  games: GameSession[]
  loading: boolean
  error: string | null
  createGame: (targetScore?: 15 | 30) => Promise<string | null>
  joinGame: (gameId: string) => Promise<boolean>
  refreshGames: () => Promise<void>
}

export function useGamesList(): UseGamesListReturn {
  const [games, setGames] = useState<GameSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchGames = async () => {
    try {
      setError(null)
      const response = await fetch("/api/games")
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch games")
      }

      setGames(data.games || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  const createGame = async (targetScore: 15 | 30 = 15): Promise<string | null> => {
    try {
      setError(null)
      const response = await fetch("/api/games", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ targetScore }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create game")
      }

      // Refresh games list to include new game
      await fetchGames()
      return data.game.id
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
      return null
    }
  }

  const joinGame = async (gameId: string): Promise<boolean> => {
    try {
      setError(null)
      const response = await fetch(`/api/games/${gameId}/join`, {
        method: "POST",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to join game")
      }

      // Refresh games list to update game status
      await fetchGames()
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
      return false
    }
  }

  const refreshGames = async () => {
    setLoading(true)
    await fetchGames()
  }

  useEffect(() => {
    fetchGames()

    // Set up realtime subscription for new games and game status changes
    const channel = supabase
      .channel("games-list")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "game_sessions",
        },
        (payload) => {
          console.log("[v0] New game created:", payload)
          fetchGames() // Refresh the entire list to get proper joins
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_sessions",
        },
        (payload) => {
          console.log("[v0] Game updated:", payload)
          // Update specific game in the list
          setGames((prevGames) =>
            prevGames.map((game) => (game.id === payload.new.id ? (payload.new as GameSession) : game)),
          )
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return {
    games,
    loading,
    error,
    createGame,
    joinGame,
    refreshGames,
  }
}
