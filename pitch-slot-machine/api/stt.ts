import { LIMITS, STT_MODEL } from "../shared/judges.js"
import { allow, clientIp, jsonError } from "./limit.js"

export async function POST(request: Request) {
  if (!allow(clientIp(request), 12)) return jsonError("Too many transcripts. Wait a few minutes.", 429)
  const key = process.env.ELEVENLABS_API_KEY
  if (!key) return jsonError("ELEVENLABS_API_KEY is not set.", 503)
  const length = Number(request.headers.get("content-length") || 0)
  if (length > LIMITS.audioBytes) return jsonError("That recording is too long.", 413)
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return jsonError("Send audio as form data.", 400)
  }
  const file = form.get("file")
  if (!(file instanceof File)) return jsonError("Missing audio file.", 400)
  if (file.size > LIMITS.audioBytes) return jsonError("Keep the recording under a minute.", 413)
  const outbound = new FormData()
  outbound.set("model_id", STT_MODEL)
  outbound.set("file", file, file.name || "pitch.webm")
  const upstream = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": key },
    body: outbound,
  })
  if (!upstream.ok) return jsonError("ElevenLabs could not transcribe that.", upstream.status)
  const data = (await upstream.json()) as { text?: string }
  return Response.json({ text: String(data.text ?? "").slice(0, LIMITS.pitch) })
}
