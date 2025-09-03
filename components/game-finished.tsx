"use client"

import type { GameSession } from "@/lib/types/api"
import type { GameState } from "@/lib/truco-game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Trophy, RotateCcw } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { useEffect, useState } from "react"

interface GameFinishedProps {
  game: GameSession
  gameState: GameState
}

export function GameFinished({ game, gameState }: GameFinishedProps) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const getCurrentUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setCurrentUserId(user?.id || null)
    }
    getCurrentUser()
  }, [])

  const winner = gameState.players.find((p) => p.id === gameState.gameWinner)
  const loser = gameState.players.find((p) => p.id !== gameState.gameWinner)
  const isWinner = gameState.gameWinner === currentUserId

  return (
    <div className="max-w-2xl mx-auto w-full space-y-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Trophy className="h-6 w-6" />
            ¡Partida Terminada!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Winner Announcement */}
          <div className="text-center space-y-4">
            <div className="space-y-2">
              <Badge variant={isWinner ? "default" : "secondary"} className="text-lg px-4 py-2">
                {isWinner ? "¡Ganaste!" : "Perdiste"}
              </Badge>
              <p className="text-xl font-bold">{winner?.name} es el ganador</p>
            </div>

            {/* Final Scores */}
            <div className="grid grid-cols-2 gap-4">
              <Card className={winner?.id === currentUserId ? "border-green-500" : ""}>
                <CardContent className="p-4 text-center">
                  <div className="space-y-2">
                    <p className="font-medium">{winner?.name}</p>
                    <p className="text-2xl font-bold text-green-600">{winner?.score}</p>
                    {winner?.id === gameState.gameWinner && <Trophy className="h-5 w-5 mx-auto text-yellow-500" />}
                  </div>
                </CardContent>
              </Card>

              <Card className={loser?.id === currentUserId ? "border-red-500" : ""}>
                <CardContent className="p-4 text-center">
                  <div className="space-y-2">
                    <p className="font-medium">{loser?.name}</p>
                    <p className="text-2xl font-bold text-red-600">{loser?.score}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Game Stats */}
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">Duración: {gameState.round} rondas</p>
            <p className="text-sm text-muted-foreground">Objetivo: {(gameState as any).targetScore || 15} puntos</p>
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <Button asChild className="flex-1">
              <Link href="/game">
                <RotateCcw className="h-4 w-4 mr-2" />
                Nueva Partida
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
