"use client"

import { useGamesList } from "@/hooks/use-games-list"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, Users, Clock, Trophy } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

export function GameLobby() {
  const { games, loading, error, createGame, joinGame } = useGamesList()
  const [creatingGame, setCreatingGame] = useState(false)
  const [joiningGameId, setJoiningGameId] = useState<string | null>(null)
  const router = useRouter()

  const handleCreateGame = async (targetScore: 15 | 30) => {
    setCreatingGame(true)
    const gameId = await createGame(targetScore)
    if (gameId) {
      router.push(`/game/${gameId}`)
    }
    setCreatingGame(false)
  }

  const handleJoinGame = async (gameId: string) => {
    setJoiningGameId(gameId)
    const success = await joinGame(gameId)
    if (success) {
      router.push(`/game/${gameId}`)
    }
    setJoiningGameId(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Cargando partidas...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">Error: {error}</p>
        <Button onClick={() => window.location.reload()}>Reintentar</Button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto w-full space-y-8">
      {/* Create Game Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Crear Nueva Partida
          </CardTitle>
          <CardDescription>Inicia una nueva partida y espera a que se una otro jugador</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              onClick={() => handleCreateGame(15)}
              disabled={creatingGame}
              className="h-16 text-lg"
              variant="default"
            >
              {creatingGame ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Partida a 15 puntos
            </Button>
            <Button
              onClick={() => handleCreateGame(30)}
              disabled={creatingGame}
              className="h-16 text-lg"
              variant="outline"
            >
              {creatingGame ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Partida a 30 puntos
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Available Games Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Partidas Disponibles
          </CardTitle>
          <CardDescription>Únete a una partida existente</CardDescription>
        </CardHeader>
        <CardContent>
          {games.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No hay partidas disponibles en este momento</p>
              <p className="text-sm">¡Crea una nueva partida para empezar!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {games.map((game) => (
                <Card key={game.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary">Esperando jugador</Badge>
                        <span className="text-sm text-muted-foreground">
                          {(game.game_state as any).targetScore} pts
                        </span>
                      </div>

                      <div>
                        <p className="font-medium">{game.profiles?.display_name || "Jugador"}</p>
                        <p className="text-sm text-muted-foreground">
                          Creada {new Date(game.created_at).toLocaleTimeString()}
                        </p>
                      </div>

                      <Button
                        onClick={() => handleJoinGame(game.id)}
                        disabled={joiningGameId === game.id}
                        className="w-full"
                        size="sm"
                      >
                        {joiningGameId === game.id ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                        Unirse a la partida
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sign Out */}
      <div className="text-center">
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="ghost" size="sm">
            Cerrar Sesión
          </Button>
        </form>
      </div>
    </div>
  )
}
