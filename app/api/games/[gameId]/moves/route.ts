import { createClient } from "@/lib/supabase/server"
import {
  playCard,
  cantarEnvido,
  responderEnvido,
  cantarTruco,
  responderTruco,
  type GameState,
  type EnvidoType,
  type TrucoLevel,
} from "@/lib/truco-game"
import { NextResponse } from "next/server"

// POST /api/games/[gameId]/moves - Make a move
export async function POST(request: Request, { params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { type, data } = await request.json()

    // Get the current game state
    const { data: game, error: gameError } = await supabase
      .from("game_sessions")
      .select("*")
      .eq("id", gameId)
      .eq("status", "active")
      .single()

    if (gameError || !game) {
      return NextResponse.json({ error: "Game not found or not active" }, { status: 404 })
    }

    // Check if user is part of this game
    if (game.player1_id !== user.id && game.player2_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const gameState = game.game_state as GameState
    let newGameState: GameState

    // Process the move based on type
    switch (type) {
      case "play_card":
        newGameState = playCard(gameState, user.id, data.cardId)
        break

      case "cantar_envido":
        newGameState = cantarEnvido(gameState, user.id, data.envidoType as EnvidoType)
        break

      case "responder_envido":
        newGameState = responderEnvido(gameState, user.id, data.accept)
        break

      case "cantar_truco":
        newGameState = cantarTruco(gameState, user.id, data.trucoLevel as TrucoLevel)
        break

      case "responder_truco":
        newGameState = responderTruco(gameState, user.id, data.accept)
        break

      default:
        return NextResponse.json({ error: "Invalid move type" }, { status: 400 })
    }

    // Check if game is finished
    const status = newGameState.gameWinner ? "finished" : "active"
    const winner_id = newGameState.gameWinner || null

    // Update game state in database
    const { data: updatedGame, error: updateError } = await supabase
      .from("game_sessions")
      .update({
        game_state: newGameState,
        status,
        winner_id,
      })
      .eq("id", gameId)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    // Record the move in game_moves table
    await supabase.from("game_moves").insert({
      game_id: gameId,
      player_id: user.id,
      move_type: type,
      move_data: data,
    })

    return NextResponse.json({ game: updatedGame })
  } catch (error) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
}
