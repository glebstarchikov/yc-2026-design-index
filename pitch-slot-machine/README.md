# Pitch Slot Machine

A pocket slot machine that invents a ridiculous startup. Spin three reels — who, what, and twist — and it prints a name, a one-line pitch, and about seventy-five words you can read aloud in thirty seconds.

Everything is generated in the browser from hand-written lists and templates. There is no API key and no account.

## Scripts

```bash
npm install
npm run build
```

`npm run build` typechecks and writes a static site to `dist/`. Preview it with `npm run preview`.

## Deploy

This folder is its own project. On Vercel, set the root to this directory (or push the folder as its own repo):

- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

No environment variables.

## Shared spins

A finished spin is stored in the query string as `?s=`, a short seed. Opening that link shows the same company, tagline, pitch, batch, and Demo Day score. Copy puts the pitch and the link on the clipboard. Share uses the system share sheet when the browser has one, and copies the link otherwise.

## Not a YC product

The batch stickers and scores are fiction. This toy is not affiliated with Y Combinator.
