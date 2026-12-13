# YC W26 + S26 landing pages: design directory and analysis

Captured 13 Dec 2026 (Europe/Amsterdam) with headless Chrome 157 via Playwright, viewport 1440x900. All numbers below come from `stats.json` / `analysis_rows.json`, produced by `analyze.py` over each site's `meta.json`. Percentages are of the **409 sites captured as real pages** unless stated.

## 1. Coverage

| | W26 | S26 | Total |
|---|---|---|---|
| Companies in YC directory (Algolia) | 197 | 226 | **423** |
| Same list in yc-oss API (cross-check) | 197 | 226 | 423, identical slugs |
| With a website listed | 196 | 226 | 422 |
| Captured (hero, full page, HTML, CSS/JS, meta) | 190 | 219 | **409** |
| Failed | 6 | 7 | 13 |
| No URL | 1 | 0 | 1 (Menza's listing has no site URL) |

- Failures (13): 10 sites returned no response (Chrome error page; curl recheck also got no response): moritz, opalite-health, usereframe, valence, coarena, deepreach-inc, derya, isengard-industries-inc, lamb-labs, noril1. Plus baseframe (HTTP 404 "Site Not Found"), kyten-technologies (HTTP 402 "deployment paused") and bizmark (Cloudflare Access login wall). Their screenshots are kept but they are excluded from the stats.
- 29 of the 409 are thin pages (under 60 words or placeholder text), e.g. Menza's "has been acquired" page. They stay in the stats.
- Load mode: 377 sites reached `networkidle`, 34 fell back to `domcontentloaded`, 11 were captured partially loaded.
- Full-page shots: 21 pages taller than 15,000 px were clipped at 15,000 px. 41 pages scroll inside a container, so their full-page shot shows only one viewport. No full-page capture failed.

## 2. The general rules: what most YC 2026 sites do

**Theme.** 60.9% light, 39.1% dark (W26 65% light; S26 57% light, so S26 skews darker). Light sites are mostly warm off-white or cream, not pure #FFF (seen in the visual sample).

**Stack.**
- Next.js 46.7%. Static or unknown builds 19.3%. Vite/React SPA 11.0%. Astro 9.0%. Other React 5.6%. Framer 4.4%. Webflow 1.7%. SvelteKit 1.0%. WordPress 0.7%. Wix 0.5%.
- Next.js + Tailwind together: 114 sites (27.9%).
- Libraries: Tailwind 41.3%, Framer Motion (non-Framer sites) 20.0%, Lenis smooth scroll 12.7%, Three.js/WebGL/Spline 11.7%, GSAP 8.1%, Lottie 6.8%, Radix 5.6%.
- No-code builders are rare (Framer + Webflow + Wix + WordPress = 7.3%), so these sites are mostly hand-built, often by coding agents.

**Type.**
- Inter is used on 23.7% of sites (headline or body). System/Helvetica stack 15.9%. Geist 15.2%. Then a long tail: DM Sans 3.7%, Manrope 3.4%, Instrument Serif 2.9%, Newsreader 2.7%, Plus Jakarta Sans 2.4%.
- 53% use Inter, Geist or the system stack somewhere.
- Headline fonts are more varied. Top: Inter 12.5%, Geist 9.0%, system 7.1%, Instrument Serif 2.9%, Newsreader 2.2%. 59 sites (14.4%) set the headline in a serif (Instrument Serif, Newsreader, Fraunces, EB Garamond, Source Serif, Tiempos…).
- Fonts are mostly self-hosted (230 sites, e.g. next/font). Google Fonts links on 102 sites, Fontshare 3, Typekit 1.
- Hero H1: median 64 px (middle half 50–76 px). 68.5% are 56 px or larger.
- Weight is mostly light to regular: 400 on 37.9%, 500 on 21.8%, 600+ on about 30%.
- Negative letter-spacing on 77.5% of headlines.
- All-caps headlines on only 5.4%.

**Hero copy.**
- Median 6 words (middle half 4–8). 84% are 8 words or fewer, 94% are 12 or fewer.
- 23.7% say "AI", 11.2% say "agent(s)", 30.3% use a "for <audience>" construction, 15.2% start with "The …".
- Common openings: "The AI…", "The first…", "AI agents…", "The AI-native…".

**Layout.**
- Headline alignment: 64.8% left, 35.2% centered.
- Nav: median 5 items. Buckets: 0–2 items 28%, 3–5 items 33%, 6–8 items 33%, 9+ items 6%.
- Most common nav labels: Blog, Book a demo, Pricing, Log in/Sign in, Product, About, Careers, Contact, Docs, How it works.
- Pricing in nav: only 14.9%.
- Median page is 6,000 px tall with about 520 words. 29.6% are taller than 8,000 px.

**Hero visual (largest element in the first view).**
- No visual, type only: 29.1%
- Canvas/WebGL/animated canvas: 25.9%
- Video: 18.6%
- Image or product screenshot: 14.9%
- Background image: 10.0%
- Embed: 1.5%

**Conversion.**
- Primary CTA by intent:
  - Demo / talk to sales: 36.7%
  - Self-serve (get started, try, start free): 14.9%
  - Waitlist / request access: 4.2%
  - Download / buy: 2.7%
  - Learn: 4.6%
  - Other or no filled button found: 37%
- "Book a demo" is the single most common CTA, both in the hero (52 sites) and in the header (52 sites).
- 44.0% of sites mention demo or sales somewhere on the page. Waitlist wording appears on only 5.6%. An email field in the hero appears on 7.8%.
- CTA shape: rounded corners (5px or more) 29.3%, pill 20.5%, slight 16.6%, square 15.9%.
- CTA color: white 19.8%, black 16.9%, blue 13.4%, green 6.6%, orange 5.6%. Monochrome CTAs are the norm.
- 10.3% of CTAs are written in all caps.

**Social proof.**
- 71.9% mention Y Combinator. 51.8% show it in the first viewport, usually as a small "Backed by [Y] Combinator" pill above the H1.
- 44.5% have a logo strip. 72.9% use social-proof wording ("trusted by", "backed by", "N+ teams").

## 3. Strongest points and takeaways

**Principles to steal:**
1. **Put the real product in the hero, not an abstraction.** The strongest light sites show a working UI card with real-looking data:
   - [Samora](https://samora.ai/) (W26): an intake-to-filing case card next to "The AI-native operating system for medical-legal work."
   - [Janeen](https://janeen.care) (W26): a patient referral timeline card on maroon, with "Prior authorizations, handled."
   - [21st](https://21st.dev) (W26): the live component library framed under "Just copy-paste real designs."
   
   Only 14.9% do this, so it still stands out against the 29% type-only and 26% canvas-blob heroes.
2. **One idea in 2–6 words, then a concrete subline.** Examples: "Simulate biology." ([CellType](https://www.celltype.com)), "Evals as a service." ([AnchorHead](https://www.anchorhead.ai)), "Prior authorizations, handled.", "Describe a tool. Your whole company has it." ([Jinba](https://jinba.io)). The best ones name the job, not "AI".
3. **An editorial serif sets you apart in a sea of Inter and Geist.**
   - [Salus](https://www.usesalus.ai/) (W26): "Agents *that act,* safely" in Fraunces with an italic phrase on cream.
   - [AnchorHead](https://www.anchorhead.ai): Instrument Serif italic next to an illustrated arch.
   - [Laurence](https://laurence.com): Source Serif 4 with a gridded logo wall.
   - [Jinba](https://jinba.io): Tiempos.
   
   About 14% of sites do this, and it reads as premium and trustworthy.
4. **Make the visual prove the claim.**
   - [Robocurve](https://robocurve.org) (S26) puts an actual capability-over-time chart and press logos (NBC News, CNET…) in the first view.
   - [Rev1](https://rev1.so) (W26) shows a detailed 3D motor render beside "Engineering drawings in minutes not hours."
5. **An agent-native CTA.** [Canary](https://www.runcanary.ai) (W26) makes its primary button "Copy the prompt", pasted straight into the user's coding agent. The page is loud and brutalist: Archivo Black caps, a yellow marker highlight, and a cycling "Claude / Codex / Cursor writes your code".
6. **One accent color and the YC pill as the trust hook.** Typical pattern: a monochrome page, one accent (orange YC "Y", a green or blue CTA) and "Backed by Y Combinator" above the H1. Examples: [10x Science](https://10xscience.com) (plus Stanford/MIT/Berkeley logos and a work-email field), [Autositu](https://autositu.com/), [Samora](https://samora.ai/).
7. **Personality through illustration or film when everyone else uses gradients.**
   - [Sparkles](https://sparkles.dev) (W26): hand-drawn block characters and a Gelica headline.
   - [Pluto](https://talentpluto.com) (S26): a full-bleed office video behind "Your career needs an agent."
   - [Aemon](https://aemon.ai/): a painted landscape with a pavilion.
   - [Balance](https://getbalance.ai): a sky photo with a light serif.

**Clichés to avoid (from the stats and the visual sample):**
- "The AI-native / first AI operating system for X" headlines.
- Inter or Geist on a near-white page with a black pill "Book a demo" button. That combination is the median site.
- Abstract particle, dot-grid or WebGL hero canvases that say nothing about the product (25.9% have a canvas hero).
- All-caps mono micro-labels everywhere.
- Cookie banners covering the hero. In the sample (e.g. Marker, Balance, Sparkles, Salus) the consent box sat over the H1 or CTA on first load.
- Gated "Book a demo" as the only path, even for developer tools. Pricing is in the nav on only 14.9%.

## Limitations
The stack, CTA and hero-visual labels come from heuristics on the DOM and scripts, not manual labelling:
- 37% of primary CTAs could not be classified cleanly (cookie banners, text links or unusual wording).
- "Other/custom" stack means no framework fingerprint was found.
- The theme is measured from background color at six points in the first viewport.

The qualitative notes come from contact sheets of 22 hero screenshots in `review/`.
