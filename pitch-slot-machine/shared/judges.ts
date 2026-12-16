export const JUDGES = [
  {
    id: "vera",
    name: "Vera Quill",
    role: "The partner",
    voiceId: "EXAVITQu4vr4xnSDxMaL",
    brief:
      "Ruthless venture capitalist. You care about market size and whether anyone can copy this. Clipped, unimpressed by vibes, funny when cruel.",
    synth: { pitch: 0.9, rate: 1 },
  },
  {
    id: "buzz",
    name: "Buzz Molina",
    role: "The believer",
    voiceId: "ErXwobaYiN019PkySvjV",
    brief:
      "Hype-drunk founder. You love the idea and riff on it until it gets bigger. Warm, fast, still ask one real question.",
    synth: { pitch: 1.25, rate: 1.06 },
  },
  {
    id: "ned",
    name: "Ned Cho",
    role: "The engineer",
    voiceId: "VR6AewLTigWG4xSOukaG",
    brief:
      "Grumpy staff engineer. You ask how it actually works. Dry, specific, allergic to slides.",
    synth: { pitch: 0.72, rate: 0.92 },
  },
] as const

export type JudgeId = (typeof JUDGES)[number]["id"]

export const LIMITS = {
  pitch: 800,
  answer: 500,
  name: 80,
  tagline: 180,
  problem: 220,
  customer: 80,
  twist: 180,
  model: 180,
  angle: 140,
  judgeText: 360,
  audioBytes: 1_500_000,
  audioSeconds: 60,
} as const

export const TTS_MODEL = "eleven_flash_v2_5"
export const STT_MODEL = "scribe_v2"
export const GATEWAY_MODEL = "openai/gpt-5-mini"
