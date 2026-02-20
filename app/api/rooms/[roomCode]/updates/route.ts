import { type NextRequest, NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"

// Access the same in-memory store (in production, use Redis)
const recentUpdates = new Map<string, Array<any>>()

export async function GET(request: NextRequest, { params }: { params: { roomCode: string } }) {
  try {
    const { searchParams } = new URL(request.url)
    const since = Number.parseInt(searchParams.get("since") || "0")

    console.log(`📥 Checking updates for room ${params.roomCode} since ${since}`)

    // Get recent updates for this room
    const roomUpdates = recentUpdates.get(params.roomCode) || []
    const newUpdates = roomUpdates.filter((update) => update.timestamp > since)

    // Also get current game state
    const { data: room } = await supabaseServer.from("game_rooms").select("*").eq("room_code", params.roomCode).single()

    let gameState = null
    if (room) {
      gameState = {
        board: room.board,
        currentTurn: room.current_turn,
        gameStatus: room.game_status,
        moveHistory: room.move_history || [],
        players: [
          { id: room.player1_id, name: room.player1_name, color: "white" },
          ...(room.player2_id ? [{ id: room.player2_id, name: room.player2_name, color: "black" }] : []),
        ],
      }
    }

    return NextResponse.json({
      updates: newUpdates,
      gameState: since === 0 ? gameState : null, // Only send full state on initial request
    })
  } catch (error) {
    console.error("❌ Error getting updates:", error)
    return NextResponse.json({ error: "Failed to get updates" }, { status: 500 })
  }
}
