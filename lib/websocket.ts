"use client"

import { toast } from "@/components/ui/use-toast"

export interface GameUpdate {
  type: "move" | "join" | "leave" | "reset" | "gameState"
  roomCode: string
  playerId: string
  playerName?: string
  data?: any
}

export class GameWebSocket {
  private ws: WebSocket | null = null
  private roomCode: string
  private playerId: string
  private playerName: string
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000
  private onUpdate: (update: GameUpdate) => void
  private onConnectionChange: (connected: boolean) => void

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
    try {
      // Use the current domain for WebSocket connection
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
      const wsUrl = `${protocol}//${window.location.host}/api/ws?roomCode=${this.roomCode}&playerId=${this.playerId}&playerName=${encodeURIComponent(this.playerName)}`

      console.log("🔌 Connecting to WebSocket:", wsUrl)
      this.ws = new WebSocket(wsUrl)

      this.ws.onopen = () => {
        console.log("✅ WebSocket connected")
        this.reconnectAttempts = 0
        this.onConnectionChange(true)
        toast({
          title: "🔗 Connected",
          description: "Real-time updates are active",
        })
      }

      this.ws.onmessage = (event) => {
        try {
          const update: GameUpdate = JSON.parse(event.data)
          console.log("📨 WebSocket message received:", update)
          this.onUpdate(update)
        } catch (error) {
          console.error("❌ Error parsing WebSocket message:", error)
        }
      }

      this.ws.onclose = (event) => {
        console.log("🔌 WebSocket closed:", event.code, event.reason)
        this.onConnectionChange(false)

        if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++
          console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`)

          setTimeout(() => {
            this.connect()
          }, this.reconnectDelay * this.reconnectAttempts)
        } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          toast({
            title: "⚠️ Connection lost",
            description: "Unable to reconnect. Please refresh the page.",
            variant: "destructive",
          })
        }
      }

      this.ws.onerror = (error) => {
        console.error("❌ WebSocket error:", error)
        this.onConnectionChange(false)
      }
    } catch (error) {
      console.error("❌ Error creating WebSocket:", error)
      this.onConnectionChange(false)
    }
  }

  sendUpdate(update: Omit<GameUpdate, "roomCode" | "playerId">) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const fullUpdate: GameUpdate = {
        ...update,
        roomCode: this.roomCode,
        playerId: this.playerId,
        playerName: this.playerName,
      }
      console.log("📤 Sending WebSocket update:", fullUpdate)
      this.ws.send(JSON.stringify(fullUpdate))
    } else {
      console.error("❌ WebSocket not connected, cannot send update")
      toast({
        title: "⚠️ Connection error",
        description: "Cannot send move - connection lost",
        variant: "destructive",
      })
    }
  }

  disconnect() {
    if (this.ws) {
      console.log("🔌 Disconnecting WebSocket")
      this.ws.close(1000, "Client disconnect")
      this.ws = null
    }
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }
}
