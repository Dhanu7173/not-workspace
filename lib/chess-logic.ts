export interface ChessPiece {
  type: "king" | "queen" | "rook" | "bishop" | "knight" | "pawn"
  color: "white" | "black"
}

export type ChessBoard = Record<string, ChessPiece | null>

export const initialBoard: ChessBoard = {
  // White pieces
  a1: { type: "rook", color: "white" },
  b1: { type: "knight", color: "white" },
  c1: { type: "bishop", color: "white" },
  d1: { type: "queen", color: "white" },
  e1: { type: "king", color: "white" },
  f1: { type: "bishop", color: "white" },
  g1: { type: "knight", color: "white" },
  h1: { type: "rook", color: "white" },
  a2: { type: "pawn", color: "white" },
  b2: { type: "pawn", color: "white" },
  c2: { type: "pawn", color: "white" },
  d2: { type: "pawn", color: "white" },
  e2: { type: "pawn", color: "white" },
  f2: { type: "pawn", color: "white" },
  g2: { type: "pawn", color: "white" },
  h2: { type: "pawn", color: "white" },

  // Black pieces
  a8: { type: "rook", color: "black" },
  b8: { type: "knight", color: "black" },
  c8: { type: "bishop", color: "black" },
  d8: { type: "queen", color: "black" },
  e8: { type: "king", color: "black" },
  f8: { type: "bishop", color: "black" },
  g8: { type: "knight", color: "black" },
  h8: { type: "rook", color: "black" },
  a7: { type: "pawn", color: "black" },
  b7: { type: "pawn", color: "black" },
  c7: { type: "pawn", color: "black" },
  d7: { type: "pawn", color: "black" },
  e7: { type: "pawn", color: "black" },
  f7: { type: "pawn", color: "black" },
  g7: { type: "pawn", color: "black" },
  h7: { type: "pawn", color: "black" },
}

// Initialize empty squares
const files = ["a", "b", "c", "d", "e", "f", "g", "h"]
const ranks = ["1", "2", "3", "4", "5", "6", "7", "8"]

files.forEach((file) => {
  ranks.forEach((rank) => {
    const square = `${file}${rank}`
    if (!(square in initialBoard)) {
      initialBoard[square] = null
    }
  })
})

// Helper functions
export function parseSquare(square: string): [number, number] {
  const file = square.charCodeAt(0) - 97 // 'a' = 0, 'b' = 1, etc.
  const rank = Number.parseInt(square[1]) - 1 // '1' = 0, '2' = 1, etc.
  return [file, rank]
}

export function squareToString(file: number, rank: number): string {
  return String.fromCharCode(97 + file) + (rank + 1)
}

export function makeMove(board: ChessBoard, from: string, to: string): ChessBoard {
  const newBoard = { ...board }
  newBoard[to] = newBoard[from]
  newBoard[from] = null
  return newBoard
}

export function findKing(board: ChessBoard, color: "white" | "black"): string | null {
  for (const [square, piece] of Object.entries(board)) {
    if (piece && piece.type === "king" && piece.color === color) {
      return square
    }
  }
  return null
}

// Check if a square is under attack by any opponent piece
export function isSquareAttacked(board: ChessBoard, square: string, attackerColor: "white" | "black"): boolean {
  const [targetFile, targetRank] = parseSquare(square)

  // Check for attacks from each opponent piece
  for (const [pieceSquare, piece] of Object.entries(board)) {
    if (!piece || piece.color !== attackerColor) continue

    const [pieceFile, pieceRank] = parseSquare(pieceSquare)

    // Check based on piece type
    switch (piece.type) {
      case "pawn": {
        // Pawns attack diagonally
        const direction = attackerColor === "white" ? 1 : -1
        if (pieceRank + direction === targetRank && (pieceFile + 1 === targetFile || pieceFile - 1 === targetFile)) {
          return true
        }
        break
      }
      case "knight": {
        const fileDiff = Math.abs(pieceFile - targetFile)
        const rankDiff = Math.abs(pieceRank - targetRank)
        if ((fileDiff === 1 && rankDiff === 2) || (fileDiff === 2 && rankDiff === 1)) {
          return true
        }
        break
      }
      case "bishop": {
        const fileDiff = Math.abs(pieceFile - targetFile)
        const rankDiff = Math.abs(pieceRank - targetRank)
        if (fileDiff === rankDiff) {
          // Check if path is clear
          const fileStep = targetFile > pieceFile ? 1 : -1
          const rankStep = targetRank > pieceRank ? 1 : -1
          let currentFile = pieceFile + fileStep
          let currentRank = pieceRank + rankStep
          let pathClear = true

          while (currentFile !== targetFile && currentRank !== targetRank) {
            if (board[squareToString(currentFile, currentRank)]) {
              pathClear = false
              break
            }
            currentFile += fileStep
            currentRank += rankStep
          }

          if (pathClear) return true
        }
        break
      }
      case "rook": {
        if (pieceFile === targetFile || pieceRank === targetRank) {
          // Check if path is clear
          const fileStep = pieceFile === targetFile ? 0 : targetFile > pieceFile ? 1 : -1
          const rankStep = pieceRank === targetRank ? 0 : targetRank > pieceRank ? 1 : -1
          let currentFile = pieceFile + fileStep
          let currentRank = pieceRank + rankStep
          let pathClear = true

          while (currentFile !== targetFile || currentRank !== targetRank) {
            if (board[squareToString(currentFile, currentRank)]) {
              pathClear = false
              break
            }
            currentFile += fileStep
            currentRank += rankStep
          }

          if (pathClear) return true
        }
        break
      }
      case "queen": {
        // Queen combines rook and bishop movement
        const fileDiff = Math.abs(pieceFile - targetFile)
        const rankDiff = Math.abs(pieceRank - targetRank)

        // Check if it's a valid queen move (straight or diagonal)
        if (pieceFile === targetFile || pieceRank === targetRank || fileDiff === rankDiff) {
          // Check if path is clear
          const fileStep = pieceFile === targetFile ? 0 : targetFile > pieceFile ? 1 : -1
          const rankStep = pieceRank === targetRank ? 0 : targetRank > pieceRank ? 1 : -1
          let currentFile = pieceFile + fileStep
          let currentRank = pieceRank + rankStep
          let pathClear = true

          while (currentFile !== targetFile || currentRank !== targetRank) {
            if (board[squareToString(currentFile, currentRank)]) {
              pathClear = false
              break
            }
            currentFile += fileStep
            currentRank += rankStep
          }

          if (pathClear) return true
        }
        break
      }
      case "king": {
        // King attacks adjacent squares
        const fileDiff = Math.abs(pieceFile - targetFile)
        const rankDiff = Math.abs(pieceRank - targetRank)
        if (fileDiff <= 1 && rankDiff <= 1) {
          return true
        }
        break
      }
    }
  }

  return false
}

// Check if a player is in check
export function isInCheck(board: ChessBoard, color: "white" | "black"): boolean {
  const kingSquare = findKing(board, color)
  if (!kingSquare) return false

  const opponentColor = color === "white" ? "black" : "white"
  return isSquareAttacked(board, kingSquare, opponentColor)
}

// Check if a move is valid (considering check)
export function isValidMove(board: ChessBoard, from: string, to: string, currentPlayer: "white" | "black"): boolean {
  // Check if the piece belongs to the current player
  const piece = board[from]
  if (!piece || piece.color !== currentPlayer) return false

  // Check if the target square has a friendly piece
  const targetPiece = board[to]
  if (targetPiece && targetPiece.color === currentPlayer) return false

  // Check if the move is valid for the piece type
  const [fromFile, fromRank] = parseSquare(from)
  const [toFile, toRank] = parseSquare(to)

  let isValidPieceMove = false

  switch (piece.type) {
    case "pawn": {
      const direction = currentPlayer === "white" ? 1 : -1
      const startRank = currentPlayer === "white" ? 1 : 6

      // Forward move
      if (fromFile === toFile) {
        if (toRank === fromRank + direction) {
          isValidPieceMove = !board[to]
        } else if (fromRank === startRank && toRank === fromRank + 2 * direction) {
          const middleSquare = squareToString(fromFile, fromRank + direction)
          isValidPieceMove = !board[to] && !board[middleSquare]
        }
      }
      // Diagonal capture
      else if (Math.abs(fromFile - toFile) === 1 && toRank === fromRank + direction) {
        isValidPieceMove = !!board[to]
      }
      break
    }
    case "knight": {
      const fileDiff = Math.abs(fromFile - toFile)
      const rankDiff = Math.abs(fromRank - toRank)
      isValidPieceMove = (fileDiff === 1 && rankDiff === 2) || (fileDiff === 2 && rankDiff === 1)
      break
    }
    case "bishop": {
      const fileDiff = Math.abs(fromFile - toFile)
      const rankDiff = Math.abs(fromRank - toRank)

      if (fileDiff === rankDiff) {
        // Check if path is clear
        const fileStep = toFile > fromFile ? 1 : -1
        const rankStep = toRank > fromRank ? 1 : -1
        let currentFile = fromFile + fileStep
        let currentRank = fromRank + rankStep
        isValidPieceMove = true

        while (currentFile !== toFile && currentRank !== toRank) {
          if (board[squareToString(currentFile, currentRank)]) {
            isValidPieceMove = false
            break
          }
          currentFile += fileStep
          currentRank += rankStep
        }
      }
      break
    }
    case "rook": {
      if (fromFile === toFile || fromRank === toRank) {
        // Check if path is clear
        const fileStep = fromFile === toFile ? 0 : toFile > fromFile ? 1 : -1
        const rankStep = fromRank === toRank ? 0 : toRank > fromRank ? 1 : -1
        let currentFile = fromFile + fileStep
        let currentRank = fromRank + rankStep
        isValidPieceMove = true

        while (currentFile !== toFile || currentRank !== toRank) {
          if (board[squareToString(currentFile, currentRank)]) {
            isValidPieceMove = false
            break
          }
          currentFile += fileStep
          currentRank += rankStep
        }
      }
      break
    }
    case "queen": {
      const fileDiff = Math.abs(fromFile - toFile)
      const rankDiff = Math.abs(fromRank - toRank)

      // Queen combines rook and bishop movement
      if (fromFile === toFile || fromRank === toRank || fileDiff === rankDiff) {
        // Check if path is clear
        const fileStep = fromFile === toFile ? 0 : toFile > fromFile ? 1 : -1
        const rankStep = fromRank === toRank ? 0 : toRank > fromRank ? 1 : -1
        let currentFile = fromFile + fileStep
        let currentRank = fromRank + rankStep
        isValidPieceMove = true

        while (currentFile !== toFile || currentRank !== toRank) {
          if (board[squareToString(currentFile, currentRank)]) {
            isValidPieceMove = false
            break
          }
          currentFile += fileStep
          currentRank += rankStep
        }
      }
      break
    }
    case "king": {
      const fileDiff = Math.abs(fromFile - toFile)
      const rankDiff = Math.abs(fromRank - toRank)
      isValidPieceMove = fileDiff <= 1 && rankDiff <= 1
      break
    }
  }

  if (!isValidPieceMove) return false

  // Check if the move would leave the king in check
  const testBoard = makeMove(board, from, to)
  return !isInCheck(testBoard, currentPlayer)
}

// Get all valid moves for a player
export function getAllValidMoves(board: ChessBoard, color: "white" | "black"): Array<{ from: string; to: string }> {
  const moves: Array<{ from: string; to: string }> = []

  // Check all possible moves
  for (const [from, piece] of Object.entries(board)) {
    if (!piece || piece.color !== color) continue

    for (const to of Object.keys(board)) {
      if (from !== to && isValidMove(board, from, to, color)) {
        moves.push({ from, to })
      }
    }
  }

  return moves
}

// Check if a player is in checkmate
export function isCheckmate(board: ChessBoard, color: "white" | "black"): boolean {
  if (!isInCheck(board, color)) return false
  return getAllValidMoves(board, color).length === 0
}

// Check if a player is in stalemate
export function isStalemate(board: ChessBoard, color: "white" | "black"): boolean {
  if (isInCheck(board, color)) return false
  return getAllValidMoves(board, color).length === 0
}
