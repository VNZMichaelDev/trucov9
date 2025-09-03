"use client"

import type { GameSession } from "@/lib/types/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, Clock, Copy, Check } from "lucide-react"
import { useState } from "react"

interface GameWaitingProps {
  game: GameSession
}

export function GameWaiting({ game }: GameWaitingProps) {
  const [copied, setCopied] = useState(false)

  const copyGameLink = async () => {
    const gameUrl = `${window.location.origin}/game/${game.id}`
    await navigator.clipboard.writeText(gameUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const targetScore = (game.game_state as any).targetScore || 15

  return (
    <div className="max-w-2xl mx-auto w-full space-y-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Clock className="h-5 w-5" />
            Esperando Jugador
          </CardTitle>
          <CardDescription>Comparte el enlace para que otro jugador se una</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Game Info */}
          <div className="flex items-center justify-center gap-4">
            <Badge variant="outline" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              1/2 jugadores
            </Badge>
            <Badge variant="secondary">{targetScore} puntos</Badge>
          </div>

          {/* Players */}
          <div className="space-y-3">
            <h3 className="font-medium text-center">Jugadores</h3>
            <div className="grid grid-cols-2 gap-4">
              <Card className="p-4">
                <div className="text-center">
                  <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-primary-foreground font-bold">
                      {game.profiles?.display_name?.charAt(0) || "J"}
                    </span>
                  </div>
                  <p className="font-medium">{game.profiles?.display_name || "Jugador 1"}</p>
                  <Badge variant="default" size="sm">
                    Anfitrión
                  </Badge>
                </div>
              </Card>

              <Card className="p-4 border-dashed">
                <div className="text-center">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                    <Users className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground">Esperando...</p>
                </div>
              </Card>
            </div>
          </div>

          {/* Share Link */}
          <div className="space-y-3">
            <h3 className="font-medium text-center">Invitar Jugador</h3>
            <Button onClick={copyGameLink} className="w-full bg-transparent" variant="outline">
              {copied ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  ¡Enlace copiado!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar enlace de la partida
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
