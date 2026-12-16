import { JUDGES, LIMITS, TTS_MODEL } from "../shared/judges.js"
import { allow, clientIp, jsonError } from "./limit.js"

const VOICES = new Set(JUDGES.map((judge) => judge.voiceId))

export async function POST(request: Request) {
  if (!allow(clientIp(request), 40)) return jsonError("Too many voice requests. Wait a few minutes.", 429)
  const key = process.env.ELEVENLABS_API_KEY
  if (!key) return jsonError("ELEVENLABS_API_KEY is not set.", 503)
  let body: { voiceId?: string; text?: string }
  try {
    body = await request.json()
  } catch {
    return jsonError("Send JSON.", 400)
  }
  const voiceId = String(body.voiceId ?? "")
  const text = String(body.text ?? "").trim().slice(0, LIMITS.judgeText)
  if (!VOICES.has(voiceId as never)) return jsonError("Unknown voice.", 400)
  if (!text) return jsonError("Nothing to speak.", 400)
  const upstream = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({ text, model_id: TTS_MODEL }),
  })
  if (!upstream.ok || !upstream.body) {
    return jsonError("ElevenLabs could not speak that line.", upstream.status || 502)
  }
  return new Response(upstream.body, {
    headers: { "Content-Type": upstream.headers.get("Content-Type") || "audio/mpeg" },
  })
}
