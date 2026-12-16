import { LIMITS } from "../shared/judges"
import { TWIST, WHAT, WHO } from "./data"

export type Idea = {
  name: string
  tagline: string
  problem: string
  customer: string
  twist: string
  model: string
  angles: string[]
  seed: string
}

const SUFFIX = ["ly", "base", "lane", "cart", "well", "bin", "run", "day", "club", "pit", "jar", "kit", "dock", "pop", "fox", "lab"]
const SECOND = ["Dispatch", "Radio", "Counter", "Office", "Window", "Night", "Supply", "Signal"]

function hash(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function randomSeed() {
  const bytes = new Uint32Array(2)
  crypto.getRandomValues(bytes)
  return bytes[0].toString(36) + bytes[1].toString(36)
}

function nameFor(whoIndex: number, salt: number) {
  const who = WHO[whoIndex]
  const root = who.roots[salt % who.roots.length]
  const mode = Math.floor(salt / 3) % 5
  const suffix = SUFFIX[(salt + root.length) % SUFFIX.length]
  if (mode === 1) return `The ${root}`
  if (mode === 2) return `${root} & Co`
  if (mode === 3) return `${root} ${SECOND[salt % SECOND.length]}`
  return root + suffix
}

const MODELS = [
  "A monthly seat, paid by the person who is tired of the workaround.",
  "Take a cut of the first job this actually books.",
  "Charge per use, and comp the first week so the pain is obvious.",
]

export function ideaFromSeed(seed: string): Idea {
  const n = hash(seed)
  const who = WHO[n % WHO.length]
  const what = WHAT[(n >>> 8) % WHAT.length]
  const twist = TWIST[(n >>> 16) % TWIST.length]
  const salt = n % 256
  const name = nameFor(n % WHO.length, salt)
  const offer = what.phrase(who.mid, salt)
  const tagline = `${name} is ${offer}.`.slice(0, LIMITS.tagline)
  const problem = `${who.one.charAt(0).toUpperCase()}${who.one.slice(1)} is stuck ${who.pain}.`.slice(0, LIMITS.problem)
  return {
    name,
    tagline,
    problem,
    customer: who.reel.slice(0, LIMITS.customer),
    twist: `The catch: ${twist.reel}.`.slice(0, LIMITS.twist),
    model: MODELS[salt % MODELS.length],
    angles: [
      `Open on ${who.one} and the hour they lose.`,
      `Say the catch out loud: ${twist.reel}.`,
      "Name who pays before anyone asks for a slide.",
    ].map((line) => line.slice(0, LIMITS.angle)),
    seed,
  }
}

export function typedIdea(name: string, tagline: string, seed = ""): Idea {
  return {
    name,
    tagline,
    problem: "You brought this one. Tell them what hurts before they invent a market for you.",
    customer: "The person who already has a bad workaround.",
    twist: tagline.slice(0, LIMITS.twist),
    model: "Say who pays, and what they pay, in one sentence.",
    angles: [
      "Start with the person and the hour they lose.",
      "Put the strange part in the first two sentences.",
      "Name the price before the third question.",
    ],
    seed,
  }
}
