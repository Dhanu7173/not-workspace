// Shared game storage that can be imported by all API routes
interface GameRoom {
  id: string
  players: Array<{ id: string; name: string; color: "white" | "black" }>
  board: any
  currentTurn: "white" | "black"
  gameStatus: "waiting" | "playing" | "checkmate" | "stalemate" | "check"
  moveHistory: string[]
  createdAt: number
}

// Global storage for game rooms
const gameRooms = new Map<string, GameRoom>()

export function createRoom(roomCode: string, room: GameRoom) {
  gameRooms.set(roomCode, room)
}

export function getRoom(roomCode: string): GameRoom | undefined {
  return gameRooms.get(roomCode)
}

export function updateRoom(roomCode: string, updates: Partial<GameRoom>) {
  const room = gameRooms.get(roomCode)
  if (room) {
    Object.assign(room, updates)
  }
}

export function deleteRoom(roomCode: string) {
  gameRooms.delete(roomCode)
}

export function getAllRooms(): string[] {
  return Array.from(gameRooms.keys())
}

export function cleanupOldRooms() {
  const oneHourAgo = Date.now() - 60 * 60 * 1000
  for (const [roomCode, room] of gameRooms.entries()) {
    if (room.createdAt < oneHourAgo) {
      gameRooms.delete(roomCode)
    }
  }
}

export function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export function generatePlayerId(): string {
  return Math.random().toString(36).substring(2, 15)
}
