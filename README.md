# Amaan Shikalgar · Portfolio

Personal portfolio of Amaan Shikalgar, full-stack & AI engineer based in Pune.

An editorial one-page portfolio: five live projects with real screenshots and notes, DocuMind's retrieval eval charted, and an "Ask my resume" box that ranks resume passages with a small BM25 index running in the browser (`src/lib/bm25.ts`).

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
