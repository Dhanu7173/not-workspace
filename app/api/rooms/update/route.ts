import { type NextRequest, NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"

// In-memory store for recent updates (in production, use Redis or similar)
const recentUpdates = new Map<string, Array<any>>()
const MAX_UPDATES_PER_ROOM = 50

export async function POST(request: NextRequest) {
  try {
    const update = await request.json()
    console.log("📤 Processing update:", update)

    const { type, roomCode, playerId, playerName, data } = update

    // Store the update for other players to fetch
    if (!recentUpdates.has(roomCode)) {
      recentUpdates.set(roomCode, [])
    }

    const roomUpdates = recentUpdates.get(roomCode)!
    roomUpdates.push({
      ...update,
      timestamp: Date.now(),
    })

    // Keep only recent updates
    if (roomUpdates.length > MAX_UPDATES_PER_ROOM) {
      roomUpdates.splice(0, roomUpdates.length - MAX_UPDATES_PER_ROOM)
    }

    // Handle different types of updates
    switch (type) {
      case "move":
        await handleMove(roomCode, data)
        break
      case "reset":
        await handleReset(roomCode)
        break
      case "join":
        // Join is handled by the join API endpoint
        break
    }

    console.log("✅ Update processed successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("❌ Error processing update:", error)
    return NextResponse.json({ error: "Failed to process update" }, { status: 500 })
  }
}

async function handleMove(roomCode: string, moveData: any) {
  try {
    const { from, to, board, currentTurn, gameStatus } = moveData

    // Get current room to append to move history
    const { data: room } = await supabaseServer
      .from("game_rooms")
      .select("move_history")
      .eq("room_code", roomCode)
      .single()

    if (room) {
      const moveNotation = `${from}-${to}`
      const newMoveHistory = [...(room.move_history || []), moveNotation]

      // Update room state in database
      await supabaseServer
        .from("game_rooms")
        .update({
          board,
          current_turn: currentTurn,
          game_status: gameStatus,
          move_history: newMoveHistory,
          updated_at: new Date().toISOString(),
        })
        .eq("room_code", roomCode)

      console.log(`✅ Move processed for room ${roomCode}: ${moveNotation}`)
    }
  } catch (error) {
    console.error("❌ Error handling move:", error)
  }
}

async function handleReset(roomCode: string) {
  try {
    // Get current room to check player count
    const { data: room } = await supabaseServer
      .from("game_rooms")
      .select("player2_id")
      .eq("room_code", roomCode)
      .single()

    if (room) {
      const { initialBoard } = await import("@/lib/chess-logic")

      await supabaseServer
        .from("game_rooms")
        .update({
          board: initialBoard,
          current_turn: "white",
          game_status: room.player2_id ? "playing" : "waiting",
          move_history: [],
          updated_at: new Date().toISOString(),
        })
        .eq("room_code", roomCode)

      console.log(`✅ Game reset for room ${roomCode}`)
    }
  } catch (error) {
    console.error("❌ Error handling reset:", error)
  }
}

// Clean up old updates periodically
setInterval(
  () => {
    const oneHourAgo = Date.now() - 60 * 60 * 1000
    for (const [roomCode, updates] of recentUpdates.entries()) {
      const filteredUpdates = updates.filter((update) => update.timestamp > oneHourAgo)
      if (filteredUpdates.length === 0) {
        recentUpdates.delete(roomCode)
      } else {
        recentUpdates.set(roomCode, filteredUpdates)
      }
    }
  },
  10 * 60 * 1000,
) // Clean up every 10 minutes
