"use client"
import { GameLobby } from "@/components/game-lobby"
import { PlayerStats } from "@/components/player-stats"
import { RealtimeStatus } from "@/components/realtime-status"

export default function GamePage() {
  return (
    <div className="flex-1 w-full flex flex-col gap-6 p-6">
      <div className="flex justify-between items-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">Truco Argentino</h1>
          <p className="text-lg text-muted-foreground">Juego multijugador en tiempo real</p>
        </div>
        <RealtimeStatus />
      </div>

      <PlayerStats />

      <GameLobby />
    </div>
  )
}
