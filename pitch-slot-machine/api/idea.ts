import { generateText } from "ai"
import { gateway } from "@ai-sdk/gateway"
import { GATEWAY_MODEL, LIMITS } from "../shared/judges.js"
import { allow, clientIp, jsonError } from "./limit.js"

export async function POST(request: Request) {
  if (!allow(clientIp(request), 20)) return jsonError("Too many ideas. Wait a few minutes.", 429)
  let body: { seed?: string; hintName?: string; hintTagline?: string }
  try {
    body = await request.json()
  } catch {
    return jsonError("Send JSON.", 400)
  }
  const seed = String(body.seed ?? "").slice(0, 40)
  const hintName = String(body.hintName ?? "").slice(0, LIMITS.name)
  const hintTagline = String(body.hintTagline ?? "").slice(0, LIMITS.tagline)
  try {
    const model = process.env.AI_GATEWAY_MODEL || GATEWAY_MODEL
    const { text } = await generateText({
      model: gateway(model),
      system:
        "You invent one absurd but pitchable startup. Reply with JSON only: {\"name\":\"\",\"tagline\":\"\"}. name is 1 to 3 words. tagline is one sentence under 140 characters. No markdown.",
      prompt: `Seed ${seed || "none"}. A dull version would be named ${hintName || "something"} and say ${hintTagline || "a generic line"}. Write a funnier one.`,
    })
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return jsonError("The model did not return an idea.", 502)
    const parsed = JSON.parse(match[0]) as { name?: string; tagline?: string }
    const name = String(parsed.name ?? "").trim().slice(0, LIMITS.name)
    const tagline = String(parsed.tagline ?? "").trim().slice(0, LIMITS.tagline)
    if (!name || !tagline) return jsonError("The model returned an empty idea.", 502)
    return Response.json({ name, tagline })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Idea request failed."
    return jsonError(message, 503)
  }
}
