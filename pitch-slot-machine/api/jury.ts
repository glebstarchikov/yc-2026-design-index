import { streamText } from "ai"
import { gateway } from "@ai-sdk/gateway"
import { GATEWAY_MODEL, JUDGES, LIMITS } from "../shared/judges.js"
import { allow, clientIp, jsonError } from "./limit.js"

type Prior = { judge: number; text: string }

function sentences(text: string, max: number) {
  const parts = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean)
  return parts.slice(0, max).join(" ")
}

function shapeJudgeText(raw: string, phase: "questions" | "scores") {
  const text = raw.replace(/\s+/g, " ").trim()
  if (phase === "questions") {
    const body = sentences(text, 3)
    return body.length > 420 ? body.slice(0, 420).replace(/\s+\S*$/, "") : body
  }
  const scoreMatch = text.match(/SCORE:\s*(\d{1,2})/)
  const score = scoreMatch ? Math.max(0, Math.min(10, Number(scoreMatch[1]))) : 5
  const prose = text.replace(/SCORE:\s*\d{1,2}.*/, "").trim()
  let body = sentences(prose, 2)
  if (body.length > 320) body = body.slice(0, 320).replace(/\s+\S*$/, "")
  return `${body}\nSCORE: ${score}`
}

export async function POST(request: Request) {
  if (!allow(clientIp(request), 24)) return jsonError("Too many judge calls. Wait a few minutes.", 429)
  let body: {
    phase?: string
    judge?: number
    name?: string
    tagline?: string
    pitch?: string
    answer?: string
    problem?: string
    customer?: string
    twist?: string
    model?: string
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
  const problem = String(body.problem ?? "").trim().slice(0, LIMITS.problem)
  const customer = String(body.customer ?? "").trim().slice(0, LIMITS.customer)
  const twist = String(body.twist ?? "").trim().slice(0, LIMITS.twist)
  const business = String(body.model ?? "").trim().slice(0, LIMITS.model)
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
      ? "At most two short sentences, then one short question. Under 40 words. Do not give a score."
      : "Exactly two short sentences, under 40 words. Then a final line that is only SCORE: N, where N is an integer from 0 to 10. Do not write anything after that line."
  try {
    const model = process.env.AI_GATEWAY_MODEL || GATEWAY_MODEL
    const result = streamText({
      model: gateway(model),
      providerOptions: { openai: { reasoningEffort: "low" } },
      system: `You are ${persona.name}. ${persona.brief} Speak in first person. Be funny, and react to the actual words the founder used. You may disagree with the other judges by name. ${task}`,
      prompt: `Startup: ${name}\nTagline: ${tagline}\nProblem: ${problem || "(not stated)"}\nCustomer: ${customer || "(not stated)"}\nTwist: ${twist || "(not stated)"}\nBusiness model: ${business || "(not stated)"}\nPitch: ${pitch}\n${answer ? `Answer: ${answer}\n` : ""}Other judges so far:\n${heard || "(none yet)"}`,
    })
    let raw = ""
    for await (const chunk of result.textStream) raw += chunk
    if (!raw.trim()) return jsonError("The jury came back empty. Try again.", 503)
    return new Response(shapeJudgeText(raw, phase), {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "The jury is offline."
    return jsonError(message, 503)
  }
}
