"use client"

import { toast } from "@/components/ui/use-toast"

export interface GameUpdate {
  type: "move" | "join" | "leave" | "reset" | "gameState"
  roomCode: string
  playerId: string
  playerName?: string
  data?: any
  timestamp: number
}

export class RealtimeConnection {
  private roomCode: string
  private playerId: string
  private playerName: string
  private onUpdate: (update: GameUpdate) => void
  private onConnectionChange: (connected: boolean) => void
  private pollInterval: NodeJS.Timeout | null = null
  private lastUpdateTime = 0
  private isConnected = false
  private isInitialized = false
  private pollDelay = 1000 // 1 second polling

  constructor(
    roomCode: string,
    playerId: string,
    playerName: string,
    onUpdate: (update: GameUpdate) => void,
    onConnectionChange: (connected: boolean) => void,
  ) {
    this.roomCode = roomCode
    this.playerId = playerId
    this.playerName = playerName
    this.onUpdate = onUpdate
    this.onConnectionChange = onConnectionChange
  }

  connect() {
    console.log("🔌 Starting real-time connection for room:", this.roomCode)
    this.startPolling()

    // Initial game state fetch
    this.fetchGameState()
  }

  private setConnected(connected: boolean) {
    if (this.isConnected !== connected) {
      this.isConnected = connected
      this.onConnectionChange(connected)

      // Only show toast notifications after initialization
      if (this.isInitialized) {
        if (connected) {
          toast({
            title: "🔗 Reconnected",
            description: "Real-time updates restored",
          })
        } else {
          toast({
            title: "⚠️ Connection lost",
            description: "Trying to reconnect...",
            variant: "destructive",
          })
        }
      }
    }
  }

  private startPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval)
    }

    this.pollInterval = setInterval(() => {
      this.checkForUpdates()
    }, this.pollDelay)

    console.log("📡 Started polling for updates every", this.pollDelay, "ms")
  }

  private async checkForUpdates() {
    try {
      const response = await fetch(`/api/rooms/${this.roomCode}/updates?since=${this.lastUpdateTime}`)

      if (response.ok) {
        // Mark as initialized after first successful response
        if (!this.isInitialized) {
          this.isInitialized = true
          console.log("✅ Real-time connection initialized")
        }

        if (!this.isConnected) {
          this.setConnected(true)
        }

        const data = await response.json()

        // Process any updates
        if (data.updates && data.updates.length > 0) {
          console.log("📨 Received updates:", data.updates)

          for (const update of data.updates) {
            if (update.timestamp > this.lastUpdateTime) {
              this.lastUpdateTime = update.timestamp
              this.onUpdate(update)
            }
          }
        }

        // Update game state if provided
        if (data.gameState) {
          this.onUpdate({
            type: "gameState",
            roomCode: this.roomCode,
            playerId: "server",
            data: data.gameState,
            timestamp: Date.now(),
          })
        }
      } else {
        console.error("❌ Error checking for updates:", response.status)
        if (this.isInitialized) {
          this.setConnected(false)
        }
      }
    } catch (error) {
      console.error("❌ Error in polling:", error)
      if (this.isInitialized) {
        this.setConnected(false)
      }
    }
  }

  private async fetchGameState() {
    try {
      const response = await fetch(`/api/rooms/${this.roomCode}`)
      if (response.ok) {
        const data = await response.json()

        // Mark as initialized after successful game state fetch
        if (!this.isInitialized) {
          this.isInitialized = true
          this.setConnected(true)
          console.log("✅ Real-time connection initialized with game state")
        }

        this.onUpdate({
          type: "gameState",
          roomCode: this.roomCode,
          playerId: "server",
          data,
          timestamp: Date.now(),
        })
      }
    } catch (error) {
      console.error("❌ Error fetching game state:", error)
    }
  }

  async sendUpdate(update: Omit<GameUpdate, "roomCode" | "playerId" | "timestamp">) {
    try {
      const fullUpdate: GameUpdate = {
        ...update,
        roomCode: this.roomCode,
        playerId: this.playerId,
        playerName: this.playerName,
        timestamp: Date.now(),
      }

      console.log("📤 Sending update:", fullUpdate)

      const response = await fetch("/api/rooms/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fullUpdate),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      // Immediately check for updates after sending
      setTimeout(() => this.checkForUpdates(), 100)

      return true
    } catch (error) {
      console.error("❌ Error sending update:", error)
      toast({
        title: "⚠️ Update failed",
        description: "Failed to send update to server",
        variant: "destructive",
      })
      return false
    }
  }

  disconnect() {
    console.log("🔌 Disconnecting real-time connection")

    if (this.pollInterval) {
      clearInterval(this.pollInterval)
      this.pollInterval = null
    }

    this.setConnected(false)
    this.isInitialized = false
  }

  isConnectedStatus(): boolean {
    return this.isConnected
  }
}
