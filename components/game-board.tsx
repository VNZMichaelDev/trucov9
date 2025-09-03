"use client"

import type { GameSession, MakeMoveRequest } from "@/lib/types/api"
import type { GameState } from "@/lib/truco-game"
import { TrucoCardComponent } from "@/components/truco-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { useEffect, useState } from "react"

interface GameBoardProps {
  game: GameSession
  gameState: GameState
  onMove: (move: MakeMoveRequest) => Promise<void>
}

export function GameBoard({ game, gameState, onMove }: GameBoardProps) {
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

  const currentPlayer = gameState.players.find((p) => p.id === currentUserId)
  const opponent = gameState.players.find((p) => p.id !== currentUserId)
  const isCurrentPlayerTurn = gameState.players[gameState.currentPlayerIndex]?.id === currentUserId

  const handlePlayCard = async (cardId: string) => {
    if (!isCurrentPlayerTurn) return
    await onMove({
      type: "play_card",
      data: { cardId },
    })
  }

  const handleEnvido = async () => {
    await onMove({
      type: "cantar_envido",
      data: { envidoType: "envido" },
    })
  }

  const handleTruco = async () => {
    await onMove({
      type: "cantar_truco",
      data: { trucoLevel: "truco" },
    })
  }

  if (!currentPlayer || !opponent) {
    return <div>Error: No se pudo cargar la información del jugador</div>
  }

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6">
      {/* Game Status */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Badge variant={isCurrentPlayerTurn ? "default" : "secondary"}>
                {isCurrentPlayerTurn ? "Tu turno" : `Turno de ${opponent.name}`}
              </Badge>
              <span className="text-sm text-muted-foreground">
                Ronda {gameState.round} - Mano {gameState.hand}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm">
                {currentPlayer.name}: {currentPlayer.score}
              </span>
              <span className="text-sm">
                {opponent.name}: {opponent.score}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Opponent's Area */}
      <Card>
        <CardHeader>
          <CardTitle className="text-center">{opponent.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center gap-2">
            {Array.from({ length: opponent.cards.length }).map((_, index) => (
              <div key={index} className="w-20 h-30 bg-blue-600 rounded-lg border-2 border-blue-700" />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Played Cards Area */}
      <Card>
        <CardContent className="p-6">
          <div className="flex justify-center gap-4 min-h-32 items-center">
            {gameState.cardsPlayed.length === 0 ? (
              <p className="text-muted-foreground">Cartas jugadas aparecerán aquí</p>
            ) : (
              gameState.cardsPlayed.map((playedCard, index) => (
                <div key={index} className="text-center">
                  <TrucoCardComponent card={playedCard.card} size="medium" />
                  <p className="text-xs mt-2 text-muted-foreground">
                    {gameState.players.find((p) => p.id === playedCard.playerId)?.name}
                  </p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Game Actions */}
      {gameState.phase === "envido" && (
        <Card>
          <CardContent className="p-4">
            <div className="flex justify-center gap-4">
              <Button onClick={handleEnvido} variant="outline">
                Envido
              </Button>
              <Button onClick={handleTruco} variant="outline">
                Truco
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Player's Cards */}
      <Card>
        <CardHeader>
          <CardTitle className="text-center">Tus Cartas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center gap-4">
            {currentPlayer.cards.map((card) => (
              <TrucoCardComponent
                key={card.id}
                card={card}
                onClick={() => handlePlayCard(card.id)}
                disabled={!isCurrentPlayerTurn}
                size="large"
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
