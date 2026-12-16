import { streamText } from "ai"
import { gateway } from "@ai-sdk/gateway"
import { GATEWAY_MODEL, JUDGES, LIMITS } from "../shared/judges.js"
import { allow, clientIp, jsonError } from "./limit.js"

type Prior = { judge: number; text: string }

export async function POST(request: Request) {
  if (!allow(clientIp(request), 24)) return jsonError("Too many judge calls. Wait a few minutes.", 429)
  let body: {
    phase?: string
    judge?: number
    name?: string
    tagline?: string
    pitch?: string
    answer?: string
    prior?: Prior[]
  }
  try {
    body = await request.json()
  } catch {
    return jsonError("Send JSON.", 400)
  }
  const phase = body.phase
  const judge = body.judge
  if (phase !== "questions" && phase !== "scores") return jsonError("Unknown round.", 400)
  if (judge !== 0 && judge !== 1 && judge !== 2) return jsonError("Unknown judge.", 400)
  const name = String(body.name ?? "").trim().slice(0, LIMITS.name)
  const tagline = String(body.tagline ?? "").trim().slice(0, LIMITS.tagline)
  const pitch = String(body.pitch ?? "").trim().slice(0, LIMITS.pitch)
  const answer = String(body.answer ?? "").trim().slice(0, LIMITS.answer)
  if (!name || !tagline || !pitch) return jsonError("Name, tagline, and pitch are required.", 400)
  if (phase === "scores" && !answer) return jsonError("Answer the questions before scores.", 400)
  const prior = Array.isArray(body.prior) ? body.prior.slice(0, 2) : []
  if (prior.length > judge) return jsonError("That is more than one round.", 400)
  const persona = JUDGES[judge]
  const heard = prior
    .filter((item) => item.judge === 0 || item.judge === 1 || item.judge === 2)
    .map((item) => `${JUDGES[item.judge].name}: ${String(item.text).slice(0, LIMITS.judgeText)}`)
    .join("\n")
  const task =
    phase === "questions"
      ? "React in 1 to 3 sentences, then ask exactly one tough question. Do not give a score."
      : "Give a one-line verdict. Then a last line exactly SCORE: N where N is an integer from 0 to 10. Nothing after it."
  try {
    const model = process.env.AI_GATEWAY_MODEL || GATEWAY_MODEL
    const result = streamText({
      model: gateway(model),
      system: `You are ${persona.name}. ${persona.brief} Speak in first person. Be funny, and react to the actual words the founder used. You may disagree with the other judges by name. ${task}`,
      prompt: `Startup: ${name}\nTagline: ${tagline}\nPitch: ${pitch}\n${answer ? `Answer: ${answer}\n` : ""}Other judges so far:\n${heard || "(none yet)"}`,
    })
    return result.toTextStreamResponse()
  } catch (error) {
    const message = error instanceof Error ? error.message : "The jury is offline."
    return jsonError(message, 503)
  }
}
