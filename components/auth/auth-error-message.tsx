"use client"

import { useState, useEffect } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"
import { isAuthConfigured } from "@/lib/auth-config"

export default function AuthErrorMessage() {
  const [showMessage, setShowMessage] = useState(false)

  useEffect(() => {
    // Only show the message if auth is not configured
    setShowMessage(!isAuthConfigured)
  }, [])

  if (!showMessage) {
    return null
  }

  return (
    <Alert className="mb-4 bg-yellow-500/10 border-yellow-500/30">
      <AlertCircle className="h-4 w-4 text-yellow-400" />
      <AlertTitle className="text-yellow-400">Authentication Not Configured</AlertTitle>
      <AlertDescription className="text-yellow-200">
        <p className="mb-2">
          The authentication system is not configured. You can continue using the app in guest mode.
        </p>
        <p className="text-xs text-yellow-300">
          Note: Guest mode doesn't save your game history or stats between sessions.
        </p>
      </AlertDescription>
    </Alert>
  )
}
