import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { provider, apiKey } = await request.json()

    console.log("[v0] Testing connection for provider:", provider)

    if (provider === "together") {
      const response = await fetch("https://api.together.xyz/v1/models", {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      })

      console.log("[v0] Together API test response status:", response.status)

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Together API test successful, models found:", data.length || 0)
        return NextResponse.json({ success: true, message: "Together.ai connection successful" })
      } else {
        const errorText = await response.text()
        console.error("[v0] Together API test failed:", errorText)
        return NextResponse.json(
          {
            success: false,
            error: `Together.ai API error: ${response.status} - ${errorText}`,
          },
          { status: 400 },
        )
      }
    } else if (provider === "novita") {
      const response = await fetch("https://api.novita.ai/v3/openai/models", {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      })

      console.log("[v0] Novita API test response status:", response.status)

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Novita API test successful")
        return NextResponse.json({ success: true, message: "Novita.ai connection successful" })
      } else {
        const errorText = await response.text()
        console.error("[v0] Novita API test failed:", errorText)
        return NextResponse.json(
          {
            success: false,
            error: `Novita.ai API error: ${response.status} - ${errorText}`,
          },
          { status: 400 },
        )
      }
    }

    return NextResponse.json({ success: false, error: "Invalid provider" }, { status: 400 })
  } catch (error) {
    console.error("[v0] Connection test error:", error)
    return NextResponse.json(
      {
        success: false,
        error: `Connection test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    )
  }
}
