import { TWIST, WHAT, WHO } from "./data"

export type Idea = { name: string; tagline: string; seed: string }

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

export function ideaFromSeed(seed: string): Idea {
  const n = hash(seed)
  const who = n % WHO.length
  const what = (n >>> 8) % WHAT.length
  const twist = (n >>> 16) % TWIST.length
  const salt = n % 256
  const name = nameFor(who, salt)
  const tagline = `${name} is ${TWIST[twist].attach(WHAT[what].phrase(WHO[who].mid, salt))}.`
  return { name, tagline, seed }
}
