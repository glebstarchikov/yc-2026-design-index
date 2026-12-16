import { JUDGES } from "../shared/judges"

const SILENT =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA="

let player: HTMLAudioElement | null = null

export function primeAudio() {
  const el = player ?? new Audio()
  player = el
  el.src = SILENT
  void el.play().catch(() => undefined)
  try {
    window.speechSynthesis?.resume()
  } catch {
    /* speech synthesis is optional */
  }
}

export function playBlob(blob: Blob) {
  return new Promise<void>((resolve, reject) => {
    const el = player ?? new Audio()
    player = el
    const url = URL.createObjectURL(blob)
    el.onended = () => {
      URL.revokeObjectURL(url)
      resolve()
    }
    el.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("audio"))
    }
    el.src = url
    void el.play().catch(reject)
  })
}

export function speakFallback(text: string, judge: number) {
  const synth = window.speechSynthesis
  if (!synth) return Promise.resolve()
  const voice = JUDGES[judge].synth
  return new Promise<void>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.pitch = voice.pitch
    utterance.rate = voice.rate
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    synth.speak(utterance)
  })
}

export async function speakJudge(text: string, judge: number) {
  const spoken = text.replace(/SCORE:\s*\d{1,2}\s*$/, "").trim()
  if (!spoken) return
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voiceId: JUDGES[judge].voiceId, text: spoken }),
    })
    if (!response.ok) throw new Error("tts")
    await playBlob(await response.blob())
  } catch {
    await speakFallback(spoken, judge)
  }
}
