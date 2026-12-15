# YC 2026 Design Index

Screenshots, design tokens and research on **409 Y Combinator Winter 2026 (W26) and Summer 2026 (S26) landing pages**, with a REST API, `llms.txt` and a remote MCP server so coding agents can pull real references while they build.

- **Live site:** https://yc-2026-design-index.vercel.app
- **Remote MCP server:** `https://yc-2026-design-index.vercel.app/api/mcp`
- **For agents:** [`/llms.txt`](https://yc-2026-design-index.vercel.app/llms.txt) · [`/llms-full.txt`](https://yc-2026-design-index.vercel.app/llms-full.txt)
- **REST:** [`/api/companies`](https://yc-2026-design-index.vercel.app/api/companies?batch=W26&limit=3) · [`/api/stats`](https://yc-2026-design-index.vercel.app/api/stats)

## What's inside

| Path | What |
|---|---|
| `data/designs.json` | All 409 captured sites: name, batch, one-liner, tags, website, YC URL, screenshot path, theme, palette (hex), headline/body fonts, headline size/weight, serif/sans, hero headline, hero visual type, CTA text/type/color, stack signals, YC badge, nav, page height and word count |
| `data/stats.json` | The quantitative breakdown (theme, fonts, stack, hero visual, CTA, trust signals, layout and copy stats) |
| `data/summary.md` | The research write-up: general rules, strongest takeaways with examples, clichés to avoid, limitations |
| `public/screenshots/{W26,S26}/{slug}.webp` | 1200px WebP of each site's first viewport (captured at 1440×900) |
| `public/screenshots/w640/` and `w960/` | Same frames at 640px and 960px, used by the page `srcset` |

The site has three tabs: **Directory** (filterable screenshot grid with a detail drawer per site), **Research** (charts and findings) and **Agents & MCP** (connection snippets and a live tool tester).

Raw third-party HTML, CSS and JS are not included in this repo.

## Remote MCP server

Stateless Streamable HTTP, JSON-RPC 2.0, JSON responses, no auth. Methods: `initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`.

| Tool | Arguments |
|---|---|
| `search_designs` | `batch` (W26/S26), `theme` (light/dark), `stack` (e.g. Next.js, Astro, Framer, Tailwind, GSAP), `font` (serif, sans or a font name), `cta` (demo, self-serve, waitlist, learn, download, other, none), `hero_visual` (none, canvas, video, image, background_image, embed), `has_yc_badge`, `query`, `limit`, `offset` |
| `get_design` | `slug` |
| `get_design_stats` | – |
| `get_design_rules` | – |

**Claude Code**

```bash
claude mcp add --transport http yc-designs https://yc-2026-design-index.vercel.app/api/mcp
```

**Cursor** (`.cursor/mcp.json`)

```json
{ "mcpServers": { "yc-designs": { "url": "https://yc-2026-design-index.vercel.app/api/mcp" } } }
```

**Codex** (`~/.codex/config.toml`)

```toml
[mcp_servers.yc-designs]
url = "https://yc-2026-design-index.vercel.app/api/mcp"
```

**curl**

```bash
curl -X POST https://yc-2026-design-index.vercel.app/api/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_designs","arguments":{"batch":"W26","font":"serif","limit":3}}}'
```

## REST API

`GET /api/companies` accepts `batch`, `theme`, `stack`, `font`, `cta`, `hero_visual`, `has_yc_badge`, `q`, `limit` (max 409, default 50) and `offset`, and returns `{ total, offset, limit, results }` with absolute `screenshot_url`s. `GET /api/stats` returns `data/stats.json`. Both send open CORS headers.

## Key findings

- 60.9% light theme, 39.1% dark. Next.js 46.7%, Tailwind 41.3%, no-code builders 7.3%.
- Inter 23.7%, system stack 15.9%, Geist 15.2%. Only 14.4% set the headline in a serif.
- Median headline: 6 words, 64px, light weight, tight tracking, left-aligned.
- Demo/sales is the primary CTA on 36.7% ("Book a demo" is the most common); self-serve 14.9%.
- 71.9% mention Y Combinator, 51.8% above the fold. Only 14.9% show real product UI in the hero.

Full write-up: [`data/summary.md`](data/summary.md).

## Method and limits

Every W26 and S26 company in the YC directory (423) was captured on 13 Dec 2026 with headless Chrome via Playwright at 1440×900. 409 loaded as real pages, 13 failed and 1 had no website. Stack, CTA and hero-visual labels come from DOM and script heuristics, so treat percentages as approximate. The directory's Serif/Sans filter matches headline font names, so it counts 72 serif sites against the 59 in the original analysis.

Screenshots and trademarks belong to their respective companies. This project is not affiliated with Y Combinator.

## Develop

```bash
npm install
npm run dev
# regenerate data from a local capture: python3 scripts/prepare_data.py
# regenerate 640/960 screenshot variants: sh scripts/resize_screenshots.sh
# regenerate llms.txt files: BASE_URL=https://your-domain python3 scripts/gen_llms.py
```
