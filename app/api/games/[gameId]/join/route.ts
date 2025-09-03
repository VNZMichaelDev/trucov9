import { createClient } from "@/lib/supabase/server"
import { initializeGame, type Player } from "@/lib/truco-game"
import { NextResponse } from "next/server"

// POST /api/games/[gameId]/join - Join existing game
export async function POST(request: Request, { params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Get the game
  const { data: game, error: gameError } = await supabase
    .from("game_sessions")
    .select("*")
    .eq("id", gameId)
    .eq("status", "waiting")
    .single()

  if (gameError || !game) {
    return NextResponse.json({ error: "Game not found or not available" }, { status: 404 })
  }

  // Check if user is trying to join their own game
  if (game.player1_id === user.id) {
    return NextResponse.json({ error: "Cannot join your own game" }, { status: 400 })
  }

  // Check if game already has 2 players
  if (game.player2_id) {
    return NextResponse.json({ error: "Game is full" }, { status: 400 })
  }

  // Get both players' profiles
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", [game.player1_id, user.id])

  const player1Profile = profiles?.find((p) => p.id === game.player1_id)
  const player2Profile = profiles?.find((p) => p.id === user.id)

  // Create players array
  const players: Player[] = [
    {
      id: game.player1_id,
      name: player1Profile?.display_name || "Jugador 1",
      cards: [],
      score: 0,
    },
    {
      id: user.id,
      name: player2Profile?.display_name || "Jugador 2",
      cards: [],
      score: 0,
    },
  ]

  // Initialize the game with both players
  const gameState = initializeGame(players, (game.game_state as any).targetScore || 15)

  // Update the game with second player and start the game
  const { data: updatedGame, error: updateError } = await supabase
    .from("game_sessions")
    .update({
      player2_id: user.id,
      game_state: gameState,
      status: "active",
    })
    .eq("id", gameId)
    .select()
    .single()

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ game: updatedGame })
}
