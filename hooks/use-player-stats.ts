"use client"

import { createClient } from "@/lib/supabase/client"
import { useEffect, useState } from "react"

export interface PlayerStats {
  id: string
  player_id: string
  games_played: number
  games_won: number
  total_score: number
  best_envido: number
  trucos_won: number
  win_rate: number
}

export interface UsePlayerStatsReturn {
  stats: PlayerStats | null
  loading: boolean
  error: string | null
  refreshStats: () => Promise<void>
}

export function usePlayerStats(): UsePlayerStatsReturn {
  const [stats, setStats] = useState<PlayerStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchStats = async () => {
    try {
      setError(null)
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error("User not authenticated")
      }

      const { data, error: fetchError } = await supabase
        .from("player_stats")
        .select("*")
        .eq("player_id", user.id)
        .single()

      if (fetchError && fetchError.code !== "PGRST116") {
        // PGRST116 is "not found" error, which is ok for new players
        throw fetchError
      }

      if (data) {
        const statsWithWinRate = {
          ...data,
          win_rate: data.games_played > 0 ? (data.games_won / data.games_played) * 100 : 0,
        }
        setStats(statsWithWinRate)
      } else {
        // Create initial stats for new player
        const { data: newStats, error: insertError } = await supabase
          .from("player_stats")
          .insert({
            player_id: user.id,
            games_played: 0,
            games_won: 0,
            total_score: 0,
            best_envido: 0,
            trucos_won: 0,
          })
          .select()
          .single()

        if (insertError) {
          throw insertError
        }

        setStats({
          ...newStats,
          win_rate: 0,
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  const refreshStats = async () => {
    setLoading(true)
    await fetchStats()
  }

  useEffect(() => {
    fetchStats()
  }, [])

  return {
    stats,
    loading,
    error,
    refreshStats,
  }
}
