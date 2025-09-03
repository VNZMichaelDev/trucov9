"use client"

import { useRealtimeConnection } from "@/hooks/use-realtime-connection"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function RealtimeStatus() {
  const { status, isConnected, reconnect } = useRealtimeConnection()

  const getStatusColor = () => {
    switch (status) {
      case "OPEN":
        return "bg-green-500"
      case "CONNECTING":
        return "bg-yellow-500"
      case "CLOSED":
      case "ERROR":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const getStatusText = () => {
    switch (status) {
      case "OPEN":
        return "Conectado"
      case "CONNECTING":
        return "Conectando..."
      case "CLOSED":
        return "Desconectado"
      case "ERROR":
        return "Error"
      default:
        return "Desconocido"
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant="outline" className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
        {getStatusText()}
      </Badge>
      {!isConnected && (
        <Button variant="outline" size="sm" onClick={reconnect}>
          Reconectar
        </Button>
      )}
    </div>
  )
}
