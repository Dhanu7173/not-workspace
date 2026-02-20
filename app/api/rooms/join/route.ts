import { type NextRequest, NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"

function generatePlayerId(): string {
  return Math.random().toString(36).substring(2, 15)
}

export async function POST(request: NextRequest) {
  try {
    const { roomCode, playerName } = await request.json()
    console.log(`Join request for room ${roomCode} by ${playerName}`)

    // First, check if room exists and has space
    const { data: room, error: fetchError } = await supabaseServer
      .from("game_rooms")
      .select("*")
      .eq("room_code", roomCode)
      .single()

    if (fetchError) {
      console.error("Error fetching room:", fetchError)
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    if (!room) {
      console.error("Room not found:", roomCode)
      return NextResponse.json({ error: "Room not found" }, { status: 404 })
    }

    if (room.player2_id) {
      console.error("Room is full:", roomCode)
      return NextResponse.json({ error: "Room is full" }, { status: 400 })
    }

    const playerId = generatePlayerId()
    console.log(`Generated player ID: ${playerId}`)

    // Update room with second player
    const { error: updateError } = await supabaseServer
      .from("game_rooms")
      .update({
        player2_id: playerId,
        player2_name: playerName,
        game_status: "playing",
      })
      .eq("room_code", roomCode)

    if (updateError) {
      console.error("Error joining room:", updateError)
      return NextResponse.json({ error: "Failed to join room" }, { status: 500 })
    }

    console.log(`Player ${playerName} successfully joined room ${roomCode}`)
    return NextResponse.json({
      roomCode,
      playerId,
      playerColor: "black",
      playerName,
    })
  } catch (error) {
    console.error("Error in POST /api/rooms/join:", error)
    return NextResponse.json({ error: "Failed to join room" }, { status: 500 })
  }
}
