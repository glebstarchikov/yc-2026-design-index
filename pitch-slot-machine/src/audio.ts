import { JUDGES } from "../shared/judges"

const SILENT =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA="

let player: HTMLAudioElement | null = null
let audioContext: AudioContext | null = null
let analyser: AnalyserNode | null = null
let wired = false
const bins = new Uint8Array(256)

function wire(el: HTMLAudioElement) {
  if (wired) return
  const context = audioContext ?? new AudioContext()
  audioContext = context
  const source = context.createMediaElementSource(el)
  const node = context.createAnalyser()
  node.fftSize = 256
  source.connect(node)
  node.connect(context.destination)
  analyser = node
  wired = true
}

export function getOutputVolume() {
  if (!analyser) return 0
  analyser.getByteTimeDomainData(bins)
  let sum = 0
  for (let i = 0; i < bins.length; i += 1) {
    const sample = (bins[i] - 128) / 128
    sum += sample * sample
  }
  return Math.min(1, Math.sqrt(sum / bins.length) * 4)
}

export function primeAudio() {
  const el = player ?? new Audio()
  player = el
  audioContext = audioContext ?? new AudioContext()
  void audioContext.resume().catch(() => undefined)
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
    try {
      wire(el)
    } catch {
      /* the element can only be wired once */
    }
    void audioContext?.resume().catch(() => undefined)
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
