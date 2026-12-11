# Amaan Shikalgar · Portfolio

Personal portfolio of Amaan Shikalgar, full-stack & AI engineer based in Pune.

An editorial one-page portfolio with five live projects, real screenshots and notes. It also has:

- **Ask my resume**: three searches side by side in the browser. Keyword search uses BM25 (`src/lib/bm25.ts`). Meaning search uses MiniLM embeddings, loaded from a CDN on first use (`src/lib/semantic.ts`). Hybrid search merges the two with Reciprocal Rank Fusion.
- **Watch DocuMind think**: a step-by-step replay of DocuMind's real retrieval pipeline for four questions (`src/data/documind-walkthrough.json`).
- **Live status**: the visitor's browser pings each project's backend, which also wakes the ones sleeping on Render.
- **Print edition**: press Ctrl+P for an A4 issue with a cover, running headers and page numbers.
- **A year on GitHub**: the contribution calendar, read from GitHub on the server and redrawn in the site's colours, refreshed daily (`src/components/contributions.tsx`).
- **3D (Three.js, loaded only when needed)**: two openings to compare, `?intro=cover` (the magazine cover opens) and `?intro=painting` (Bronzino's *Portrait of a Young Man*, public domain via The Met, dissolves into the name). These are no longer the default. Also *The library in meaning-space* (DocuMind's 695 chunks as a 3D t-SNE, `scripts/documind-galaxy.mjs`) and a 3D view of the resume passages behind Ask my resume. Add `&t=1.5` to freeze an opening at that second.
- **Scroll opening (default)**: Creation of Adam reimagined with machines; scrolling brings the hands together, the touch scatters the painting into particles that form the name, which flies into the nav bar. Skipped for section links, reduced motion and `?hero=off`. Code in `src/components/hero/`; add `?p=0.5` to freeze it at a point.
- **Guestbook**: anonymous notes, live over the SyncChat WebSocket server. Set `NEXT_PUBLIC_GUESTBOOK_URL` to point at another server. The section hides itself if the server has no guestbook.

## Regenerate the data

```bash
cd scripts && npm install
node embed-resume.mjs          # after editing src/data/resume-passages.json
node documind-walkthrough.mjs  # re-runs DocuMind's pipeline on its demo index
```

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4

## Run locally

```bash
npm install
npm run dev   # http://localhost:3000
```

## Edit the content

All copy (profile, projects, experience, skills, links, and the passages the resume search uses) lives in `src/lib/content.ts`. Project screenshots are in `public/work/`.

## Deploy

Import the repo on [Vercel](https://vercel.com/new); no environment variables are needed.
