# Pitch

Deal an absurd startup, pitch it out loud or in text, then face three judges. They ask one round of questions, score you out of 10, and the room either funds you or passes.

The folder name stays `pitch-slot-machine` so the existing Vercel project does not have to move.

## Build

```bash
npm install
npm run build
```

Output directory: `dist/`. Framework: Vite. Server routes live in `api/` and deploy as Vercel Functions next to the static build.

## Environment

Set these on the Vercel project. Do not prefix them with `VITE_`. They stay on the server.

| Variable | Required | What it does |
|---|---|---|
| `ELEVENLABS_API_KEY` | Yes, for voices and dictation | ElevenLabs text-to-speech (`eleven_flash_v2_5`) and speech-to-text (`scribe_v2`). |
| `AI_GATEWAY_API_KEY` | Local only, if you are not using `vercel dev` | Vercel AI Gateway key. On Vercel, the AI SDK uses the deployment OIDC token instead, so this can stay unset. |
| `AI_GATEWAY_MODEL` | No | Defaults to `openai/gpt-5-mini`. |

If the idea or jury route fails, the app deals a startup from the built-in word lists and still shows judge text. Voice falls back to the browser `speechSynthesis`. Dictation falls back to the Web Speech API when `getUserMedia` is missing.

## Credits

- Page chrome, spacing, radii, neutral color system, and type: [shadcn/ui Nova preset](https://ui.shadcn.com) (`radix-nova`). The typeface is [Geist](https://vercel.com/font), the same family Vercel ships with that preset, under the SIL Open Font License.
- Voice button, live waveform, orb, bar visualizer, conversation, message, and shimmering text: [ElevenLabs UI](https://github.com/elevenlabs/ui) (MIT). The page layout is this game's own.
- Judge voices are ElevenLabs premade voices that work on the free plan: Bella (`EXAVITQu4vr4xnSDxMaL`) for Vera, Antoni (`ErXwobaYiN019PkySvjV`) for Buzz, Arnold (`VR6AewLTigWG4xSOukaG`) for Ned.
