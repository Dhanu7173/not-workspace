import { type NextRequest, NextResponse } from "next/server"
import { initialBoard } from "@/lib/chess-logic"
import { supabaseServer } from "@/lib/supabase-server"

export async function POST(request: NextRequest) {
  try {
    const { roomCode } = await request.json()

    // Get current room to check player count
    const { data: room, error: fetchError } = await supabaseServer
      .from("game_rooms")
      .select("player2_id")
      .eq("room_code", roomCode)
      .single()

    if (fetchError || !room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    // Reset game state
    const { error: updateError } = await supabaseServer
      .from("game_rooms")
      .update({
        board: initialBoard,
        current_turn: "white",
        game_status: room.player2_id ? "playing" : "waiting",
        move_history: [],
      })
      .eq("room_code", roomCode)

    if (updateError) {
      console.error("Error resetting room:", updateError)
      return NextResponse.json({ error: "Failed to reset game" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in POST /api/rooms/reset:", error)
    return NextResponse.json({ error: "Failed to reset game" }, { status: 500 })
  }
}
