import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/games/[gameId] - Get game state
export async function GET(request: Request, { params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: game, error } = await supabase
    .from("game_sessions")
    .select(
      `
      *,
      profiles!game_sessions_player1_id_fkey(display_name),
      profiles_player2:profiles!game_sessions_player2_id_fkey(display_name)
    `,
    )
    .eq("id", gameId)
    .single()

  if (error) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 })
  }

  // Check if user is part of this game
  if (game.player1_id !== user.id && game.player2_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  return NextResponse.json({ game })
}
