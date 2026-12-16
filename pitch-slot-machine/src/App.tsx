import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { BarVisualizer } from "@/components/ui/bar-visualizer"
import { VoiceButton, type VoiceButtonState } from "@/components/ui/voice-button"
import { Conversation, ConversationContent, ConversationEmptyState } from "@/components/ui/conversation"
import { Message, MessageContent } from "@/components/ui/message"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { JUDGES, LIMITS } from "../shared/judges"
import { ideaFromSeed, randomSeed, type Idea } from "./idea"
import { primeAudio, speakJudge } from "./audio"

const Orb = lazy(() => import("@/components/ui/orb").then((mod) => ({ default: mod.Orb })))

type Stage = "home" | "idea" | "questions" | "answer" | "scores" | "result"
type Line = { judge: number; text: string }
type Score = { judge: number; score: number; verdict: string }

function readStart(): { stage: Stage; idea: Idea | null; scores: Score[] } {
  const params = new URLSearchParams(window.location.search)
  const name = params.get("n")
  const tagline = params.get("t")
  const seed = params.get("s")
  const scores = (params.get("j") ?? "")
    .split("-")
    .map((part) => Number(part))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 10)
  let idea: Idea | null = null
  if (name && tagline) idea = { name, tagline, seed: seed || "" }
  else if (seed) idea = ideaFromSeed(seed)
  if (idea && scores.length === 3) {
    return {
      stage: "result",
      idea,
      scores: scores.map((score, judge) => ({ judge, score, verdict: "" })),
    }
  }
  if (idea) return { stage: "idea", idea, scores: [] }
  return { stage: "home", idea: null, scores: [] }
}

function parseScore(text: string) {
  const match = text.match(/SCORE:\s*(\d{1,2})\s*$/)
  const score = match ? Math.max(0, Math.min(10, Number(match[1]))) : 5
  const verdict = text.replace(/\n?SCORE:\s*\d{1,2}\s*$/, "").trim()
  return { score, verdict }
}

async function readError(response: Response) {
  try {
    const data = (await response.json()) as { error?: string }
    return data.error || "Request failed."
  } catch {
    return "Request failed."
  }
}

async function streamText(response: Response, onChunk: (text: string) => void) {
  const reader = response.body?.getReader()
  if (!reader) return ""
  const decoder = new TextDecoder()
  let text = ""
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    text += decoder.decode(value, { stream: true })
    onChunk(text)
  }
  return text
}

export default function App() {
  const start = useMemo(readStart, [])
  const [stage, setStage] = useState<Stage>(start.stage)
  const [idea, setIdea] = useState<Idea | null>(start.idea)
  const [draftName, setDraftName] = useState(start.idea?.name ?? "")
  const [draftTagline, setDraftTagline] = useState(start.idea?.tagline ?? "")
  const [own, setOwn] = useState(false)
  const [dealing, setDealing] = useState(false)
  const [pitch, setPitch] = useState("")
  const [answer, setAnswer] = useState("")
  const [mic, setMic] = useState<VoiceButtonState>("idle")
  const [output, setOutput] = useState<"text" | "voice">("text")
  const [lines, setLines] = useState<Line[]>([])
  const [scores, setScores] = useState<Score[]>(start.scores)
  const [active, setActive] = useState<number | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const [busy, setBusy] = useState(false)
  const reduced = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  )
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const stopTimer = useRef(0)
  const canDictate = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia

  useEffect(() => {
    if (!idea) return
    const url = new URL(window.location.href)
    if (idea.seed) url.searchParams.set("s", idea.seed)
    url.searchParams.set("n", idea.name)
    url.searchParams.set("t", idea.tagline)
    if (scores.length === 3) url.searchParams.set("j", scores.map((item) => item.score).join("-"))
    history.replaceState(null, "", url)
  }, [idea, scores])

  async function deal() {
    const seed = randomSeed()
    const fallback = ideaFromSeed(seed)
    setIdea(fallback)
    setDraftName(fallback.name)
    setDraftTagline(fallback.tagline)
    setOwn(false)
    setStage("idea")
    setLines([])
    setScores([])
    setPitch("")
    setAnswer("")
    setDealing(true)
    try {
      const response = await fetch("/api/idea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seed, hintName: fallback.name, hintTagline: fallback.tagline }),
      })
      if (!response.ok) return
      const data = (await response.json()) as { name?: string; tagline?: string }
      if (!data.name || !data.tagline) return
      setIdea({ name: data.name, tagline: data.tagline, seed })
      setDraftName(data.name)
      setDraftTagline(data.tagline)
    } catch {
      toast.message("Using a dealt idea from the house deck.")
    } finally {
      setDealing(false)
    }
  }

  function useOwn() {
    setOwn(true)
    setIdea(null)
    setDraftName("")
    setDraftTagline("")
    setStage("idea")
    setLines([])
    setScores([])
  }

  function saveOwn() {
    const name = draftName.trim().slice(0, LIMITS.name)
    const tagline = draftTagline.trim().slice(0, LIMITS.tagline)
    if (!name || !tagline) {
      toast.error("Add a name and a one-line tagline.")
      return
    }
    setIdea({ name, tagline, seed: idea?.seed || "" })
    setOwn(false)
  }

  function stopRecording() {
    window.clearTimeout(stopTimer.current)
    recorder.current?.stop()
  }

  async function dictate() {
    if (mic === "recording") {
      stopRecording()
      return
    }
    if (!canDictate) {
      const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!Speech) {
        toast.error("This browser can't dictate. Type the pitch.")
        return
      }
      const recognition = new Speech()
      recognition.lang = "en-US"
      recognition.onresult = (event) => {
        const said = Array.from(event.results)
          .map((result) => result[0]?.transcript ?? "")
          .join(" ")
        setPitch(said.slice(0, LIMITS.pitch))
      }
      recognition.onerror = () => setMic("error")
      recognition.onend = () => setMic("success")
      setMic("recording")
      recognition.start()
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const media = new MediaRecorder(stream)
      chunks.current = []
      media.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data)
      }
      media.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        setMic("processing")
        const blob = new Blob(chunks.current, { type: media.mimeType || "audio/webm" })
        const form = new FormData()
        form.set("file", blob, "pitch.webm")
        try {
          const response = await fetch("/api/stt", { method: "POST", body: form })
          if (!response.ok) throw new Error(await readError(response))
          const data = (await response.json()) as { text?: string }
          setPitch((data.text || "").slice(0, LIMITS.pitch))
          setMic("success")
        } catch (error) {
          setMic("error")
          toast.error(error instanceof Error ? error.message : "Transcription failed.")
        }
      }
      recorder.current = media
      media.start()
      setMic("recording")
      stopTimer.current = window.setTimeout(() => media.stop(), LIMITS.audioSeconds * 1000)
    } catch {
      setMic("error")
      toast.error("The microphone is blocked. Type the pitch instead.")
    }
  }

  async function askJudges(phase: "questions" | "scores", spoken: boolean) {
    if (!idea) return
    setBusy(true)
    const prior: Line[] = []
    const nextScores: Score[] = []
    for (let judge = 0; judge < 3; judge += 1) {
      setActive(judge)
      setSpeaking(false)
      setStage(phase === "questions" ? "questions" : "scores")
      let text = ""
      const response = await fetch("/api/jury", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase,
          judge,
          name: idea.name,
          tagline: idea.tagline,
          pitch,
          answer,
          prior,
        }),
      })
      if (!response.ok) {
        toast.error(await readError(response))
        setBusy(false)
        setActive(null)
        return
      }
      text = await streamText(response, (chunk) => {
        const visible = phase === "scores" ? chunk.replace(/\n?SCORE:\s*\d{0,2}\s*$/, "") : chunk
        setLines([...prior, { judge, text: visible }])
      })
      if (phase === "scores") {
        const parsed = parseScore(text)
        nextScores.push({ judge, ...parsed })
        setScores([...nextScores])
        text = parsed.verdict
      }
      prior.push({ judge, text })
      setLines([...prior])
      if (spoken) {
        setSpeaking(true)
        await speakJudge(text, judge)
        setSpeaking(false)
      }
    }
    setActive(null)
    setBusy(false)
    if (phase === "questions") setStage("answer")
    else setStage("result")
  }

  const total = scores.reduce((sum, item) => sum + item.score, 0)
  const funded = total >= 21

  async function share() {
    if (!idea) return
    const url = window.location.href
    const notes = scores.map((item) => `${JUDGES[item.judge].name}: ${item.score}/10 ${item.verdict}`).join("\n")
    const text = `${idea.name} ${funded ? "was funded" : "was passed"} ${total}/30.\n${idea.tagline}\n${notes}`
    if (navigator.share) {
      try {
        await navigator.share({ title: idea.name, text, url })
        return
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return
      }
    }
    await navigator.clipboard.writeText(`${text}\n${url}`)
    toast.success("Link copied.")
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-4xl font-semibold tracking-tight">Pitch</h1>
        <p className="text-muted-foreground text-sm">
          Deal an absurd startup. Pitch it to three judges.
        </p>
      </header>

      {stage === "home" && (
        <div className="flex flex-col gap-3">
          <Button className="min-h-11" onClick={() => void deal()} disabled={dealing}>
            {dealing ? "Dealing" : "Deal me an idea"}
          </Button>
          <Button className="min-h-11" variant="outline" onClick={useOwn}>
            Type your own
          </Button>
        </div>
      )}

      {idea && stage !== "home" && (
        <Card>
          <CardHeader>
            <CardTitle>{idea.name}</CardTitle>
            <CardDescription>{idea.tagline}</CardDescription>
          </CardHeader>
          {stage === "idea" && (
            <CardFooter className="gap-2">
              <Button variant="outline" onClick={() => void deal()} disabled={dealing}>
                Reshuffle
              </Button>
              <Button variant="ghost" onClick={() => setOwn(true)}>
                Edit
              </Button>
            </CardFooter>
          )}
        </Card>
      )}

      {stage === "idea" && own && (
        <Card>
          <CardHeader>
            <CardTitle>Your idea</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Textarea
              aria-label="Startup name"
              value={draftName}
              maxLength={LIMITS.name}
              placeholder="Name"
              onChange={(event) => setDraftName(event.target.value)}
            />
            <Textarea
              aria-label="One-line tagline"
              value={draftTagline}
              maxLength={LIMITS.tagline}
              placeholder="One-line tagline"
              onChange={(event) => setDraftTagline(event.target.value)}
            />
          </CardContent>
          <CardFooter>
            <Button onClick={saveOwn}>Use this idea</Button>
          </CardFooter>
        </Card>
      )}

      {stage === "idea" && idea && !own && (
        <Card>
          <CardHeader>
            <CardTitle>Your pitch</CardTitle>
            <CardDescription>Say it, then edit the transcript before you send it.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Textarea
              aria-label="Your pitch"
              value={pitch}
              maxLength={LIMITS.pitch}
              placeholder="Thirty seconds. What is it, who wants it, why you."
              onChange={(event) => setPitch(event.target.value)}
            />
            <VoiceButton
              className="min-h-11 w-full"
              state={mic}
              label={mic === "recording" ? "Stop" : "Dictate"}
              aria-label={mic === "recording" ? "Stop dictation" : "Dictate your pitch"}
              onPress={() => void dictate()}
            />
            <ToggleGroup
              type="single"
              value={output}
              onValueChange={(value) => {
                if (value === "text" || value === "voice") setOutput(value)
              }}
              variant="outline"
            >
              <ToggleGroupItem value="text" className="min-h-11 flex-1">
                Text
              </ToggleGroupItem>
              <ToggleGroupItem value="voice" className="min-h-11 flex-1">
                Voice
              </ToggleGroupItem>
            </ToggleGroup>
          </CardContent>
          <CardFooter>
            <Button
              className="min-h-11"
              disabled={pitch.trim().length < 8 || busy}
              onClick={() => {
                primeAudio()
                void askJudges("questions", output === "voice")
              }}
            >
              Send to the jury
            </Button>
          </CardFooter>
        </Card>
      )}

      {stage === "result" && (
        <Card>
          <CardHeader>
            <Badge variant={funded ? "default" : "secondary"}>{funded ? "Funded" : "Passed"}</Badge>
            <CardTitle>{total}/30</CardTitle>
            <CardDescription>
              {funded ? "The jury wrote a check." : "The jury passed on this one."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {scores.map((item) => (
              <p key={item.judge} className="text-sm">
                {JUDGES[item.judge].name} · {item.score}/10
                {item.verdict ? ` · ${item.verdict}` : ""}
              </p>
            ))}
          </CardContent>
          <CardFooter className="gap-2">
            <Button className="min-h-11" onClick={() => void share()}>
              Share
            </Button>
            <Button className="min-h-11" variant="outline" onClick={() => void deal()}>
              Deal another
            </Button>
          </CardFooter>
        </Card>
      )}

      {(stage === "questions" || stage === "answer" || stage === "scores" || (stage === "result" && lines.length > 0)) && (
        <Card>
          <CardHeader>
            <CardTitle>The jury</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {!reduced && (
              <Suspense fallback={null}>
                <Orb
                  className="mx-auto h-40 w-full"
                  colors={["#171717", "#a3a3a3"]}
                  agentState={speaking ? "talking" : busy ? "thinking" : null}
                />
              </Suspense>
            )}
            {speaking && <BarVisualizer state="speaking" demo barCount={12} className="h-10" />}
            <Conversation className="h-auto max-h-80">
              <ConversationContent>
                {lines.length === 0 && <ConversationEmptyState title="The jury is listening." />}
                {lines.map((line) => (
                  <Message key={line.judge} from="assistant" className={active === line.judge ? "ring-ring rounded-lg ring-2" : undefined}>
                    <MessageContent>
                      <p className="text-sm font-medium">{JUDGES[line.judge].name}</p>
                      <p>{line.text || "…"}</p>
                    </MessageContent>
                  </Message>
                ))}
              </ConversationContent>
            </Conversation>
            {active !== null && (
              <p className="text-sm" aria-live="polite">
                {JUDGES[active].name} is {speaking ? "speaking" : "thinking"}.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {stage === "answer" && (
        <Card>
          <CardHeader>
            <CardTitle>Your answer</CardTitle>
            <CardDescription>One reply for all three questions.</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              aria-label="Your answer"
              value={answer}
              maxLength={LIMITS.answer}
              onChange={(event) => setAnswer(event.target.value)}
            />
          </CardContent>
          <CardFooter>
            <Button
              className="min-h-11"
              disabled={answer.trim().length < 2 || busy}
              onClick={() => {
                primeAudio()
                void askJudges("scores", output === "voice")
              }}
            >
              Hear the scores
            </Button>
          </CardFooter>
        </Card>
      )}

    </main>
  )
}

declare global {
  interface Window {
    SpeechRecognition?: new () => BrowserSpeech
    webkitSpeechRecognition?: new () => BrowserSpeech
  }
}

type BrowserSpeech = {
  lang: string
  start: () => void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}
