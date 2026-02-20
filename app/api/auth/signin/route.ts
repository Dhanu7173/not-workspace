import { type NextRequest, NextResponse } from "next/server"
import { signInUser } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Missing email or password" }, { status: 400 })
    }

    const { user, error } = await signInUser(email, password)

    if (error) {
      return NextResponse.json({ error }, { status: 400 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error("Error in signin:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
