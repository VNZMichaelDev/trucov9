"use client"

import { createClient } from "@/lib/supabase/client"
import { useEffect, useState } from "react"

export type ConnectionStatus = "CONNECTING" | "OPEN" | "CLOSED" | "ERROR"

export interface UseRealtimeConnectionReturn {
  status: ConnectionStatus
  isConnected: boolean
  reconnect: () => void
}

export function useRealtimeConnection(): UseRealtimeConnectionReturn {
  const [status, setStatus] = useState<ConnectionStatus>("CONNECTING")
  const supabase = createClient()

  const reconnect = () => {
    setStatus("CONNECTING")
    // Force reconnection by creating a new channel and immediately removing it
    const channel = supabase.channel("reconnect-test").subscribe()
    supabase.removeChannel(channel)
  }

  useEffect(() => {
    // Monitor realtime connection status
    const channel = supabase.channel("connection-monitor")

    channel
      .on("system", {}, (payload) => {
        console.log("[v0] Realtime system event:", payload)
        switch (payload.type) {
          case "connected":
            setStatus("OPEN")
            break
          case "disconnected":
            setStatus("CLOSED")
            break
          case "error":
            setStatus("ERROR")
            break
        }
      })
      .subscribe((status) => {
        console.log("[v0] Channel subscription status:", status)
        switch (status) {
          case "SUBSCRIBED":
            setStatus("OPEN")
            break
          case "CHANNEL_ERROR":
            setStatus("ERROR")
            break
          case "TIMED_OUT":
            setStatus("ERROR")
            break
          case "CLOSED":
            setStatus("CLOSED")
            break
        }
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return {
    status,
    isConnected: status === "OPEN",
    reconnect,
  }
}
