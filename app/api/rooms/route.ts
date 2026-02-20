import { type NextRequest, NextResponse } from "next/server"
import { initialBoard } from "@/lib/chess-logic"
import { supabaseServer } from "@/lib/supabase-server"

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

function generatePlayerId(): string {
  return Math.random().toString(36).substring(2, 15)
}

export async function POST(request: NextRequest) {
  try {
    const { playerName } = await request.json()

    const roomCode = generateRoomCode()
    const playerId = generatePlayerId()

    const { data, error } = await supabaseServer
      .from("game_rooms")
      .insert({
        room_code: roomCode,
        player1_id: playerId,
        player1_name: playerName,
        board: initialBoard,
        current_turn: "white",
        game_status: "waiting",
        move_history: [],
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating room:", error)
      return NextResponse.json({ error: "Failed to create room" }, { status: 500 })
    }

    return NextResponse.json({
      roomCode,
      playerId,
      playerColor: "white",
      playerName,
    })
  } catch (error) {
    console.error("Error in POST /api/rooms:", error)
    return NextResponse.json({ error: "Failed to create room" }, { status: 500 })
  }
}

export async function GET() {
  try {
    // Clean up old rooms (older than 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()

    await supabaseServer.from("game_rooms").delete().lt("created_at", oneHourAgo)

    const { data, error } = await supabaseServer.from("game_rooms").select("room_code")

    if (error) {
      console.error("Error fetching rooms:", error)
      return NextResponse.json({ error: "Failed to fetch rooms" }, { status: 500 })
    }

    return NextResponse.json({ rooms: data?.map((room) => room.room_code) || [] })
  } catch (error) {
    console.error("Error in GET /api/rooms:", error)
    return NextResponse.json({ error: "Failed to fetch rooms" }, { status: 500 })
  }
}
