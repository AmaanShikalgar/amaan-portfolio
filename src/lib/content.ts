// Everything the site says lives here. Edit this file to change the copy.

export const profile = {
  name: "Amaan Shikalgar",
  role: "Full-stack & AI engineer",
  location: "Pune, India",
  timezone: "Asia/Kolkata",
  email: "amaanshikalgar2003@gmail.com",
  github: "https://github.com/AmaanShikalgar",
  linkedin: "https://www.linkedin.com/in/amaan-shikalgar",
  resume: "/resume.pdf",
};

export const now = {
  currently: "Associate Software Engineer Intern at CloudHub B.V., integrating the Wound AI and Skin AI modules into a multi-tenant app.",
  before: "Freelance storefront for Deus Clothing. Intern at Sayu Softtech, Ahmednagar.",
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
  repo?: string;
};

export const projects: Project[] = [
  {
    id: "documind",
    title: "DocuMind",
    year: "2026",
    kind: "RAG · Personal project",
    line: "Ask questions about your PDFs and get answers that cite the exact passage, highlighted on the page.",
    image: { src: "/work/documind.jpg", w: 1440, h: 900, alt: "DocuMind's chat screen with sample PDFs and retrieval settings" },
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
    image: { src: "/work/syncchat.jpg", w: 2160, h: 1350, alt: "SyncChat sign-in screen" },
    url: "sync-chat-eight.vercel.app",
    notes: [
      {
        label: "Identity",
        text: "The WebSocket is authenticated once, with a JWT, when it connects. After that the server decides who sent a message, never the client.",
      },
      {
        label: "Resilience",
        text: "Messages live in Postgres, so a restart or redeploy loses nothing. The client reconnects with backoff and disables the input while offline, so nothing fails silently.",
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
    image: { src: "/work/brainly.jpg", w: 2160, h: 1350, alt: "Brainly sign-in screen" },
    url: "brainly-secondbrain.vercel.app",
    notes: [
      {
        label: "Content",
        text: "Paste a link and the type is detected automatically. Platforms with embeds get embeds, everything else gets an Open Graph preview scraped on the server.",
      },
      {
        label: "Backend",
        text: "Ten-plus Express endpoints with JWT, bcrypt and Zod validation; deleting checks ownership. A brain can be made public through a unique hash link.",
      },
    ],
    stack: ["React", "TypeScript", "Express", "MongoDB", "JWT", "Zod"],
    live: "https://brainly-secondbrain.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/BRAINLY",
  },
  {
    id: "stockflow",
    title: "StockFlow",
    year: "2026",
    kind: "Full-stack · Personal project",
    line: "Inventory management with protected CRUD, search, filtering and sorting.",
    image: { src: "/work/stockflow.jpg", w: 1895, h: 899, alt: "StockFlow dashboard with a product table" },
    url: "stock-flow-api.vercel.app",
    notes: [
      {
        label: "Build",
        text: "FastAPI and SQLAlchemy on PostgreSQL, with JWT auth on every product route and Pydantic validation. React on the front.",
      },
      {
        label: "Result",
        text: "Reworking the queries took typical API latency from 320 ms to 230 ms, 28% less. Deployed across Render, Neon and Vercel.",
      },
    ],
    stack: ["FastAPI", "PostgreSQL", "SQLAlchemy", "React", "JWT"],
    live: "https://stock-flow-api.vercel.app",
    repo: "https://github.com/AmaanShikalgar/StockFlow",
  },
];

export const moreWork = [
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
    when: "Jan 2026",
    role: "Freelance Full-Stack Developer",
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
  "Talks with GDG Cloud Pune and GDG On Campus on cloud, AI and software.",
];

// Passages for the "Ask my resume" search. Each one is a short, self-contained fact.
export const resumePassages: { section: string; text: string }[] = [
  { section: "Summary", text: "Full-stack engineer and 2025 B.E. Computer Engineering graduate working with React, Next.js, TypeScript, Node.js, Python and PostgreSQL. Strong in API design, debugging and root-cause analysis." },
  { section: "Looking for", text: "Looking for a full-stack or AI engineering role as a fresher." },
  { section: "CloudHub B.V.", text: "Associate Software Engineer Intern at CloudHub B.V. (remote, Netherlands) since July 2026. Integrating Wound AI and Skin AI modules into the main multi-tenant app; demoed both to clients and shipped feedback-driven fixes across 2 release cycles." },
  { section: "CloudHub B.V.", text: "Engineered farm and dairy features in Python, Flask, PostgreSQL and JavaScript, including Milk Schedule and eligibility-gated Milking Yes/No, validated on 5+ operator accounts." },
  { section: "CloudHub B.V.", text: "Secured 3 access-control layers: JWT authentication, RBAC role-based access control and PostgreSQL row-level security (RLS). Triaged 40+ defects across 10+ modules, reproducing each bug and documenting root causes." },
  { section: "Deus Clothing", text: "Freelance full-stack developer: built a headless e-commerce storefront for Deus Clothing with Next.js 15, React 19, TypeScript and the Shopify GraphQL Storefront API, with size variants and a cart drawer on one server action driving 4 mutations." },
  { section: "Deus Clothing", text: "Optimized images with a sharp script; measured 1.09 s LCP, 0.00 CLS and 8 ms INP on Vercel, with all Core Web Vitals performance metrics rated good." },
  { section: "Sayu Softtech", text: "Software Engineer Intern at Sayu Softtech, Ahmednagar, Feb to May 2024. Delivered UI and server-side updates for 2 client projects in JavaScript, HTML, CSS and SQL, closing 20+ bugs in a 4-member team with code reviews and sprint releases." },
  { section: "DocuMind", text: "DocuMind RAG PDF assistant: rebuilt the retrieval pipeline from a 74% to a 95% hit-rate with structure-aware PDF chunking, hybrid BM25 + FAISS search with Reciprocal Rank Fusion, and TinyBERT cross-encoder reranking, benchmarked on 48 questions across 3 PDFs." },
  { section: "DocuMind", text: "DocuMind ships two engines: a FastAPI + Docker server with SQLite observability (p50/p95 latency, query log), and a browser engine using transformers.js and ONNX for fully client-side retrieval at 95% parity, deployed on Vercel." },
  { section: "SyncChat", text: "SyncChat real-time chat platform with React, TypeScript, Node.js, WebSockets, PostgreSQL and JWT: 10+ concurrent users across multiple rooms, presence indicators, typing status and threaded replies, deployed on Vercel and Render with schema migrations and auto-reconnect." },
  { section: "Brainly", text: "Brainly second brain app: React and TypeScript interface with 20+ reusable components, dark/light theming and embeds from 4 content platforms; 10+ Express REST endpoints with JWT, bcrypt and Zod validation, Open Graph scraping and role-based authorization on MongoDB." },
  { section: "StockFlow", text: "StockFlow inventory management system with FastAPI, PostgreSQL and React: JWT auth and 10+ REST endpoints; optimized queries to cut API latency 28% from 320 ms to 230 ms. Deployed on Render, Neon PostgreSQL and Vercel." },
  { section: "Skills", text: "Languages: TypeScript, JavaScript, Python, SQL, C and C++. Frontend: React, Next.js, Tailwind CSS, HTML5, CSS3. Backend: Node.js, Express.js, Flask, FastAPI, REST APIs, GraphQL, WebSockets." },
  { section: "Skills", text: "Databases: PostgreSQL, MongoDB, MySQL, SQLAlchemy, Mongoose, FAISS. Tools and deployment: Git, GitHub, Docker, Linux, Postman, Vercel, Render." },
  { section: "Skills", text: "AI and LLM: RAG, BM25 + FAISS hybrid search, RRF, cross-encoder reranking, Groq and LLaMA 3 APIs, Sentence Transformers, transformers.js." },
  { section: "Education", text: "B.E. Computer Engineering at Dr. D. Y. Patil Institute of Engineering, Management and Research, Pune, 2021 to 2025, CGPA 7.10." },
  { section: "Leadership", text: "President of the Coders Club: led 50+ members, mentored 20+ juniors and hosted 8+ technical events." },
  { section: "Leadership", text: "Smart India Hackathon: ranked top 15 among 100+ participants with a functional prototype built under strict deadlines." },
  { section: "Leadership", text: "GDG Cloud Pune and GDG On Campus: represented 2 developer communities through cloud, AI and software talks." },
];
