import { TWIST, WHAT, WHO } from "./data";

export type Spin = {
  who: number;
  what: number;
  twist: number;
  salt: number;
};

export type Pitch = {
  name: string;
  tagline: string;
  pitch: string;
  batch: string;
  score: string;
  verdict: string;
  jackpot: boolean;
};

const SUFFIX = ["ly", "base", "lane", "cart", "well", "bin", "run", "day", "club", "pit", "jar", "kit", "dock", "pop", "fox", "lab"];
const SECOND = ["Dispatch", "Radio", "Counter", "Office", "Window", "Night", "Supply", "Signal"];
const BATCHES = ["YC W27", "YC S27", "YC W28", "YC S28", "YC W29"];
const VERDICTS = ["feral", "ripe", "early", "wild", "odd", "sure", "soft", "loud"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const RAISES = ["1.5", "2", "2.5", "4", "6", "8"];
const COUNTS = [6, 8, 11, 14, 17, 19, 22, 27, 31, 40];
const DAYS = [3, 4, 6, 9, 11, 12];
const PAY = [
  "Two of them paid in actual money",
  "One of them paid without being asked",
  "Three paid in cash and eye contact",
  "Four paid, if you count the bagels",
  "Two paid in dollars and one in a voicemail",
];
const ASK = [
  "hire someone who has slept",
  "take the servers out of a bathroom",
  "answer the phone like a company",
  "buy a second laptop before this one complains",
  "survive a season without pivoting into candles",
  "put the founder on a payroll that is not snacks",
];
const CLOSER = [
  "We can take questions, unless the question is how.",
  "I timed the whole thing in a stairwell and it fit.",
  "The intern has been thanked, which is the compensation plan.",
  "Please clap if that number feels like a real number.",
  "We are not building hardware, even if the dongle insists.",
  "That is the company, including the part we cannot explain.",
  "The demo you want is the product you are looking at.",
  "We will send the deck, which is this paragraph, again.",
];

function mix(spin: Spin, k: number) {
  return (spin.who * 13 + spin.what * 17 + spin.twist * 19 + spin.salt * 23 + k * 29) >>> 0;
}

function pick<T>(list: T[], n: number): T {
  return list[n % list.length];
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function lc(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function words(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

export function makeName(whoIndex: number, salt: number) {
  const who = WHO[whoIndex];
  const root = who.roots[salt % who.roots.length];
  const mode = Math.floor(salt / 3) % 5;
  const suf = SUFFIX[(salt + root.length) % SUFFIX.length];
  if (mode === 0) return root + suf;
  if (mode === 1) return `The ${root}`;
  if (mode === 2) return `${root} & Co`;
  if (mode === 3) return `${root} ${pick(SECOND, salt)}`;
  return root + SUFFIX[(salt + 7) % SUFFIX.length];
}

export function isJackpot(spin: Spin) {
  return (spin.who * 5 + spin.what * 9 + spin.twist * 13 + spin.salt) % 8 === 0;
}

export function encodeSpin(spin: Spin) {
  const n = spin.who + spin.what * 64 + spin.twist * 4096 + spin.salt * 262144;
  return n.toString(36);
}

export function decodeSpin(raw: string | null): Spin | null {
  if (!raw || !/^[0-9a-z]+$/i.test(raw)) return null;
  const n = Number.parseInt(raw, 36);
  if (!Number.isFinite(n) || n < 0) return null;
  const who = n % 64;
  const what = Math.floor(n / 64) % 64;
  const twist = Math.floor(n / 4096) % 64;
  const salt = Math.floor(n / 262144) % 256;
  if (who >= WHO.length || what >= WHAT.length || twist >= TWIST.length) return null;
  if (Math.floor(n / 262144) > 255) return null;
  return { who, what, twist, salt };
}

export function randomSpin(): Spin {
  const buf = new Uint32Array(4);
  crypto.getRandomValues(buf);
  return {
    who: buf[0] % WHO.length,
    what: buf[1] % WHAT.length,
    twist: buf[2] % TWIST.length,
    salt: buf[3] % 256,
  };
}

function fit(base: string, salt: number) {
  let text = base.replace(/\s+/g, " ").trim();
  let i = 0;
  while (words(text) < 70 && i < CLOSER.length) {
    const beat = CLOSER[(salt + i) % CLOSER.length];
    i += 1;
    if (text.includes(beat)) continue;
    if (words(text) + words(beat) > 84) break;
    text = `${text} ${beat}`;
  }
  return text;
}

function scoreOf(spin: Spin, jackpot: boolean) {
  const n = mix(spin, 3) % 32;
  let value = 6.1 + n / 10;
  if (jackpot) value = Math.max(value, 9.1) + 0.4;
  value = Math.min(9.9, Math.round(value * 10) / 10);
  return value.toFixed(1);
}

export function buildPitch(spin: Spin): Pitch {
  const who = WHO[spin.who];
  const offer = TWIST[spin.twist].attach(WHAT[spin.what].phrase(who.mid, spin.salt));
  const name = makeName(spin.who, spin.salt);
  const n = pick(COUNTS, mix(spin, 1));
  const days = pick(DAYS, mix(spin, 2));
  const pay = pick(PAY, mix(spin, 4));
  const ask = pick(ASK, mix(spin, 5));
  const raise = pick(RAISES, mix(spin, 6));
  const weekday = pick(WEEKDAYS, mix(spin, 7));
  const customer = cap(who.mid);
  const template = mix(spin, 9) % 6;

  const bases = [
    `${customer} keep ${who.pain}. The tools on sale assume a head office and a person named Brad. ${name} is ${offer}. ${n} of them joined in ${days} days, and ${lc(pay)}. We are raising $${raise} million to ${ask}. Brad does not get a board seat.`,
    `Hi, we are ${name}. ${customer} keep ${who.pain}, so we built ${offer}. ${n} people signed up in ${days} days. ${pay}. The raise is $${raise} million, which is enough to ${ask}. I will sit down as soon as the number is out.`,
    `${customer} kept ${who.pain}, and nobody was fixing it. ${name} is ${offer}. After ${days} days, ${n} ${who.mid} still use it. ${pay}. We are raising $${raise} million to ${ask}. We checked the number twice. That is finance.`,
    `Our customer is ${who.mid}. They spend the week ${who.pain}. ${name} is ${offer}. ${n} of them joined on a ${weekday}, which is when we answer texts. ${pay}. We want $${raise} million to ${ask}.`,
    `${cap(who.one)} called about ${who.pain}. We wrote it down before anyone could be sensible, and we built ${name}: ${offer}. ${n} more showed up in ${days} days. ${pay}. We are raising $${raise} million to ${ask}.`,
    `${customer} are ${who.pain}. The login they had was a spreadsheet with opinions. ${name} is ${offer}. ${n} of them showed up in ${days} days. ${pay}. The ask is $${raise} million to ${ask}.`,
  ];

  const jackpot = isJackpot(spin);
  return {
    name,
    tagline: `${name} is ${offer}.`,
    pitch: fit(bases[template], spin.salt),
    batch: pick(BATCHES, spin.salt + spin.who),
    score: scoreOf(spin, jackpot),
    verdict: jackpot ? "jackpot" : pick(VERDICTS, mix(spin, 11)),
    jackpot,
  };
}

export function shareText(pitch: Pitch) {
  return `${pitch.name} (${pitch.batch})\n${pitch.tagline}\n\n${pitch.pitch}\n\nDemo Day score: ${pitch.score}, ${pitch.verdict}`;
}
