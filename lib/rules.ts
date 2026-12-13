// Distilled from data/summary.md (the research write-up). Every example is a captured site in data/designs.json.
export const rules = {
  source: "Captured 13 Dec 2026 with headless Chrome via Playwright, viewport 1440x900. Percentages are of the 409 sites captured as real pages (YC W26 190 + S26 219).",
  general_rules: [
    { rule: "Light theme leads, mostly warm off-white rather than pure white.", evidence: "60.9% light vs 39.1% dark; W26 65% light, S26 57% light." },
    { rule: "Hand-coded React stacks, not no-code builders.", evidence: "Next.js 46.7%, Vite/React SPA 11.0%, Astro 9.0%; Framer + Webflow + Wix + WordPress 7.3%. Tailwind 41.3%, Framer Motion 20.0%, WebGL/3D 11.7%." },
    { rule: "Type clusters on Inter, Geist and the system stack.", evidence: "Inter 23.7%, system/Helvetica 15.9%, Geist 15.2%; 53% use one of them. Only 14.4% (59 sites) set the headline in a serif." },
    { rule: "Big, light, tightly tracked headlines.", evidence: "Median H1 64px (middle half 50-76px); weight 400 on 37.9%, 500 on 21.8%; negative letter-spacing on 77.5%." },
    { rule: "Short headlines.", evidence: "Median 6 words; 84% are 8 words or fewer. 23.7% say 'AI', 11.2% say 'agent(s)', 30.3% use 'for <audience>'." },
    { rule: "Left-aligned heroes and lean navigation.", evidence: "64.8% left-aligned; median 5 nav items; Pricing in nav on only 14.9%." },
    { rule: "Demo-first conversion with monochrome buttons.", evidence: "Demo / talk to sales is the primary CTA on 36.7% ('Book a demo' on 52 heroes and 52 headers); self-serve 14.9%; email field in hero 7.8%. CTA colors: white 19.6%, black 17.1%, blue 13.4%." },
    { rule: "The YC badge is the default trust hook.", evidence: "71.9% mention Y Combinator; 51.8% show it in the first viewport, usually a 'Backed by Y Combinator' pill above the H1. Logo strip on 44.5%." },
    { rule: "Few heroes show the actual product.", evidence: "Type only 29.1%, canvas/WebGL 25.9%, video 18.6%, image or product screenshot 14.9%, background image 10.0%." },
  ],
  takeaways: [
    { takeaway: "Put the real product in the hero, not an abstraction.", why: "Only 14.9% do it, so it stands out against type-only and canvas-blob heroes.", examples: [
      { slug: "samora-ai", name: "Samora", note: "Intake-to-filing case card next to the headline." },
      { slug: "janeen", name: "Janeen", note: "Patient referral timeline card on maroon: 'Prior authorizations, handled.'" },
      { slug: "21st", name: "21st", note: "Live component library under 'Just copy-paste real designs.'" } ] },
    { takeaway: "One idea in 2-6 words, then a concrete subline. Name the job, not 'AI'.", why: "Median headline is 6 words; the best ones skip buzzwords.", examples: [
      { slug: "celltype", name: "CellType", note: "'Simulate biology.'" },
      { slug: "anchorhead", name: "AnchorHead", note: "'Evals as a service.'" },
      { slug: "jinba", name: "Jinba", note: "'Describe a tool. Your whole company has it.'" } ] },
    { takeaway: "An editorial serif sets you apart in a sea of Inter and Geist.", why: "About 14% do it, and it reads as premium and trustworthy.", examples: [
      { slug: "salus", name: "Salus", note: "'Agents that act, safely' in Fraunces with an italic phrase on cream." },
      { slug: "anchorhead", name: "AnchorHead", note: "Instrument Serif italic next to an illustrated arch." },
      { slug: "laurence", name: "Laurence", note: "Source Serif 4 with a gridded logo wall." } ] },
    { takeaway: "Make the visual prove the claim.", why: "Decorative canvases say nothing about the product.", examples: [
      { slug: "robocurve", name: "Robocurve", note: "Capability-over-time chart and press logos in the first view." },
      { slug: "rev1", name: "Rev1", note: "3D motor render beside 'Engineering drawings in minutes not hours.'" } ] },
    { takeaway: "Match the CTA to the buyer.", why: "'Book a demo' is the default even for developer tools.", examples: [
      { slug: "canary", name: "Canary", note: "Primary button 'Copy the prompt', pasted into the user's coding agent." },
      { slug: "10x-science", name: "10x Science", note: "University logos plus a work-email field in the hero." } ] },
    { takeaway: "Personality through illustration or film when everyone else uses gradients.", why: "Breaks the median template instantly.", examples: [
      { slug: "sparkles", name: "Sparkles", note: "Hand-drawn block characters and a Gelica headline." },
      { slug: "talentpluto", name: "Pluto", note: "Full-bleed office video behind 'Your career needs an agent.'" },
      { slug: "aemon", name: "Aemon", note: "Painted landscape with a pavilion." } ] },
  ],
  cliches_to_avoid: [
    "'The AI-native / first AI operating system for X' headlines.",
    "Inter or Geist on a near-white page with a black pill 'Book a demo' button: that combination is the median site.",
    "Abstract particle, dot-grid or WebGL hero canvases that say nothing about the product (25.9% have a canvas hero).",
    "All-caps mono micro-labels everywhere.",
    "Cookie banners covering the hero headline or CTA on first load.",
    "Gated 'Book a demo' as the only path, even for developer tools (Pricing is in the nav on only 14.9%).",
  ],
  limitations: "Stack, CTA and hero-visual labels come from DOM and script heuristics, not manual labelling. 37% of primary CTAs could not be classified cleanly. Theme is measured from background color at six points in the first viewport.",
};
