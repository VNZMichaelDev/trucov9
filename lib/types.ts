// Importing RoomPlayer type
import type { RoomPlayer } from "./RoomPlayer" // Assuming RoomPlayer is defined in another file

export interface Room {
  code: string
  host: string
  players: RoomPlayer[]
  maxPlayers: number
  gameMode: 15 | 30
  withFlor: boolean // Nueva propiedad para configuración de flor
  status: "waiting" | "playing" | "finished"
}
