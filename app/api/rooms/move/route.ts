import { type NextRequest, NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"

export async function POST(request: NextRequest) {
  try {
    const { roomCode, from, to, board, currentTurn, gameStatus } = await request.json()

    console.log("📤 Processing move:", { roomCode, from, to, currentTurn, gameStatus })

    // Get current room to append to move history
    const { data: room, error: fetchError } = await supabaseServer
      .from("game_rooms")
      .select("move_history")
      .eq("room_code", roomCode)
      .single()

    if (fetchError || !room) {
      console.error("❌ Room not found:", fetchError)
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    const moveNotation = `${from}-${to}`
    const newMoveHistory = [...(room.move_history || []), moveNotation]

    console.log("📝 Updating room with move:", { moveNotation, newMoveHistory })

    // Update room state - this will trigger real-time updates
    const { error: updateError } = await supabaseServer
      .from("game_rooms")
      .update({
        board,
        current_turn: currentTurn,
        game_status: gameStatus,
        move_history: newMoveHistory,
        updated_at: new Date().toISOString(), // Force timestamp update
      })
      .eq("room_code", roomCode)

    if (updateError) {
      console.error("❌ Error updating room:", updateError)
      return NextResponse.json({ error: "Failed to make move" }, { status: 500 })
    }

    console.log("✅ Move processed successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("❌ Error in POST /api/rooms/move:", error)
    return NextResponse.json({ error: "Failed to make move" }, { status: 500 })
  }
}
