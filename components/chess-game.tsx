"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Crown, Users, Copy, Check, RotateCcw, Wifi, RefreshCw } from "lucide-react"
import ChessBoard from "@/components/chess-board"
import { initialBoard, isValidMove, makeMove, isInCheck, isCheckmate, isStalemate } from "@/lib/chess-logic"
import { toast } from "@/components/ui/use-toast"
import { RealtimeConnection, type GameUpdate } from "@/lib/realtime"

interface ChessGameProps {
  gameData: {
    roomCode: string
    playerId: string
    playerColor: "white" | "black"
    playerName: string
  }
}

export default function ChessGame({ gameData }: ChessGameProps) {
  const [board, setBoard] = useState(initialBoard)
  const [currentTurn, setCurrentTurn] = useState<"white" | "black">("white")
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null)
  const [gameStatus, setGameStatus] = useState<"waiting" | "playing" | "checkmate" | "stalemate" | "check">("waiting")
  const [opponent, setOpponent] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [moveHistory, setMoveHistory] = useState<string[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(true) // Start with loading state
  const [connectionInitialized, setConnectionInitialized] = useState(false)

  const realtimeRef = useRef<RealtimeConnection | null>(null)

  // Handle real-time updates
  const handleRealtimeUpdate = useCallback(
    (update: GameUpdate) => {
      console.log("🔄 Real-time update received:", update)

      switch (update.type) {
        case "move":
          if (update.data && update.playerId !== gameData.playerId) {
            setBoard(update.data.board)
            setCurrentTurn(update.data.currentTurn)
            setGameStatus(update.data.gameStatus)
            setMoveHistory(update.data.moveHistory || [])

            toast({
              title: "🔄 Opponent moved",
              description: `${update.data.from} → ${update.data.to}`,
            })
          }
          break

        case "join":
          if (update.playerId !== gameData.playerId && update.playerName) {
            setOpponent(update.playerName)
            setGameStatus("playing")
            toast({
              title: "🎉 Opponent joined!",
              description: `${update.playerName} has joined the game.`,
            })
          }
          break

        case "leave":
          if (update.playerId !== gameData.playerId) {
            setOpponent(null)
            setGameStatus("waiting")
            toast({
              title: "👋 Opponent left",
              description: `${update.playerName} has left the game.`,
              variant: "destructive",
            })
          }
          break

        case "reset":
          setBoard(initialBoard)
          setCurrentTurn("white")
          setGameStatus(opponent ? "playing" : "waiting")
          setMoveHistory([])
          setSelectedSquare(null)
          toast({
            title: "🔄 Game reset",
            description: "Starting a new game",
          })
          break

        case "gameState":
          if (update.data) {
            setBoard(update.data.board || initialBoard)
            setCurrentTurn(update.data.currentTurn || "white")
            setGameStatus(update.data.gameStatus || "waiting")
            setMoveHistory(update.data.moveHistory || [])

            // Set opponent info
            const opponentPlayer = update.data.players?.find((p: any) => p.id !== gameData.playerId)
            if (opponentPlayer) {
              setOpponent(opponentPlayer.name)
            }

            // Mark as loaded after receiving initial game state
            setIsLoading(false)
          }
          break
      }
    },
    [gameData.playerId, opponent],
  )

  // Handle connection status changes
  const handleConnectionChange = useCallback(
    (connected: boolean) => {
      setIsConnected(connected)

      // Mark connection as initialized on first connection
      if (connected && !connectionInitialized) {
        setConnectionInitialized(true)
        toast({
          title: "🔗 Connected",
          description: "Real-time updates are active",
        })
      }
    },
    [connectionInitialized],
  )

  // Set up real-time connection
  useEffect(() => {
    console.log("🔌 Setting up real-time connection")

    realtimeRef.current = new RealtimeConnection(
      gameData.roomCode,
      gameData.playerId,
      gameData.playerName,
      handleRealtimeUpdate,
      handleConnectionChange,
    )

    realtimeRef.current.connect()

    return () => {
      console.log("🔌 Cleaning up real-time connection")
      realtimeRef.current?.disconnect()
    }
  }, [gameData.roomCode, gameData.playerId, gameData.playerName, handleRealtimeUpdate, handleConnectionChange])

  const copyRoomCode = async () => {
    await navigator.clipboard.writeText(gameData.roomCode)
    setCopied(true)
    toast({
      title: "📋 Room code copied!",
      description: "Share this code with your opponent",
    })
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSquareClick = async (square: string) => {
    console.log("🎯 Square clicked:", {
      square,
      gameStatus,
      currentTurn,
      playerColor: gameData.playerColor,
      selectedSquare,
    })

    // Check if it's the player's turn and game is active
    if (gameStatus !== "playing" && gameStatus !== "check") {
      console.log("⏸️ Game not in playing state:", gameStatus)
      toast({
        title: "Game not active",
        description: gameStatus === "waiting" ? "Waiting for opponent to join" : `Game is ${gameStatus}`,
      })
      return
    }

    if (currentTurn !== gameData.playerColor) {
      console.log("⏳ Not player's turn:", currentTurn, "vs", gameData.playerColor)
      toast({
        title: "Not your turn",
        description: `It's ${currentTurn}'s turn to move`,
      })
      return
    }

    // If clicking the same square, deselect it
    if (selectedSquare === square) {
      console.log("🔄 Deselecting square:", square)
      setSelectedSquare(null)
      return
    }

    // If we have a selected square and clicking a different square, try to make a move
    if (selectedSquare && selectedSquare !== square) {
      console.log("🚀 Attempting move from", selectedSquare, "to", square)

      // Use the chess logic to validate the move
      if (isValidMove(board, selectedSquare, square, currentTurn)) {
        console.log("✅ Valid move detected")

        const newBoard = makeMove(board, selectedSquare, square)
        const nextTurn = currentTurn === "white" ? "black" : "white"

        // Check game status after move
        let newStatus: typeof gameStatus = "playing"
        if (isInCheck(newBoard, nextTurn)) {
          console.log("⚠️ Check detected!")
          newStatus = isCheckmate(newBoard, nextTurn) ? "checkmate" : "check"
        } else if (isStalemate(newBoard, nextTurn)) {
          newStatus = "stalemate"
        }

        const moveNotation = `${selectedSquare}-${square}`
        const newMoveHistory = [...moveHistory, moveNotation]

        // Update local state immediately for responsive UI
        setBoard(newBoard)
        setCurrentTurn(nextTurn)
        setGameStatus(newStatus)
        setMoveHistory(newMoveHistory)
        setSelectedSquare(null)

        // Send move via real-time connection
        const success = await realtimeRef.current?.sendUpdate({
          type: "move",
          data: {
            from: selectedSquare,
            to: square,
            board: newBoard,
            currentTurn: nextTurn,
            gameStatus: newStatus,
            moveHistory: newMoveHistory,
          },
        })

        if (success) {
          console.log("✅ Move sent successfully")
          toast({
            title: "✅ Move made",
            description: `${selectedSquare} → ${square}`,
          })
        } else {
          console.error("❌ Failed to send move")
          // Revert optimistic update
          setBoard(board)
          setCurrentTurn(currentTurn)
          setGameStatus(gameStatus)
          setMoveHistory(moveHistory)
          setSelectedSquare(selectedSquare)
        }
      } else {
        console.log("❌ Invalid move")
        // If the clicked square has a piece of the current player's color, select it
        const clickedPiece = board[square]
        if (clickedPiece && clickedPiece.color === gameData.playerColor) {
          console.log("🎯 Selecting new piece:", square)
          setSelectedSquare(square)
        } else {
          console.log("🚫 Deselecting - invalid target")
          setSelectedSquare(null)

          // Check if the player is in check
          if (isInCheck(board, currentTurn)) {
            toast({
              title: "Invalid move",
              description: "You must move out of check",
              variant: "destructive",
            })
          } else {
            toast({
              title: "Invalid move",
              description: "That move is not allowed",
              variant: "destructive",
            })
          }
        }
      }
    } else {
      // No square selected, try to select this square if it has a piece of the current player's color
      const piece = board[square]
      if (piece && piece.color === gameData.playerColor) {
        console.log("🎯 Selecting piece:", square, piece)
        setSelectedSquare(square)
        toast({
          title: "Piece selected",
          description: `Selected ${piece.color} ${piece.type} at ${square}`,
        })
      } else {
        console.log("🚫 Cannot select square:", square, piece)
        toast({
          title: "Cannot select",
          description: piece ? "That's not your piece" : "No piece on that square",
          variant: "destructive",
        })
      }
    }
  }

  const resetGame = async () => {
    const success = await realtimeRef.current?.sendUpdate({
      type: "reset",
      data: {},
    })

    if (!success) {
      toast({
        title: "❌ Reset failed",
        description: "Failed to reset game",
        variant: "destructive",
      })
    }
  }

  const refreshGameState = () => {
    setIsLoading(true)
    realtimeRef.current?.disconnect()
    realtimeRef.current?.connect()
    toast({
      title: "🔄 Refreshing game",
      description: "Reconnecting to get latest state",
    })
  }

  const getStatusMessage = () => {
    if (gameStatus === "waiting") return "Waiting for opponent..."
    if (gameStatus === "checkmate") {
      const winner = currentTurn === "white" ? "Black" : "White"
      return `Checkmate! ${winner} wins!`
    }
    if (gameStatus === "stalemate") return "Stalemate! Game is a draw."
    if (gameStatus === "check") return `${currentTurn === "white" ? "White" : "Black"} is in check!`
    return `${currentTurn === "white" ? "White" : "Black"}'s turn`
  }

  const isMyTurn = currentTurn === gameData.playerColor && (gameStatus === "playing" || gameStatus === "check")

  // Show loading state while initializing
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mb-4 mx-auto">
              <Crown className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Loading Game...</h2>
            <p className="text-gray-300">Connecting to room {gameData.roomCode}</p>
            <div className="mt-4">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin mx-auto" />
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <Card className="mb-4 bg-white/10 backdrop-blur-md border-white/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                  <Crown className="w-5 h-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-white text-lg">Chess Master</CardTitle>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Users className="w-4 h-4" />
                    <span>Room Code:</span>
                    <Badge className="bg-blue-600 text-white font-mono text-base px-3 py-1">{gameData.roomCode}</Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={copyRoomCode}
                      className="h-8 px-2 text-gray-300 hover:text-white hover:bg-white/20 transition-colors"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                    <div className="flex items-center gap-1">
                      <Wifi className={`w-4 h-4 ${isConnected ? "text-green-400" : "text-red-400"}`} />
                      <span className={`text-xs ${isConnected ? "text-green-400" : "text-red-400"}`}>
                        {isConnected ? "Live" : "Offline"}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={refreshGameState}
                      disabled={isLoading}
                      className="h-8 px-2 text-gray-300 hover:text-white hover:bg-white/20 transition-colors"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={isMyTurn ? "default" : "secondary"}
                  className={`${
                    isMyTurn
                      ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white animate-pulse"
                      : "bg-gradient-to-r from-blue-500 to-purple-600 text-white"
                  }`}
                >
                  You: {gameData.playerColor} {isMyTurn ? "(Your turn)" : ""}
                </Badge>
                {opponent && (
                  <Badge variant="outline" className="border-white/20 text-white">
                    vs {opponent}
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Add waiting message when no opponent */}
        {!opponent && (
          <div className="mb-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-200">
              <Users className="w-5 h-5" />
              <div>
                <p className="font-semibold">Waiting for opponent...</p>
                <p className="text-sm text-yellow-300">
                  Share room code{" "}
                  <strong className="font-mono bg-yellow-500/20 px-2 py-1 rounded">{gameData.roomCode}</strong> with
                  your friend to start playing!
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-4 gap-4">
          {/* Chess Board */}
          <div className="lg:col-span-3">
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardContent className="p-4">
                <div className="text-center mb-4">
                  <Badge
                    variant={
                      gameStatus === "checkmate" ? "destructive" : gameStatus === "check" ? "default" : "secondary"
                    }
                    className="text-sm px-3 py-1"
                  >
                    {getStatusMessage()}
                  </Badge>
                </div>
                <ChessBoard
                  board={board}
                  selectedSquare={selectedSquare}
                  onSquareClick={handleSquareClick}
                  playerColor={gameData.playerColor}
                  isMyTurn={isMyTurn}
                />

                {/* Real-time status indicator */}
                <div className="mt-4 text-xs text-center">
                  <span className={`inline-flex items-center gap-1 ${isConnected ? "text-green-400" : "text-red-400"}`}>
                    <div
                      className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-400 animate-pulse" : "bg-red-400"}`}
                    />
                    {isConnected ? "Real-time polling active" : "Connection lost"}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Game Info */}
          <div className="space-y-4">
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader>
                <CardTitle className="text-white text-sm">Game Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm text-gray-300">
                  <div className="flex justify-between">
                    <span>Your Color:</span>
                    <Badge variant="outline" className="border-white/20 text-white capitalize">
                      {gameData.playerColor}
                    </Badge>
                  </div>
                </div>
                {opponent ? (
                  <div className="text-sm text-gray-300">
                    <div className="flex justify-between">
                      <span>Opponent:</span>
                      <span className="text-white">{opponent}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-gray-300">
                    <div className="flex justify-between">
                      <span>Opponent:</span>
                      <span className="text-yellow-300">Waiting...</span>
                    </div>
                  </div>
                )}
                <div className="text-sm text-gray-300">
                  <div className="flex justify-between">
                    <span>Turn:</span>
                    <Badge variant={isMyTurn ? "default" : "secondary"} className="capitalize">
                      {currentTurn}
                    </Badge>
                  </div>
                </div>
                {gameStatus === "check" && (
                  <div className="text-sm text-red-300">
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <span className="font-bold">CHECK!</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {(gameStatus === "checkmate" || gameStatus === "stalemate") && (
              <Button
                onClick={resetGame}
                disabled={isLoading || !isConnected}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold shadow-lg"
              >
                <RotateCcw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                New Game
              </Button>
            )}

            {/* Move History */}
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader>
                <CardTitle className="text-white text-sm">Move History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {moveHistory.length === 0 ? (
                    <p className="text-gray-400 text-sm">No moves yet</p>
                  ) : (
                    moveHistory.map((move, index) => (
                      <div key={index} className="text-sm text-gray-300 font-mono">
                        {Math.floor(index / 2) + 1}. {move}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
