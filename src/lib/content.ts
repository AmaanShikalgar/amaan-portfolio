// Everything the site says lives here. Edit this file to change the copy.

export const profile = {
  name: "Amaan Shikalgar",
  role: "Full-stack & AI engineer",
  location: "Pune, India",
  timezone: "Asia/Kolkata",
  email: "amaanshikalgar2003@gmail.com",
  github: "https://github.com/AmaanShikalgar",
  linkedin: "https://www.linkedin.com/in/amaan-shikalgar",
  instagram: "https://www.instagram.com/amaxn_shikalgar",
  x: "https://x.com/AmaanShikalgar1",
  resume: "/resume.pdf",
};

export const now = {
  currently: "Associate Software Engineer Intern at CloudHub B.V., integrating the Wound AI and Skin AI modules into a multi-tenant app.",
  before: "Freelance: Bash, a ticketing platform for Hivelane Ventures, and a storefront for Deus Clothing. Intern at Sayu Softtech, Ahmednagar.",
  looking: "A full-stack or AI engineering role, starting as a fresher.",
};

export type Project = {
  id: string;
  title: string;
  year: string;
  kind: string;
  line: string;
  image: { src: string; w: number; h: number; alt: string };
  url?: string;
  notes: { label: string; text: string }[];
  stack: string[];
  live?: string;
  // false when the live site refuses to be shown inside another page (X-Frame-Options / frame-ancestors).
  embeddable?: boolean;
  repo?: string;
};

export const projects: Project[] = [
  {
    id: "documind",
    title: "DocuMind",
    year: "2026",
    kind: "RAG · Personal project",
    line: "Ask questions about your PDFs and get answers that cite the exact passage, highlighted on the page.",
    image: { src: "/work/documind.jpg", w: 2400, h: 1254, alt: "DocuMind: ask your PDFs, get answers that cite the page. An answer with its sources and the cited passage highlighted on the PDF page" },
    url: "frontend-five-eta-rszde1se60.vercel.app",
    notes: [
      {
        label: "Problem",
        text: "Version one found the right passage for 74% of questions. It cut PDFs into fixed 500-character windows and searched them with embeddings alone, which missed exact terms like “Form 2106” or “DE.CM-06”.",
      },
      {
        label: "What I changed",
        text: "Chunks now follow the document's headings, read from font sizes in the PDF. BM25 and FAISS search run side by side and are merged with Reciprocal Rank Fusion, then a small cross-encoder reranks the top 20.",
      },
      {
        label: "How I knew",
        text: "Every change was scored on the same 48 hand-written questions over three PDFs before it went in. The default setup reaches 95%. The chart below has all twelve runs.",
      },
      {
        label: "Two engines",
        text: "A FastAPI server with a SQLite query log and p50/p95 latency dashboard, and a browser version (transformers.js + ONNX) where your PDFs never leave the device.",
      },
    ],
    stack: ["Python", "FastAPI", "React", "FAISS", "BM25", "TinyBERT", "transformers.js", "Docker"],
    live: "https://frontend-five-eta-rszde1se60.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/DocuMindAI",
  },
  {
    id: "bash",
    title: "Bash",
    year: "2026",
    kind: "Ticketing · Freelance, Hivelane Ventures",
    line: "Club nights and community events across India: listings, bookings, QR tickets and check-in at the door.",
    image: { src: "/work/bash.jpg", w: 2400, h: 1254, alt: "Bash: club nights, one scan at the door. The bashlive.in home page with a featured event, on a purple sunburst" },
    url: "bashlive.in",
    notes: [
      {
        label: "Problem",
        text: "Clubs and community hosts need to sell tickets, run guest lists and check guests in quickly, without overselling or letting one ticket in twice.",
      },
      {
        label: "Approach",
        text: "One app with its own panel for guests, club admins, event managers, door staff and the platform team. Payments and door scans use database writes that only succeed once, so two gates or two payments can't both go through.",
      },
      {
        label: "Result",
        text: "Built alone from design to launch. Six events were listed within three days. In a load test, 10 gates admitted 1,000 guests in 88 s with no double entries.",
      },
      {
        label: "Reliability",
        text: "346 tests run on every pull request, covering 89% of the tested server code. Each deploy checks the site's health and rolls back by itself if it fails, and kill switches pause bookings or sign-ups without a redeploy.",
      },
    ],
    stack: ["Next.js 15", "React 19", "MongoDB", "Razorpay", "JWT", "DigitalOcean", "GitHub Actions", "Playwright"],
    live: "https://bashlive.in",
    embeddable: false, // bashlive.in sends X-Frame-Options: DENY, so it opens in a new tab
  },
  {
    id: "ship-legal",
    title: "ship-legal",
    year: "2026",
    kind: "Agent skill · Open source",
    line: "A skill for Claude Code, Codex and Cursor that finds the legal problems in your app's code, then drafts legal docs that match it.",
    image: { src: "/work/ship-legal.jpg", w: 2400, h: 1254, alt: "ship-legal: your policy says one thing, your code says another. A privacy policy with the word never crossed out, above a list of the services the code really sends data to" },
    url: "github.com/AmaanShikalgar/ship-legal",
    notes: [
      {
        label: "Problem",
        text: "Most policy generators ask you to tick boxes about your own app. If you built it with AI, you may not know that it records screens or sends users' names to OpenAI.",
      },
      {
        label: "Approach",
        text: "It reads the project and asks only what code can't answer. Every claim in the documents comes with its source, as file:line or “you told me”, and a separate review lists what to fix, with the smallest fix for each.",
      },
      {
        label: "Tested on real apps",
        text: "I ran it across 21 open source apps and confirmed by hand that 10 had a privacy policy leaving out a service the app uses.",
      },
      {
        label: "Limits",
        text: "It covers 83 countries and territories, and any rule not yet checked against a published source is marked. The documents are first drafts, not legal advice, and it says when an app needs a lawyer.",
      },
    ],
    stack: ["Agent Skills", "Node.js", "JavaScript", "Claude Code plugin", "GitHub Actions"],
    repo: "https://github.com/AmaanShikalgar/ship-legal",
  },
  {
    id: "deus",
    title: "Deus Clothing",
    year: "2026",
    kind: "E-commerce · Freelance, paid",
    line: "A headless storefront for a clothing brand, on Next.js and Shopify's Storefront API.",
    image: { src: "/work/deus.jpg", w: 2160, h: 1350, alt: "Deus Clothing storefront home page" },
    url: "deus-nu.vercel.app",
    notes: [
      {
        label: "Scope",
        text: "Home, collection and product pages with size variants, plus a cart drawer. The whole cart runs through one server action that handles four Shopify mutations.",
      },
      {
        label: "Speed",
        text: "Product photos go through a sharp script before upload. Measured on Vercel: 1.09 s LCP, 0.00 CLS and 8 ms INP, all rated good.",
      },
    ],
    stack: ["Next.js 15", "React 19", "TypeScript", "Shopify GraphQL", "Vercel"],
    live: "https://deus-nu.vercel.app",
    repo: "https://github.com/AmaanShikalgar/DEUS-DEMO",
  },
  {
    id: "syncchat",
    title: "SyncChat",
    year: "2026",
    kind: "Real-time · Personal project",
    line: "Chat rooms with real accounts, join codes, threaded replies, and history that survives a server restart.",
    image: { src: "/work/syncchat.jpg", w: 2400, h: 1254, alt: "SyncChat: real-time rooms, no clutter. A live room with presence, a typing indicator and a threaded reply" },
    url: "sync-chat-eight.vercel.app",
    notes: [
      {
        label: "Identity",
        text: "The WebSocket is authenticated once, with a JWT, when it connects. After that the server decides who sent a message, never the client.",
      },
      {
        label: "Resilience",
        text: "Messages live in Postgres, so a restart or redeploy loses nothing. The client retries every two seconds and disables the input while offline, so nothing fails silently.",
      },
      {
        label: "Details",
        text: "Presence and typing per room, replies that jump to the original, and edit or delete enforced server-side rather than just hidden in the UI.",
      },
    ],
    stack: ["React", "TypeScript", "Node.js", "ws", "PostgreSQL", "JWT"],
    live: "https://sync-chat-eight.vercel.app",
    repo: "https://github.com/AmaanShikalgar/SyncChat",
  },
  {
    id: "brainly",
    title: "Brainly",
    year: "2026",
    kind: "Full-stack · Personal project",
    line: "A second brain: save YouTube videos, tweets, Instagram and Reddit posts and links in one place, and share it by link.",
    image: { src: "/work/brainly.jpg", w: 2400, h: 1254, alt: "Brainly: your second brain for the internet. The dashboard with saved videos, tweets, docs and links" },
    url: "brainly-secondbrain.vercel.app",
    notes: [
      {
        label: "Content",
        text: "Paste a link and the type is detected automatically. Platforms with embeds get embeds, everything else gets an Open Graph preview scraped on the server.",
      },
      {
        label: "Backend",
        text: "Nine Express endpoints, six of them behind JWT, with bcrypt and Zod validation; deleting checks ownership. A brain can be made public through a unique hash link.",
      },
    ],
    stack: ["React", "TypeScript", "Express", "MongoDB", "JWT", "Zod"],
    live: "https://brainly-secondbrain.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/BRAINLY",
  },
];

export const moreWork = [
  {
    title: "StockFlow",
    what: "Inventory management with JWT-protected CRUD, search, filtering and sorting. Reworked queries cut typical API latency from 320 ms to 230 ms.",
    stack: "FastAPI · PostgreSQL · React",
    image: "/work/stockflow.jpg",
    live: "https://stock-flow-api.vercel.app",
    repo: "https://github.com/AmaanShikalgar/StockFlow",
  },
  {
    title: "GitHub Profile Analyzer",
    what: "API that profiles a GitHub user, works out their top language across all repos and stores it in MySQL.",
    stack: "Node · Express · MySQL",
    image: "/work/analyzer.jpg",
    live: "https://github-profile-analyzer-api-fronten.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/github-profile-analyzer-api",
  },
  {
    title: "Store Ratings",
    what: "Three roles behind one login: admins, users who rate stores 1–5, and owners who see their average.",
    stack: "React · Express · PostgreSQL",
    image: "/work/ratings.jpg",
    live: "https://client-six-cyan.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/store-rating-app",
  },
  {
    title: "CourseHub API",
    what: "Course-selling backend with separate user and admin auth, role middleware and purchases.",
    stack: "Node · Express · MongoDB",
    repo: "https://github.com/AmaanShikalgar/Course-Selling-App",
  },
];

// DocuMind's retrieval eval, copied from the project's README (run 2026-11-26, 42 answerable questions).
export const evalRuns: { config: string; hit: number; note?: "v1" | "v2" }[] = [
  { config: "Fixed + dense", hit: 74, note: "v1" },
  { config: "Fixed + BM25", hit: 79 },
  { config: "Structure + dense", hit: 81 },
  { config: "Fixed + dense + rerank", hit: 83 },
  { config: "Structure + BM25", hit: 86 },
  { config: "Fixed + BM25 + rerank", hit: 88 },
  { config: "Fixed + hybrid + rerank", hit: 88 },
  { config: "Structure + dense + rerank", hit: 90 },
  { config: "Structure + hybrid", hit: 90 },
  { config: "Fixed + hybrid", hit: 93 },
  { config: "Structure + hybrid + rerank", hit: 95, note: "v2" },
  { config: "Structure + BM25 + rerank", hit: 98 },
];

export const experience = [
  {
    when: "Jul 2026 – now",
    role: "Associate Software Engineer Intern",
    org: "CloudHub B.V.",
    where: "Remote, Netherlands",
    text: "Integrating the Wound AI and Skin AI modules into the main multi-tenant app and demoing them to clients across two release cycles. Built farm and dairy features in Flask and PostgreSQL, worked on three access-control layers (JWT, RBAC, Postgres row-level security), and triaged 40+ defects across 10+ modules, writing up each root cause.",
  },
  {
    when: "Mar – Jun 2026",
    role: "Full-Stack Developer (Freelance)",
    org: "Hivelane Ventures",
    where: "Remote",
    text: "Built Bash (bashlive.in), a ticketing and event-listing platform, alone from design to launch: bookings with Razorpay, QR tickets checked at the door, sign-in for five roles, and deploys to DigitalOcean that roll back by themselves if a health check fails.",
  },
  {
    when: "Jan 2026",
    role: "Full-Stack Developer (Freelance)",
    org: "Deus Clothing",
    where: "Remote",
    text: "Built and shipped the brand's headless Shopify storefront.",
  },
  {
    when: "Feb – May 2024",
    role: "Software Engineer Intern",
    org: "Sayu Softtech",
    where: "Ahmednagar",
    text: "UI and server-side work for two client projects in a four-person team; closed 20+ bugs through code review and sprint releases.",
  },
];

export const skills: [string, string][] = [
  ["Languages", "TypeScript, JavaScript, Python, SQL, C/C++"],
  ["Frontend", "React, Next.js, Tailwind CSS, Shopify Storefront API"],
  ["Backend", "Node.js, Express, FastAPI, Flask, REST, GraphQL, WebSockets"],
  ["Data", "PostgreSQL, MongoDB, MySQL, SQLAlchemy, Mongoose, FAISS"],
  ["Security", "JWT, RBAC, Postgres row-level security, bcrypt, Zod"],
  ["Retrieval & LLMs", "BM25, hybrid search, RRF, cross-encoder reranking, Groq / LLaMA 3, transformers.js"],
  ["Shipping", "Git, Docker, Linux, Vercel, Render"],
];

export const education = "B.E. Computer Engineering, Dr. D. Y. Patil Institute of Engineering, Management and Research, Pune. 2021–2025, CGPA 7.10.";

export const leadership = [
  "President of the Coders Club: 50+ members, 20+ juniors mentored, 8+ technical events.",
  "Smart India Hackathon: top 15 of 100+ participants with a working prototype.",
  "Community member at GDG Cloud Pune.",
];

export const publication = {
  title: "AI-Powered Resume Screening: Enhancing Efficiency and Fairness in Recruitment",
  venue: "International Journal of Novel Research and Development (IJNRD), Vol. 10, Issue 6, June 2025",
  url: "https://ijnrd.org/ijnrd/viewpaperforall?paper=IJNRD2506063",
  printUrl: "ijnrd.org · IJNRD2506063",
};

// Passages for the "Ask my resume" search live in src/data/resume-passages.json, so the
// embedding script (scripts/embed-resume.mjs) reads the same text. Re-run it after editing them.
import passages from "@/data/resume-passages.json";
export const resumePassages: { section: string; text: string }[] = passages;
