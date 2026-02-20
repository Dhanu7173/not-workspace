import type { NextRequest } from "next/server"
import { supabaseServer } from "@/lib/supabase-server"
import { upgradeWebSocket } from "next/server"

// Store active WebSocket connections
const connections = new Map<string, Set<WebSocket>>()

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const roomCode = searchParams.get("roomCode")
  const playerId = searchParams.get("playerId")
  const playerName = searchParams.get("playerName")

  if (!roomCode || !playerId || !playerName) {
    return new Response("Missing required parameters", { status: 400 })
  }

  // Check if this is a WebSocket upgrade request
  const upgrade = request.headers.get("upgrade")
  if (upgrade !== "websocket") {
    return new Response("Expected WebSocket upgrade", { status: 426 })
  }

  try {
    // Create WebSocket connection
    const { socket, response } = upgradeWebSocket(request)

    console.log(`🔌 WebSocket connection established for room ${roomCode}, player ${playerId}`)

    // Add connection to room
    if (!connections.has(roomCode)) {
      connections.set(roomCode, new Set())
    }
    connections.get(roomCode)!.add(socket)

    // Handle WebSocket events
    socket.onopen = () => {
      console.log(`✅ WebSocket opened for player ${playerId} in room ${roomCode}`)

      // Notify other players that someone joined
      broadcastToRoom(roomCode, {
        type: "join",
        roomCode,
        playerId,
        playerName,
        data: { message: `${playerName} joined the game` },
      })

      // Send current game state to the new connection
      sendGameState(socket, roomCode)
    }

    socket.onmessage = async (event) => {
      try {
        const update = JSON.parse(event.data)
        console.log(`📨 WebSocket message from ${playerId}:`, update)

        // Handle different types of updates
        switch (update.type) {
          case "move":
            await handleMove(update)
            break
          case "reset":
            await handleReset(update)
            break
          default:
            console.log("Unknown update type:", update.type)
        }

        // Broadcast update to all other players in the room
        broadcastToRoom(roomCode, update, socket)
      } catch (error) {
        console.error("❌ Error handling WebSocket message:", error)
      }
    }

    socket.onclose = () => {
      console.log(`🔌 WebSocket closed for player ${playerId} in room ${roomCode}`)

      // Remove connection from room
      const roomConnections = connections.get(roomCode)
      if (roomConnections) {
        roomConnections.delete(socket)
        if (roomConnections.size === 0) {
          connections.delete(roomCode)
        }
      }

      // Notify other players that someone left
      broadcastToRoom(roomCode, {
        type: "leave",
        roomCode,
        playerId,
        playerName,
        data: { message: `${playerName} left the game` },
      })
    }

    socket.onerror = (error) => {
      console.error(`❌ WebSocket error for player ${playerId}:`, error)
    }

    return response
  } catch (error) {
    console.error("❌ Error setting up WebSocket:", error)
    return new Response("WebSocket setup failed", { status: 500 })
  }
}

// Broadcast message to all connections in a room
function broadcastToRoom(roomCode: string, message: any, excludeSocket?: WebSocket) {
  const roomConnections = connections.get(roomCode)
  if (!roomConnections) return

  const messageStr = JSON.stringify(message)
  console.log(`📡 Broadcasting to room ${roomCode}:`, message)

  roomConnections.forEach((socket) => {
    if (socket !== excludeSocket && socket.readyState === WebSocket.OPEN) {
      try {
        socket.send(messageStr)
      } catch (error) {
        console.error("❌ Error sending message to socket:", error)
        roomConnections.delete(socket)
      }
    }
  })
}

// Send current game state to a specific socket
async function sendGameState(socket: WebSocket, roomCode: string) {
  try {
    const { data: room } = await supabaseServer.from("game_rooms").select("*").eq("room_code", roomCode).single()

    if (room) {
      const gameState = {
        type: "gameState",
        roomCode,
        playerId: "server",
        data: {
          board: room.board,
          currentTurn: room.current_turn,
          gameStatus: room.game_status,
          moveHistory: room.move_history || [],
          players: [
            { id: room.player1_id, name: room.player1_name, color: "white" },
            ...(room.player2_id ? [{ id: room.player2_id, name: room.player2_name, color: "black" }] : []),
          ],
        },
      }

      socket.send(JSON.stringify(gameState))
    }
  } catch (error) {
    console.error("❌ Error sending game state:", error)
  }
}

// Handle move updates
async function handleMove(update: any) {
  try {
    const { roomCode, data } = update
    const { from, to, board, currentTurn, gameStatus } = data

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

// Handle game reset
async function handleReset(update: any) {
  try {
    const { roomCode } = update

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
