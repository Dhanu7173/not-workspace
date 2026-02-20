"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { User, Crown } from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import { createGuestUser } from "@/lib/auth"

interface GuestLoginFormProps {
  onSuccess: (user: any) => void
}

export default function GuestLoginForm({ onSuccess }: GuestLoginFormProps) {
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      if (!name.trim()) {
        toast({
          title: "Name required",
          description: "Please enter your name to continue",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      // Create a guest user
      const guestUser = createGuestUser(name.trim())

      toast({
        title: "Welcome!",
        description: "You're playing as a guest. Your progress won't be saved.",
      })

      onSuccess(guestUser)
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      })
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md bg-white/10 backdrop-blur-md border-white/20">
      <CardHeader className="text-center">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mb-4">
          <Crown className="w-8 h-8 text-white" />
        </div>
        <CardTitle className="text-2xl font-bold text-white">Play as Guest</CardTitle>
        <CardDescription className="text-gray-300">Enter your name to start playing without an account</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-white">
              Your Name
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold"
          >
            {isLoading ? "Starting..." : "Start Playing"}
          </Button>
        </form>

        <div className="text-center">
          <p className="text-sm text-gray-400">Playing as a guest means your game history and stats won't be saved.</p>
        </div>
      </CardContent>
    </Card>
  )
}
