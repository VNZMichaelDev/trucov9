"use client"

import { usePlayerStats } from "@/hooks/use-player-stats"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Trophy, Target, TrendingUp, RotateCcw, Loader2 } from "lucide-react"

export function PlayerStats() {
  const { stats, loading, error, refreshStats } = usePlayerStats()

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Cargando estadísticas...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <p className="text-red-500">Error: {error}</p>
            <Button onClick={refreshStats} size="sm">
              Reintentar
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!stats) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Tus Estadísticas
        </CardTitle>
        <CardDescription>Historial de partidas y rendimiento</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center">
              <Target className="h-4 w-4 text-blue-500 mr-1" />
              <span className="text-sm text-muted-foreground">Partidas</span>
            </div>
            <p className="text-2xl font-bold">{stats.games_played}</p>
          </div>

          <div className="text-center space-y-2">
            <div className="flex items-center justify-center">
              <Trophy className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-muted-foreground">Ganadas</span>
            </div>
            <p className="text-2xl font-bold text-green-600">{stats.games_won}</p>
          </div>

          <div className="text-center space-y-2">
            <div className="flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-purple-500 mr-1" />
              <span className="text-sm text-muted-foreground">% Victoria</span>
            </div>
            <p className="text-2xl font-bold">{stats.win_rate.toFixed(1)}%</p>
          </div>

          <div className="text-center space-y-2">
            <div className="flex items-center justify-center">
              <Badge variant="outline" className="text-xs">
                Mejor Envido
              </Badge>
            </div>
            <p className="text-2xl font-bold text-orange-600">{stats.best_envido}</p>
          </div>
        </div>

        <div className="mt-4 flex justify-center">
          <Button onClick={refreshStats} variant="outline" size="sm">
            <RotateCcw className="h-4 w-4 mr-2" />
            Actualizar
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
