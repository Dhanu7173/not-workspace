import { type NextRequest, NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"

export async function GET(request: NextRequest, { params }: { params: { roomCode: string } }) {
  try {
    console.log(`Fetching room data for: ${params.roomCode}`)

    const { data: room, error } = await supabaseServer
      .from("game_rooms")
      .select("*")
      .eq("room_code", params.roomCode)
      .single()

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    if (!room) {
      console.error("Room not found:", params.roomCode)
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    console.log("Room data retrieved:", {
      id: room.id,
      room_code: room.room_code,
      player1_name: room.player1_name,
      player2_name: room.player2_name,
      game_status: room.game_status,
    })

    // Transform data to match expected format
    const transformedRoom = {
      id: room.room_code,
      players: [
        { id: room.player1_id, name: room.player1_name, color: "white" },
        ...(room.player2_id ? [{ id: room.player2_id, name: room.player2_name, color: "black" }] : []),
      ],
      board: room.board,
      currentTurn: room.current_turn,
      gameStatus: room.game_status,
      moveHistory: room.move_history || [],
    }

    return NextResponse.json(transformedRoom)
  } catch (error) {
    console.error("Error in GET /api/rooms/[roomCode]:", error)
    return NextResponse.json({ error: "Failed to get room" }, { status: 500 })
  }
}
