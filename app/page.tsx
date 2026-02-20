"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Wifi, Crown, User } from "lucide-react"
import ChessGame from "@/components/chess-game"
import LoginForm from "@/components/auth/login-form"
import SignupForm from "@/components/auth/signup-form"
import GuestLoginForm from "@/components/auth/guest-login-form"
import UserProfile from "@/components/user-profile"
import type { User as UserType } from "@/lib/auth"
import AuthErrorMessage from "@/components/auth/auth-error-message"
import { getGuestUser } from "@/lib/auth"
import { isAuthConfigured } from "@/lib/auth-config"

export default function HomePage() {
  const [gameMode, setGameMode] = useState<"menu" | "create" | "join" | "game" | "auth" | "profile" | "guest">("menu")
  const [authMode, setAuthMode] = useState<"login" | "signup">("login")
  const [roomCode, setRoomCode] = useState("")
  const [playerName, setPlayerName] = useState("")
  const [gameData, setGameData] = useState<any>(null)
  const [user, setUser] = useState<UserType | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = async () => {
    try {
      // First check for guest user
      const guestUser = getGuestUser()
      if (guestUser) {
        setUser(guestUser)
        setIsLoading(false)
        return
      }

      // If auth is not configured, don't try to fetch user
      if (!isAuthConfigured) {
        setIsLoading(false)
        return
      }

      const response = await fetch("/api/auth/me")
      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
      }
    } catch (error) {
      console.error("Error checking auth status:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const createRoom = async () => {
    if (!user) {
      setGameMode(isAuthConfigured ? "auth" : "guest")
      return
    }

    const response = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerName: user.name }),
    })

    const data = await response.json()
    setGameData(data)
    setGameMode("game")
  }

  const joinRoom = async () => {
    if (!user) {
      setGameMode(isAuthConfigured ? "auth" : "guest")
      return
    }

    if (!roomCode.trim() || roomCode.length !== 6) return

    const response = await fetch("/api/rooms/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomCode: roomCode.trim(), playerName: user.name }),
    })

    if (response.ok) {
      const data = await response.json()
      setGameData(data)
      setGameMode("game")
    }
  }

  const handleAuthSuccess = (userData: UserType) => {
    setUser(userData)
    setGameMode("menu")
  }

  const handleSignOut = () => {
    setUser(null)
    setGameMode("menu")
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  if (gameMode === "game" && gameData) {
    return <ChessGame gameData={gameData} />
  }

  if (gameMode === "profile" && user) {
    return <UserProfile user={user} onSignOut={handleSignOut} />
  }

  if (gameMode === "auth") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        {authMode === "login" ? (
          <LoginForm onSuccess={handleAuthSuccess} onSwitchToSignup={() => setAuthMode("signup")} />
        ) : (
          <SignupForm onSuccess={handleAuthSuccess} onSwitchToLogin={() => setAuthMode("login")} />
        )}
      </div>
    )
  }

  if (gameMode === "guest") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        <GuestLoginForm onSuccess={handleAuthSuccess} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {gameMode === "menu" && (
          <>
            <AuthErrorMessage />
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader className="text-center">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mb-4">
                  <Crown className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-white">Chess Master</CardTitle>
                <CardDescription className="text-gray-300">
                  Play chess with friends on the same WiFi network
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {user ? (
                  <>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm font-bold">{user.name.charAt(0).toUpperCase()}</span>
                        </div>
                        <div>
                          <span className="text-white font-medium">{user.name}</span>
                          {user.isGuest && (
                            <span className="ml-2 text-xs bg-yellow-500/20 text-yellow-300 px-2 py-0.5 rounded">
                              Guest
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        onClick={() => setGameMode("profile")}
                        size="sm"
                        variant="ghost"
                        className="text-gray-300 hover:text-white hover:bg-white/10"
                      >
                        <User className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="space-y-3">
                      <Button
                        onClick={() => setGameMode("create")}
                        className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 h-12 text-base font-semibold text-white shadow-lg"
                      >
                        <Users className="w-5 h-5 mr-2" />
                        Create New Game
                      </Button>

                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-white/20" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-slate-900 px-2 text-gray-400">Or</span>
                        </div>
                      </div>

                      <Button
                        onClick={() => setGameMode("join")}
                        variant="outline"
                        className="w-full border-2 border-white/40 text-white hover:bg-white/20 hover:border-white/60 h-12 text-base font-semibold bg-white/10 backdrop-blur-sm"
                      >
                        <Wifi className="w-5 h-5 mr-2" />
                        Join Existing Game
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    {isAuthConfigured ? (
                      <Button
                        onClick={() => setGameMode("auth")}
                        className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 h-12 text-base font-semibold text-white shadow-lg"
                      >
                        <User className="w-5 h-5 mr-2" />
                        Sign In to Play
                      </Button>
                    ) : (
                      <Button
                        onClick={() => setGameMode("guest")}
                        className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 h-12 text-base font-semibold text-white shadow-lg"
                      >
                        <User className="w-5 h-5 mr-2" />
                        Play as Guest
                      </Button>
                    )}
                    <p className="text-center text-sm text-gray-400">
                      {isAuthConfigured
                        ? "Create an account to track your games and compete with friends"
                        : "Enter your name to start playing without an account"}
                    </p>
                  </div>
                )}

                <div className="mt-6 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                  <p className="text-sm text-blue-200 text-center">
                    💡 <strong>How to play:</strong> One player creates a game, shares the room code, and the other
                    player joins using that code.
                  </p>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {gameMode === "create" && (
          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardHeader>
              <CardTitle className="text-white">Create Room</CardTitle>
              <CardDescription className="text-gray-300">Create a new game room for others to join</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={createRoom}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold shadow-lg"
              >
                Create Game Room
              </Button>
              <Button
                onClick={() => setGameMode("menu")}
                variant="outline"
                className="w-full border-2 border-white/40 text-white hover:bg-white/20 bg-white/10"
              >
                Back
              </Button>
            </CardContent>
          </Card>
        )}

        {gameMode === "join" && (
          <Card className="bg-white/10 backdrop-blur-md border-white/20">
            <CardHeader>
              <CardTitle className="text-white text-center">Join Game</CardTitle>
              <CardDescription className="text-gray-300 text-center">
                Enter the 6-character room code shared by your opponent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300">Room Code</label>
                <Input
                  placeholder="ABC123"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 text-center text-2xl font-mono tracking-widest h-14"
                  maxLength={6}
                />
                <p className="text-xs text-gray-400 text-center">Ask your opponent for their room code</p>
              </div>

              <Button
                onClick={joinRoom}
                disabled={!roomCode.trim() || roomCode.length !== 6}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 h-12 text-base font-semibold text-white shadow-lg"
              >
                Join Game Room
              </Button>

              <Button
                onClick={() => setGameMode("menu")}
                variant="outline"
                className="w-full border-2 border-white/40 text-white hover:bg-white/20 bg-white/10"
              >
                Back to Menu
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
