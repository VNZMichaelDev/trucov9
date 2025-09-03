"use client"

import { GamePersistence, type GameSnapshot } from "@/lib/game-persistence"
import type { GameState } from "@/lib/truco-game"
import { useEffect, useState } from "react"

export interface UseGamePersistenceReturn {
  saveSnapshot: (gameId: string, gameState: GameState) => Promise<void>
  gameHistory: GameSnapshot[]
  loadingHistory: boolean
  autoSaveEnabled: boolean
  toggleAutoSave: () => void
}

export function useGamePersistence(gameId?: string): UseGamePersistenceReturn {
  const [gameHistory, setGameHistory] = useState<GameSnapshot[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true)
  const [persistence] = useState(() => new GamePersistence())

  const saveSnapshot = async (gameId: string, gameState: GameState) => {
    if (!autoSaveEnabled) return

    try {
      await persistence.saveGameSnapshot(gameId, gameState)
      console.log("[v0] Game snapshot saved successfully")
    } catch (error) {
      console.error("[v0] Failed to save game snapshot:", error)
    }
  }

  const loadGameHistory = async () => {
    if (!gameId) return

    setLoadingHistory(true)
    try {
      const history = await persistence.getGameHistory(gameId)
      setGameHistory(history)
    } catch (error) {
      console.error("[v0] Failed to load game history:", error)
    } finally {
      setLoadingHistory(false)
    }
  }

  const toggleAutoSave = () => {
    setAutoSaveEnabled(!autoSaveEnabled)
  }

  useEffect(() => {
    if (gameId) {
      loadGameHistory()
    }
  }, [gameId])

  return {
    saveSnapshot,
    gameHistory,
    loadingHistory,
    autoSaveEnabled,
    toggleAutoSave,
  }
}
