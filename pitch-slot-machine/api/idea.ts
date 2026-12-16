import { generateText } from "ai"
import { gateway } from "@ai-sdk/gateway"
import { GATEWAY_MODEL, LIMITS } from "../shared/judges.js"
import { allow, clientIp, jsonError } from "./limit.js"

type IdeaBody = {
  name?: string
  tagline?: string
  problem?: string
  customer?: string
  twist?: string
  model?: string
  angles?: unknown
}

function clip(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max)
}

export async function POST(request: Request) {
  if (!allow(clientIp(request), 20)) return jsonError("Too many ideas. Wait a few minutes.", 429)
  let body: { seed?: string; hintName?: string; hintTagline?: string; mode?: string }
  try {
    body = await request.json()
  } catch {
    return jsonError("Send JSON.", 400)
  }
  const seed = String(body.seed ?? "").slice(0, 40)
  const hintName = clip(body.hintName, LIMITS.name)
  const hintTagline = clip(body.hintTagline, LIMITS.tagline)
  const enrich = body.mode === "enrich"
  try {
    const model = process.env.AI_GATEWAY_MODEL || GATEWAY_MODEL
    const { text } = await generateText({
      model: gateway(model),
      providerOptions: { openai: { reasoningEffort: "low" } },
      system:
        'You invent one absurd but pitchable startup. Reply with JSON only, no markdown: {"name":"","tagline":"","problem":"","customer":"","twist":"","model":"","angles":["","",""]}. name is 1 to 3 words. tagline is one sentence under 140 characters. problem, customer, twist, and model are each one short sentence. angles is 2 or 3 short ways to open the pitch. Be specific and funny.',
      prompt: enrich
        ? `Keep this name and this tagline exactly: ${hintName || "Untitled"} / ${hintTagline || "A startup."}. Invent the problem, the customer, the twist, the business model, and the angles so they belong to that company.`
        : `Seed ${seed || "none"}. A dull version would be named ${hintName || "something"} and say ${hintTagline || "a generic line"}. Write a funnier company and fill every field.`,
    })
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return jsonError("The model did not return an idea.", 502)
    const parsed = JSON.parse(match[0]) as IdeaBody
    const name = enrich ? hintName : clip(parsed.name, LIMITS.name)
    const tagline = enrich ? hintTagline : clip(parsed.tagline, LIMITS.tagline)
    const angles = Array.isArray(parsed.angles)
      ? parsed.angles.map((item) => clip(item, LIMITS.angle)).filter(Boolean).slice(0, 3)
      : []
    if (!name || !tagline) return jsonError("The model returned an empty idea.", 502)
    if (angles.length < 2) return jsonError("The model returned an incomplete idea.", 502)
    return Response.json({
      name,
      tagline,
      problem: clip(parsed.problem, LIMITS.problem),
      customer: clip(parsed.customer, LIMITS.customer),
      twist: clip(parsed.twist, LIMITS.twist),
      model: clip(parsed.model, LIMITS.model),
      angles,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Idea request failed."
    return jsonError(message, 503)
  }
}
