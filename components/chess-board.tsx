"use client"

import type { ChessPiece } from "@/lib/chess-logic"

interface ChessBoardProps {
  board: Record<string, ChessPiece | null>
  selectedSquare: string | null
  onSquareClick: (square: string) => void
  playerColor: "white" | "black"
  isMyTurn: boolean
}

const pieceSymbols: Record<string, string> = {
  "white-king": "♔",
  "white-queen": "♕",
  "white-rook": "♖",
  "white-bishop": "♗",
  "white-knight": "♘",
  "white-pawn": "♙",
  "black-king": "♚",
  "black-queen": "♛",
  "black-rook": "♜",
  "black-bishop": "♝",
  "black-knight": "♞",
  "black-pawn": "♟",
}

export default function ChessBoard({ board, selectedSquare, onSquareClick, playerColor, isMyTurn }: ChessBoardProps) {
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"]
  const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"]

  // Flip board for black player
  const displayFiles = playerColor === "black" ? [...files].reverse() : files
  const displayRanks = playerColor === "black" ? [...ranks].reverse() : ranks

  const getSquareColor = (file: string, rank: string) => {
    const fileIndex = files.indexOf(file)
    const rankIndex = Number.parseInt(rank)
    return (fileIndex + rankIndex) % 2 === 0 ? "bg-amber-100" : "bg-amber-800"
  }

  const isSquareSelected = (square: string) => selectedSquare === square

  const handleSquareClick = (square: string) => {
    console.log("Square clicked:", square, "isMyTurn:", isMyTurn)
    onSquareClick(square)
  }

  return (
    <div className="flex justify-center">
      <div className="inline-block bg-amber-900 p-4 rounded-lg shadow-2xl">
        <div className="grid grid-cols-8 gap-0 border-2 border-amber-900 rounded overflow-hidden">
          {displayRanks.map((rank) =>
            displayFiles.map((file) => {
              const square = `${file}${rank}`
              const piece = board[square]
              const isSelected = isSquareSelected(square)
              const squareColor = getSquareColor(file, rank)

              return (
                <button
                  key={square}
                  type="button"
                  className={`
                    w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 flex items-center justify-center
                    relative transition-all duration-200 hover:brightness-110 focus:outline-none
                    ${squareColor}
                    ${isSelected ? "ring-4 ring-blue-400 ring-inset" : ""}
                    ${!isMyTurn ? "cursor-not-allowed opacity-75" : "cursor-pointer hover:scale-105"}
                  `}
                  onClick={() => handleSquareClick(square)}
                  disabled={!isMyTurn}
                >
                  {/* Coordinate labels */}
                  {file === (playerColor === "black" ? "h" : "a") && (
                    <span className="absolute top-0.5 left-0.5 text-xs font-bold opacity-60 pointer-events-none">
                      {rank}
                    </span>
                  )}
                  {rank === (playerColor === "black" ? "8" : "1") && (
                    <span className="absolute bottom-0.5 right-0.5 text-xs font-bold opacity-60 pointer-events-none">
                      {file}
                    </span>
                  )}

                  {/* Chess piece */}
                  {piece && (
                    <span
                      className={`
                        text-2xl sm:text-3xl md:text-4xl select-none transition-transform duration-200 pointer-events-none
                        ${isSelected ? "scale-110" : ""}
                        ${piece.color === "white" ? "text-white drop-shadow-lg" : "text-gray-900"}
                      `}
                      style={{
                        filter:
                          piece.color === "white"
                            ? "drop-shadow(1px 1px 2px rgba(0,0,0,0.8))"
                            : "drop-shadow(1px 1px 2px rgba(255,255,255,0.3))",
                      }}
                    >
                      {pieceSymbols[`${piece.color}-${piece.type}`]}
                    </span>
                  )}

                  {/* Selection indicator */}
                  {isSelected && (
                    <div className="absolute inset-0 bg-blue-400 bg-opacity-30 rounded-sm animate-pulse pointer-events-none" />
                  )}

                  {/* Hover effect for valid squares */}
                  {isMyTurn && (
                    <div className="absolute inset-0 bg-white bg-opacity-0 hover:bg-opacity-10 transition-all duration-200 pointer-events-none" />
                  )}
                </button>
              )
            }),
          )}
        </div>
      </div>
    </div>
  )
}
