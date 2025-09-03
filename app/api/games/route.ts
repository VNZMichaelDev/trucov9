import { createClient } from "@/lib/supabase/server"
import type { Player } from "@/lib/truco-game"
import { NextResponse } from "next/server"

// GET /api/games - List available games
export async function GET() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: games, error } = await supabase
    .from("game_sessions")
    .select(
      `
      id,
      status,
      created_at,
      player1_id,
      player2_id,
      profiles!game_sessions_player1_id_fkey(display_name),
      profiles_player2:profiles!game_sessions_player2_id_fkey(display_name)
    `,
    )
    .eq("status", "waiting")
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ games })
}

// POST /api/games - Create new game
export async function POST(request: Request) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { targetScore = 15 } = await request.json()

    // Get user profile
    const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).single()

    // Create initial game state with one player
    const players: Player[] = [
      {
        id: user.id,
        name: profile?.display_name || "Jugador",
        cards: [],
        score: 0,
      },
    ]

    // Initialize game but don't deal cards yet (waiting for second player)
    const gameState = {
      players,
      currentPlayerIndex: 0,
      phase: "dealing" as const,
      round: 1,
      hand: 1,
      cardsPlayed: [],
      trucoLevel: "none" as const,
      envidoType: "none" as const,
      trucoAccepted: false,
      envidoAccepted: false,
      handWinner: null,
      gameWinner: null,
      targetScore: targetScore as 15 | 30,
      deck: [],
    }

    const { data: game, error } = await supabase
      .from("game_sessions")
      .insert({
        player1_id: user.id,
        game_state: gameState,
        status: "waiting",
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ game })
  } catch (error) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
}
