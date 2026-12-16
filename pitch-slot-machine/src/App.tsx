import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { VoiceButton, type VoiceButtonState } from "@/components/ui/voice-button"
import { Conversation, ConversationContent, ConversationEmptyState } from "@/components/ui/conversation"
import { Message, MessageContent } from "@/components/ui/message"
import { ShimmeringText } from "@/components/ui/shimmering-text"
import { Button, buttonVariants } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { JUDGES, LIMITS } from "../shared/judges"
import { ideaFromSeed, randomSeed, typedIdea, type Idea } from "./idea"
import { getOutputVolume, primeAudio, speakJudge } from "./audio"

const Orb = lazy(() => import("@/components/ui/orb").then((mod) => ({ default: mod.Orb })))

const PALETTES: [string, string][] = [
  ["#DDD6FE", "#7C3AED"],
  ["#FDBA74", "#C2410C"],
  ["#A5F3FC", "#0E7490"],
]

const STEPS = ["The idea", "Questions", "Answer", "Verdict"] as const
const STORE = "pitch-idea-v2"

type Stage = "home" | "idea" | "questions" | "answer" | "scores" | "result"
type Line = { judge: number; text: string }
type Score = { judge: number; score: number; verdict: string }
type IdeaPayload = Partial<Pick<Idea, "name" | "tagline" | "problem" | "customer" | "twist" | "model" | "angles">>

function stepIndex(stage: Stage) {
  if (stage === "questions") return 1
  if (stage === "answer") return 2
  if (stage === "scores" || stage === "result") return 3
  return 0
}

function loadStored(name: string) {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORE) || "") as Idea
    if (parsed?.name === name && parsed.problem && Array.isArray(parsed.angles)) return parsed
  } catch {
    /* a missing draft is fine */
  }
  return null
}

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
  if (name && tagline) {
    const dealt = seed ? ideaFromSeed(seed) : null
    const stored = loadStored(name)
    if (stored) idea = { ...stored, name, tagline }
    else if (dealt && dealt.name === name) idea = { ...dealt, tagline }
    else idea = typedIdea(name, tagline, seed || "")
  } else if (seed) idea = ideaFromSeed(seed)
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

async function streamBody(response: Response, onChunk: (text: string) => void) {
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

function clipField(value: unknown, max: number, fallback: string) {
  const text = String(value ?? "").trim().slice(0, max)
  return text || fallback
}

function applyPayload(fallback: Idea, data: IdeaPayload, lockCopy: boolean): Idea {
  const angles = Array.isArray(data.angles)
    ? data.angles.map((item) => String(item).trim().slice(0, LIMITS.angle)).filter(Boolean).slice(0, 3)
    : []
  return {
    ...fallback,
    name: lockCopy ? fallback.name : clipField(data.name, LIMITS.name, fallback.name),
    tagline: lockCopy ? fallback.tagline : clipField(data.tagline, LIMITS.tagline, fallback.tagline),
    problem: clipField(data.problem, LIMITS.problem, fallback.problem),
    customer: clipField(data.customer, LIMITS.customer, fallback.customer),
    twist: clipField(data.twist, LIMITS.twist, fallback.twist),
    model: clipField(data.model, LIMITS.model, fallback.model),
    angles: angles.length >= 2 ? angles : fallback.angles,
  }
}

function persona(brief: string) {
  return brief.split(". ")[0]
}

function Facts({ idea, split = true }: { idea: Idea; split?: boolean }) {
  const rows = [
    ["Problem", idea.problem],
    ["Who it's for", idea.customer],
    ["The twist", idea.twist],
    ["How it makes money", idea.model],
  ]
  return (
    <dl className={cn("grid gap-x-8 gap-y-5", split && "sm:grid-cols-2")}>
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-base text-pretty">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function RoundRail({ stage }: { stage: Stage }) {
  const current = stepIndex(stage)
  return (
    <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Round">
      {STEPS.map((label, index) => (
        <li key={label} className={index === current ? "text-foreground" : "text-muted-foreground"} aria-current={index === current ? "step" : undefined}>
          {label}
        </li>
      ))}
    </ol>
  )
}

function JudgeOrbs({
  active,
  speaking,
  listening,
  large,
}: {
  active: number | null
  speaking: boolean
  listening: boolean
  large?: boolean
}) {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-3 gap-3 md:gap-8">
          {JUDGES.map((judge) => (
            <Skeleton key={judge.id} className={cn("w-full rounded-full", large ? "h-28 md:h-64" : "h-24 md:h-48")} />
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-3 items-end gap-3 md:gap-8">
        {JUDGES.map((judge, index) => {
          const on = active === index
          const state = listening ? "listening" : on && speaking ? "talking" : on ? "thinking" : null
          return (
            <div key={judge.id} className={cn("flex min-w-0 flex-col items-center gap-2 transition-opacity duration-300", active !== null && !on && "opacity-40")}>
              <Orb
                className={cn("w-full", on || large ? "h-28 md:h-64" : "h-20 md:h-44")}
                colors={PALETTES[index]}
                agentState={state}
                seed={index + 1}
                getOutputVolume={on && speaking ? getOutputVolume : undefined}
              />
              <p className="text-center text-sm font-medium md:text-base">{judge.name}</p>
              <p className="text-center text-sm text-muted-foreground">{judge.role}</p>
              <p className="hidden text-center text-sm text-pretty text-muted-foreground md:block">{persona(judge.brief)}</p>
            </div>
          )
        })}
      </div>
    </Suspense>
  )
}

export default function App() {
  const start = useMemo(readStart, [])
  const [stage, setStage] = useState<Stage>(start.stage)
  const [idea, setIdea] = useState<Idea | null>(start.idea)
  const [draftName, setDraftName] = useState("")
  const [draftTagline, setDraftTagline] = useState("")
  const [own, setOwn] = useState(false)
  const [companyOpen, setCompanyOpen] = useState(false)
  const [dealing, setDealing] = useState(false)
  const [pitch, setPitch] = useState("")
  const [answer, setAnswer] = useState("")
  const [mic, setMic] = useState<VoiceButtonState>("idle")
  const [output, setOutput] = useState<"text" | "voice">("text")
  const [lines, setLines] = useState<Line[]>([])
  const [questions, setQuestions] = useState<Line[]>([])
  const [failed, setFailed] = useState(false)
  const [scores, setScores] = useState<Score[]>(start.scores)
  const [active, setActive] = useState<number | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const reduced = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, [])
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const stopTimer = useRef(0)
  const celebrated = useRef(false)
  const canDictate = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia
  const onStage = stage === "questions" || stage === "answer" || stage === "scores"

  useEffect(() => {
    if (!idea) return
    sessionStorage.setItem(STORE, JSON.stringify(idea))
    const url = new URL(window.location.href)
    if (idea.seed) url.searchParams.set("s", idea.seed)
    url.searchParams.set("n", idea.name)
    url.searchParams.set("t", idea.tagline)
    if (scores.length === 3) url.searchParams.set("j", scores.map((item) => item.score).join("-"))
    else url.searchParams.delete("j")
    history.replaceState(null, "", url)
  }, [idea, scores])

  useEffect(() => {
    if (stage !== "result" || scores.reduce((sum, item) => sum + item.score, 0) < 21 || reduced || celebrated.current) return
    celebrated.current = true
    void import("canvas-confetti").then(({ default: confetti }) => {
      void confetti({
        particleCount: 90,
        spread: 72,
        origin: { y: 0.28 },
        colors: ["#DDD6FE", "#FDBA74", "#A5F3FC", "#FAFAFA"],
        disableForReducedMotion: true,
      })
    })
  }, [stage, scores, reduced])

  async function enrich(fallback: Idea, mode: "deal" | "enrich") {
    setDealing(true)
    try {
      const response = await fetch("/api/idea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seed: fallback.seed,
          hintName: fallback.name,
          hintTagline: fallback.tagline,
          mode,
        }),
      })
      if (!response.ok) return
      const data = (await response.json()) as IdeaPayload
      if (mode === "deal" && (!data.name || !data.tagline)) return
      setIdea(applyPayload(fallback, data, mode === "enrich"))
    } catch {
      toast.message("Using a dealt idea from the house deck.")
    } finally {
      setDealing(false)
    }
  }

  function deal() {
    const seed = randomSeed()
    const fallback = ideaFromSeed(seed)
    celebrated.current = false
    setIdea(fallback)
    setOwn(false)
    setStage("idea")
    setLines([])
    setQuestions([])
    setScores([])
    setPitch("")
    setAnswer("")
    setActive(null)
    setFailed(false)
    void enrich(fallback, "deal")
  }

  function useOwn() {
    setOwn(true)
    setDraftName("")
    setDraftTagline("")
    setStage("idea")
    setLines([])
    setQuestions([])
    setScores([])
    setPitch("")
    setAnswer("")
    setFailed(false)
  }

  function saveOwn() {
    const name = draftName.trim().slice(0, LIMITS.name)
    const tagline = draftTagline.trim().slice(0, LIMITS.tagline)
    if (!name || !tagline) {
      toast.error("Add a name and a one-line pitch.")
      return
    }
    const seed = randomSeed()
    const fallback = typedIdea(name, tagline, seed)
    setIdea(fallback)
    setOwn(false)
    void enrich(fallback, "enrich")
  }

  function stopRecording() {
    window.clearTimeout(stopTimer.current)
    recorder.current?.stop()
  }

  function writeSpeech(said: string) {
    if (stage === "answer") setAnswer(said.slice(0, LIMITS.answer))
    else setPitch(said.slice(0, LIMITS.pitch))
  }

  async function dictate() {
    if (mic === "recording") {
      stopRecording()
      return
    }
    if (!canDictate) {
      const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!Speech) {
        toast.error("This browser can't dictate. Type instead.")
        return
      }
      const recognition = new Speech()
      recognition.lang = "en-US"
      recognition.onresult = (event) => {
        const said = Array.from(event.results)
          .map((result) => result[0]?.transcript ?? "")
          .join(" ")
        writeSpeech(said)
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
          writeSpeech(data.text || "")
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
      toast.error("The microphone is blocked. Type instead.")
    }
  }

  async function askJudges(phase: "questions" | "scores", spoken: boolean) {
    if (!idea) return
    setBusy(true)
    setFailed(false)
    const prior: Line[] = []
    const nextScores: Score[] = []
    for (let judge = 0; judge < 3; judge += 1) {
      setActive(judge)
      setSpeaking(false)
      setStreaming(true)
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
          problem: idea.problem,
          customer: idea.customer,
          twist: idea.twist,
          model: idea.model,
          pitch,
          answer,
          prior,
        }),
      })
      if (!response.ok) {
        toast.error(await readError(response))
        setBusy(false)
        setStreaming(false)
        setFailed(true)
        setActive(null)
        return
      }
      text = await streamBody(response, (chunk) => {
        const visible = phase === "scores" ? chunk.replace(/\n?SCORE:\s*\d{0,2}\s*$/, "") : chunk
        setLines([...prior, { judge, text: visible }])
      })
      setStreaming(false)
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
    if (phase === "questions") {
      setQuestions(prior)
      setStage("answer")
    } else setStage("result")
  }

  const total = scores.reduce((sum, item) => sum + item.score, 0)
  const funded = total >= 21
  const roundTitle =
    stage === "questions"
      ? `${active != null ? JUDGES[active].name : "The jury"} · question ${(active ?? 0) + 1} of 3`
      : stage === "answer"
        ? "Your answer, one for all three"
        : stage === "scores"
          ? `${active != null ? JUDGES[active].name : "The jury"} · score ${(active ?? 0) + 1} of 3`
          : "Verdict"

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

  function addAngle(angle: string) {
    setPitch((current) => {
      const next = current.trim() ? `${current.trim()} ${angle}` : angle
      return next.slice(0, LIMITS.pitch)
    })
  }

  const speechLabel = mic === "recording" ? "Stop and transcribe" : stage === "answer" ? "Speak your answer" : "Speak your pitch"

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[90rem] flex-col px-4 py-6 md:px-10 md:py-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Pitch</h1>
          <p className="mt-2 text-base text-pretty text-muted-foreground">Deal an absurd company, defend it, and take the score.</p>
        </div>
        {stage !== "home" && <RoundRail stage={stage} />}
      </header>

      {stage === "home" && (
        <section className="mt-12 grid flex-1 items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div>
            <h2 className="max-w-xl text-4xl font-semibold tracking-tight text-balance md:text-6xl">Three judges. One company you did not choose.</h2>
            <p className="mt-4 max-w-lg text-lg text-pretty text-muted-foreground">Deal a startup or bring your own. Pitch it. Answer one round. Then they fund you or pass.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button className="h-11 px-5" onClick={deal} disabled={dealing}>
                Deal me an idea
              </Button>
              <Button className="h-11 px-5" variant="outline" onClick={useOwn}>
                Type your own
              </Button>
            </div>
          </div>
          <JudgeOrbs active={null} speaking={false} listening={false} />
        </section>
      )}

      {stage === "idea" && own && (
        <section className="mt-10 grid flex-1 gap-8 lg:grid-cols-2">
          <div className="max-w-xl">
            <h2 className="text-4xl font-semibold tracking-tight text-balance">Bring your own company.</h2>
            <p className="mt-3 text-base text-pretty text-muted-foreground">Name it and give it one sentence. The rest of the brief fills in around your words.</p>
          </div>
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              saveOwn()
            }}
          >
            <Textarea aria-label="Startup name" value={draftName} maxLength={LIMITS.name} placeholder="Name" className="min-h-16 text-base" onChange={(event) => setDraftName(event.target.value)} />
            <Textarea aria-label="One-line pitch" value={draftTagline} maxLength={LIMITS.tagline} placeholder="One-line pitch" className="min-h-24 text-base" onChange={(event) => setDraftTagline(event.target.value)} />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" className="h-11 px-5">
                Use this idea
              </Button>
              <Button type="button" variant="outline" className="h-11 px-5" onClick={deal}>
                Deal one instead
              </Button>
            </div>
          </form>
        </section>
      )}

      {stage === "idea" && idea && !own && (
        <section className="mt-10 grid flex-1 items-start gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
          <div>
            <h2 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance md:text-5xl">
              {dealing ? <ShimmeringText text={idea.name} /> : idea.name}
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-pretty">{idea.tagline}</p>
            <div className="mt-8">
              <Facts idea={idea} />
            </div>
            <div className="mt-8 flex max-w-2xl flex-col gap-2">
              <p className="text-sm text-muted-foreground">Ways into the pitch</p>
              {idea.angles.map((angle) => (
                <Button key={angle} type="button" variant="outline" className="h-auto justify-start px-3 py-2 text-left whitespace-normal" onClick={() => addAngle(angle)}>
                  {angle}
                </Button>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="outline" className="h-11 px-4" onClick={deal} disabled={dealing}>
                {dealing ? "Reshuffling" : "Reshuffle"}
              </Button>
              <Button variant="ghost" className="h-11 px-4" onClick={() => setOwn(true)}>
                Type your own
              </Button>
            </div>
          </div>
          <Composer
            label="Your pitch"
            help="The judges hear this, then each asks one question."
            value={pitch}
            placeholder="What it is, who wants it, and why the twist is the product."
            maxLength={LIMITS.pitch}
            speechLabel={speechLabel}
            mic={mic}
            output={output}
            sendLabel="Send to the jury"
            disabled={pitch.trim().length < 8 || busy || dealing}
            onChange={setPitch}
            onDictate={() => void dictate()}
            onOutput={setOutput}
            onSend={() => {
              primeAudio()
              void askJudges("questions", output === "voice")
            }}
          />
        </section>
      )}

      {onStage && idea && (
        <section className="mt-8 grid flex-1 items-start gap-10 lg:grid-cols-[22rem_1fr]">
          <aside className="min-w-0 lg:sticky lg:top-6 lg:border-r lg:border-border lg:pr-8">
            <p className="text-2xl font-semibold tracking-tight text-balance">{idea.name}</p>
            <p className="mt-2 text-sm text-pretty text-muted-foreground">{idea.tagline}</p>
            <div className="mt-5 hidden lg:block">
              <Facts idea={idea} split={false} />
            </div>
            <Collapsible open={companyOpen} onOpenChange={setCompanyOpen} className="mt-4 lg:hidden">
              <CollapsibleTrigger className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full")}>
                {companyOpen ? "Hide the company" : "Show the company"}
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-4">
                <Facts idea={idea} split={false} />
              </CollapsibleContent>
            </Collapsible>
          </aside>
          <div className="flex min-w-0 flex-col gap-6">
            <h2 className="text-2xl font-semibold tracking-tight text-balance" aria-live="polite">
              {roundTitle}
            </h2>
            <JudgeOrbs active={active} speaking={speaking} listening={mic === "recording"} />
            <div>
              <Conversation className="mt-3 max-h-[28rem]">
                <ConversationContent className="px-0">
                  {pitch && (
                    <Message from="user">
                      <MessageContent>
                        <p className="font-medium">You</p>
                        <p className="text-pretty">{pitch}</p>
                      </MessageContent>
                    </Message>
                  )}
                  {lines.length === 0 && questions.length === 0 && !pitch && (
                    <ConversationEmptyState title="The jury is about to speak." description="" />
                  )}
                  {stage !== "questions" &&
                    questions.map((line) => (
                      <Message key={`q-${line.judge}`} from="assistant">
                        <MessageContent variant="flat">
                          <p className="font-medium">{JUDGES[line.judge].name}</p>
                          <p className="text-pretty">{line.text}</p>
                        </MessageContent>
                      </Message>
                    ))}
                  {(stage === "questions" || stage === "scores") && lines.map((line) => {
                    const live = streaming && active === line.judge
                    return (
                      <Message key={`${line.judge}-${stage}`} from="assistant">
                        <MessageContent variant="flat">
                          <p className="font-medium">{JUDGES[line.judge].name}</p>
                          {live ? <ShimmeringText text={line.text || "Listening to the pitch."} /> : <p className="text-pretty">{line.text}</p>}
                        </MessageContent>
                      </Message>
                    )
                  })}
                  {stage !== "questions" && answer && (
                    <Message from="user">
                      <MessageContent>
                        <p className="font-medium">Your answer</p>
                        <p className="text-pretty">{answer}</p>
                      </MessageContent>
                    </Message>
                  )}
                </ConversationContent>
              </Conversation>
            </div>
            {stage === "answer" && (
              <Composer
                label="Your answer"
                help="One reply covers all three questions."
                value={answer}
                placeholder="Answer the room, not a slide."
                maxLength={LIMITS.answer}
                speechLabel={speechLabel}
                mic={mic}
                output={output}
                sendLabel="Hear the scores"
                disabled={answer.trim().length < 2 || busy}
                onChange={setAnswer}
                onDictate={() => void dictate()}
                onOutput={setOutput}
                onSend={() => {
                  primeAudio()
                  void askJudges("scores", output === "voice")
                }}
              />
            )}
            {failed && !busy && (stage === "questions" || stage === "scores") && (
              <Button
                className="h-11 self-start px-5"
                onClick={() => {
                  primeAudio()
                  void askJudges(stage === "scores" ? "scores" : "questions", output === "voice")
                }}
              >
                Try the jury again
              </Button>
            )}
          </div>
        </section>
      )}

      {stage === "result" && idea && (
        <section className="mt-10 flex flex-1 flex-col">
          <p className="text-lg text-pretty text-muted-foreground">{idea.name}</p>
          <h2 className="mt-2 text-6xl font-semibold tracking-tight text-balance md:text-8xl">{funded ? "Funded" : "Passed"}</h2>
          <p className="mt-3 text-2xl">{total} out of 30</p>
          <p className="mt-2 max-w-xl text-base text-pretty text-muted-foreground">
            {funded ? "The room wrote a check." : "The room passed. The link still tells the story."}
          </p>
          <div className="mt-10 grid grid-cols-3 items-start gap-3 md:gap-10">
            {scores.map((item) => (
              <div key={item.judge} className="flex min-w-0 flex-col items-center gap-3 text-center">
                <Suspense fallback={<Skeleton className="h-24 w-full rounded-full md:h-56" />}>
                  <Orb className="h-24 w-full md:h-56" colors={PALETTES[item.judge]} agentState={null} seed={item.judge + 1} />
                </Suspense>
                <p className="text-sm font-medium md:text-base">{JUDGES[item.judge].name}</p>
                <p className="text-3xl font-semibold tabular-nums md:text-5xl">{item.score}</p>
                {item.verdict && <p className="text-sm text-pretty text-muted-foreground">{item.verdict}</p>}
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button className="h-11 px-5" onClick={() => void share()}>
              Share the link
            </Button>
            <Button className="h-11 px-5" variant="outline" onClick={deal}>
              Deal another
            </Button>
          </div>
        </section>
      )}
    </main>
  )
}

function Composer({
  label,
  help,
  value,
  placeholder,
  maxLength,
  speechLabel,
  mic,
  output,
  sendLabel,
  disabled,
  onChange,
  onDictate,
  onOutput,
  onSend,
}: {
  label: string
  help: string
  value: string
  placeholder: string
  maxLength: number
  speechLabel: string
  mic: VoiceButtonState
  output: "text" | "voice"
  sendLabel: string
  disabled: boolean
  onChange: (value: string) => void
  onDictate: () => void
  onOutput: (value: "text" | "voice") => void
  onSend: () => void
}) {
  const fieldId = label.toLowerCase().replace(/\s+/g, "-")
  return (
    <form
      className="flex flex-col gap-3 border-t border-border pt-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (!disabled) onSend()
      }}
    >
      <div>
        <label className="text-base font-medium" htmlFor={fieldId}>
          {label}
        </label>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">{help}</p>
      </div>
      <Textarea id={fieldId} aria-label={label} value={value} maxLength={maxLength} placeholder={placeholder} className="min-h-32 text-base" onChange={(event) => onChange(event.target.value)} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <VoiceButton
          className="h-14 w-full justify-between px-4 text-base sm:min-w-72 sm:flex-1"
          waveformClassName="h-8 w-44 border-0"
          state={mic}
          label={speechLabel}
          aria-label={mic === "recording" ? "Stop dictation" : speechLabel}
          onPress={onDictate}
        />
        <ToggleGroup
          type="single"
          value={output}
          onValueChange={(next) => {
            if (next === "text" || next === "voice") onOutput(next)
          }}
          variant="outline"
        >
          <ToggleGroupItem value="text" className="h-11 min-w-16">
            Text
          </ToggleGroupItem>
          <ToggleGroupItem value="voice" className="h-11 min-w-16">
            Voice
          </ToggleGroupItem>
        </ToggleGroup>
        <Button type="submit" className="h-14 px-5" disabled={disabled}>
          {sendLabel}
        </Button>
      </div>
    </form>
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
