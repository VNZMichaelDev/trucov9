"use client"

import { useGamePersistence } from "@/hooks/use-game-persistence"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { History, Clock, Loader2 } from "lucide-react"

interface GameHistoryProps {
  gameId: string
}

export function GameHistory({ gameId }: GameHistoryProps) {
  const { gameHistory, loadingHistory, autoSaveEnabled, toggleAutoSave } = useGamePersistence(gameId)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Historial de la Partida
            </CardTitle>
            <CardDescription>Snapshots automáticos del estado del juego</CardDescription>
          </div>
          <div className="flex items-center space-x-2">
            <Switch id="auto-save" checked={autoSaveEnabled} onCheckedChange={toggleAutoSave} />
            <Label htmlFor="auto-save" className="text-sm">
              Auto-guardar
            </Label>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loadingHistory ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Cargando historial...</span>
          </div>
        ) : gameHistory.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No hay snapshots guardados aún</p>
            <p className="text-sm">Los snapshots se guardan automáticamente durante la partida</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {gameHistory.map((snapshot, index) => (
              <div key={snapshot.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" size="sm">
                      Ronda {snapshot.round}
                    </Badge>
                    <Badge variant="secondary" size="sm">
                      Mano {snapshot.hand}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{new Date(snapshot.created_at).toLocaleString()}</p>
                </div>
                <div className="text-sm text-muted-foreground">#{gameHistory.length - index}</div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
