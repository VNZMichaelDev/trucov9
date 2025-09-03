"use client"

import { createClient } from "@/lib/supabase/client"
import type { GameMove } from "@/lib/types/api"
import { useEffect, useState } from "react"

export interface UseGameMovesReturn {
  moves: GameMove[]
  loading: boolean
  error: string | null
}

export function useGameMoves(gameId: string): UseGameMovesReturn {
  const [moves, setMoves] = useState<GameMove[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchMoves = async () => {
    try {
      setError(null)
      const { data, error: fetchError } = await supabase
        .from("game_moves")
        .select("*")
        .eq("game_id", gameId)
        .order("created_at", { ascending: true })

      if (fetchError) {
        throw fetchError
      }

      setMoves(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMoves()

    // Set up realtime subscription for new moves
    const channel = supabase
      .channel(`game-moves-${gameId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "game_moves",
          filter: `game_id=eq.${gameId}`,
        },
        (payload) => {
          console.log("[v0] New move received:", payload)
          setMoves((prevMoves) => [...prevMoves, payload.new as GameMove])
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [gameId])

  return {
    moves,
    loading,
    error,
  }
}
