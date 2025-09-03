"use client"

import { useGame } from "@/hooks/use-game"
import { useGamePersistence } from "@/hooks/use-game-persistence"
import { GameBoard } from "@/components/game-board"
import { GameWaiting } from "@/components/game-waiting"
import { GameFinished } from "@/components/game-finished"
import { GameHistory } from "@/components/game-history"
import { RealtimeStatus } from "@/components/realtime-status"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import { use, useEffect } from "react"

interface GamePageProps {
  params: Promise<{ gameId: string }>
}

export default function GamePage({ params }: GamePageProps) {
  const { gameId } = use(params)
  const { game, gameState, loading, error, makeMove } = useGame(gameId)
  const { saveSnapshot } = useGamePersistence(gameId)

  useEffect(() => {
    if (gameState && game?.status === "active") {
      saveSnapshot(gameId, gameState)
    }
  }, [gameState, game?.status, gameId, saveSnapshot])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Cargando partida...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-red-500">Error: {error}</p>
        <Button asChild>
          <Link href="/game">Volver al lobby</Link>
        </Button>
      </div>
    )
  }

  if (!game || !gameState) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p>Partida no encontrada</p>
        <Button asChild>
          <Link href="/game">Volver al lobby</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex-1 w-full flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/game">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al lobby
          </Link>
        </Button>
        <RealtimeStatus />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Game Area */}
        <div className="lg:col-span-3">
          {game.status === "waiting" && <GameWaiting game={game} />}
          {game.status === "active" && <GameBoard game={game} gameState={gameState} onMove={makeMove} />}
          {game.status === "finished" && <GameFinished game={game} gameState={gameState} />}
        </div>

        {/* Sidebar with Game History */}
        <div className="lg:col-span-1">
          <GameHistory gameId={gameId} />
        </div>
      </div>
    </div>
  )
}
