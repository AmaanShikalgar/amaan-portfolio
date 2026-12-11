// Everything the site says lives here. Edit this file to change the copy.

export const profile = {
  name: "Amaan Shikalgar",
  handle: "amaan",
  role: "Full-stack & AI engineer",
  location: "Pune, India",
  coords: "18.52°N 73.86°E",
  timezone: "Asia/Kolkata",
  tzLabel: "IST · UTC+5:30",
  status: "Open to full-stack / AI engineering roles",
  headline: "I build full-stack products and the AI that runs inside them.",
  intro:
    "Full-stack engineer and 2025 B.E. Computer Engineering graduate. I work across React/Next.js, TypeScript, Node.js, Python and PostgreSQL, and I care most about the boring parts that make software hold up: API design, access control, debugging and root-cause analysis.",
  email: "amaanshikalgar2003@gmail.com",
  github: "https://github.com/AmaanShikalgar",
  resume: "/resume.pdf",
  // TODO: replace with your exact LinkedIn profile URL.
  linkedin: "https://www.linkedin.com/in/amaanshikalgar",
};

export const metrics = [
  { value: "95%", label: "RAG hit-rate", note: "DocuMind AI v2, up from 74%" },
  { value: "1.09s", label: "LCP", note: "Deus storefront, all Web Vitals good" },
  { value: "−28%", label: "API latency", note: "StockFlow, 320 → 230 ms" },
  { value: "40+", label: "defects triaged", note: "CloudHub, across 10+ modules" },
];

export type Project = {
  id: string;
  file: string;
  title: string;
  kind: "featured" | "extra";
  year: string;
  summary: string;
  stack: string[];
  points: string[];
  stat?: { value: string; label: string };
  live?: string;
  repo?: string;
};

export const projects: Project[] = [
  {
    id: "documind",
    file: "documind-v2.py",
    title: "DocuMind AI v2",
    kind: "featured",
    year: "2026",
    summary:
      "Chat with any PDF. Answers come only from your document, with two retrieval engines: one on a server and one fully in the browser.",
    stack: ["Python", "FastAPI", "React", "FAISS", "BM25", "TinyBERT", "transformers.js", "Docker"],
    points: [
      "Rebuilt the RAG pipeline from a 74% to a 95% hit-rate: structure-aware PDF chunking, hybrid BM25 + FAISS search merged with Reciprocal Rank Fusion, and TinyBERT cross-encoder reranking.",
      "Benchmarked on 48 questions across 3 PDFs, so every change was measured rather than guessed.",
      "Server engine: FastAPI + Docker with SQLite observability (p50/p95 latency, query log).",
      "Browser engine: transformers.js + ONNX for fully client-side retrieval at 95% parity, deployed free on Vercel.",
    ],
    stat: { value: "74 → 95%", label: "hit-rate" },
    live: "https://frontend-five-eta-rszde1se60.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/DocuMindAI",
  },
  {
    id: "syncchat",
    file: "syncchat.ts",
    title: "SyncChat",
    kind: "featured",
    year: "2026",
    summary:
      "Real-time chat with real accounts, named rooms you create or join with a code, and history that survives a server restart.",
    stack: ["React", "TypeScript", "Node.js", "WebSockets", "PostgreSQL", "JWT"],
    points: [
      "Real-time platform sustaining 10+ concurrent users across multiple rooms.",
      "Presence indicators, typing status and threaded replies over WebSockets.",
      "PostgreSQL persistence with schema migrations; the browser reconnects on its own.",
      "Deployed on Vercel (client) and Render (server).",
    ],
    stat: { value: "10+", label: "concurrent users" },
    live: "https://sync-chat-eight.vercel.app",
    repo: "https://github.com/AmaanShikalgar/SyncChat",
  },
  {
    id: "brainly",
    file: "brainly.tsx",
    title: "Brainly: Second Brain",
    kind: "featured",
    year: "2026",
    summary:
      "Save, organise and share content from YouTube, Twitter, Instagram, Reddit, documents and links, with public brain-sharing by link.",
    stack: ["React", "TypeScript", "Node.js", "Express", "MongoDB", "JWT", "Zod"],
    points: [
      "React/TypeScript interface with 20+ reusable components, dark/light theming and embeds from 4 content platforms.",
      "10+ Express REST endpoints with JWT, bcrypt and Zod validation.",
      "Open Graph scraping for link previews and role-based authorization on MongoDB.",
    ],
    stat: { value: "20+", label: "components" },
    live: "https://brainly-secondbrain.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/BRAINLY",
  },
  {
    id: "stockflow",
    file: "stockflow.sql",
    title: "StockFlow",
    kind: "featured",
    year: "2026",
    summary:
      "Inventory management with protected CRUD, search, filtering and sorting, on a FastAPI + PostgreSQL backend.",
    stack: ["FastAPI", "PostgreSQL", "React", "JWT", "Neon", "Render"],
    points: [
      "Full-stack inventory system with JWT auth and 10+ REST endpoints.",
      "Optimised queries to cut API latency 28%, from 320 ms to 230 ms.",
      "Deployed on Render, Neon PostgreSQL and Vercel.",
    ],
    stat: { value: "−28%", label: "latency" },
    live: "https://stock-flow-api.vercel.app",
    repo: "https://github.com/AmaanShikalgar/StockFlow",
  },
  {
    id: "deus",
    file: "deus-storefront.tsx",
    title: "Deus Clothing Storefront",
    kind: "featured",
    year: "2026",
    summary:
      "Paid freelance work: a headless clothing storefront on Next.js and the Shopify Storefront API.",
    stack: ["Next.js 15", "React 19", "TypeScript", "Shopify GraphQL", "Vercel"],
    points: [
      "3 page types with size variants and a cart drawer, all driven by 1 server action handling 4 cart mutations.",
      "Images optimised with a sharp script.",
      "Measured 1.09 s LCP, 0.00 CLS and 8 ms INP on Vercel; every Core Web Vital rated good.",
    ],
    stat: { value: "1.09s", label: "LCP" },
    live: "https://deus-nu.vercel.app",
    repo: "https://github.com/AmaanShikalgar/DEUS-DEMO",
  },
  {
    id: "analyzer",
    file: "gh-analyzer.js",
    title: "GitHub Profile Analyzer API",
    kind: "extra",
    year: "2025",
    summary:
      "REST API that fetches a GitHub profile, works out insights such as top language across all repos, and stores them in MySQL.",
    stack: ["Node.js", "Express", "MySQL", "Axios", "GitHub API"],
    points: [
      "UPSERT logic, so re-analysing a profile updates the stored row instead of duplicating it.",
      "Endpoints to list all stored profiles or fetch one by username.",
      "Token support for the GitHub API's higher rate limit (5,000 req/hr instead of 60).",
    ],
    live: "https://github-profile-analyzer-api-fronten.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/github-profile-analyzer-api",
  },
  {
    id: "ratings",
    file: "store-ratings.jsx",
    title: "Store Ratings App",
    kind: "extra",
    year: "2025",
    summary:
      "Role-based app where users rate stores from 1 to 5, built for the Roxiler Systems full-stack intern challenge.",
    stack: ["React", "Vite", "Node.js", "Express", "PostgreSQL"],
    points: [
      "One login, three roles: admin dashboard with totals and filters, users who search and rate, and store owners who see their average.",
      "Validation enforced on both client and server.",
      "Every table sorts by any column, ascending or descending.",
    ],
    live: "https://client-six-cyan.vercel.app/",
    repo: "https://github.com/AmaanShikalgar/store-rating-app",
  },
  {
    id: "coursehub",
    file: "coursehub.js",
    title: "CourseHub LMS API",
    kind: "extra",
    year: "2025",
    summary: "Backend for a course-selling platform with separate user and admin flows.",
    stack: ["Node.js", "Express", "MongoDB", "Mongoose", "JWT", "Zod"],
    points: [
      "User and admin auth with bcrypt hashing and JWT.",
      "Role-based middleware guards admin course create, update and delete.",
      "Purchase flow and purchased-course listing, with Zod request validation.",
    ],
    repo: "https://github.com/AmaanShikalgar/Course-Selling-App",
  },
];

export const experience = [
  {
    role: "Associate Software Engineer Intern",
    org: "CloudHub B.V.",
    where: "Remote · Netherlands",
    when: "Jul 2026 – now",
    points: [
      "Integrating the Wound AI and Skin AI modules into the main multi-tenant app; demoed both to clients and shipped feedback-driven fixes across 2 release cycles.",
      "Engineered farm and dairy features (Python, Flask, PostgreSQL, JS), including Milk Schedule and eligibility-gated Milking Yes/No, validated on 5+ operator accounts.",
      "Secured 3 access-control layers (JWT, RBAC, PostgreSQL Row-Level Security) and triaged 40+ defects across 10+ modules, documenting each root cause.",
    ],
  },
  {
    role: "Freelance Full-Stack Developer",
    org: "Deus Clothing",
    where: "Remote",
    when: "Jan 2026",
    points: [
      "Built and shipped the brand's headless Shopify storefront on Next.js 15 (see deus-storefront.tsx).",
    ],
  },
  {
    role: "Software Engineer Intern",
    org: "Sayu Softtech (OPC) Pvt. Ltd.",
    where: "Ahmednagar · India",
    when: "Feb – May 2024",
    points: [
      "Delivered UI and server-side updates for 2 client projects in JavaScript, HTML, CSS and SQL.",
      "Closed 20+ bugs in a 4-person team through code reviews and sprint releases.",
    ],
  },
];

export const skills: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "SQL", "C/C++"] },
  { group: "Frontend", items: ["React", "Next.js", "Tailwind CSS", "HTML5", "CSS3", "Shopify Storefront API"] },
  { group: "Backend", items: ["Node.js", "Express", "Flask", "FastAPI", "REST", "GraphQL", "WebSockets"] },
  { group: "Data", items: ["PostgreSQL", "MongoDB", "MySQL", "SQLAlchemy", "Mongoose", "FAISS"] },
  { group: "Security", items: ["JWT", "RBAC", "Postgres RLS", "bcrypt", "Zod"] },
  { group: "AI / LLM", items: ["RAG", "BM25 + FAISS hybrid", "RRF", "Cross-encoder reranking", "Groq / LLaMA 3", "Sentence Transformers", "transformers.js"] },
  { group: "Tools", items: ["Git", "Docker", "Linux", "Postman", "Vercel", "Render"] },
];

export const education = {
  school: "Dr. D. Y. Patil Institute of Engineering, Management and Research",
  place: "Pune",
  degree: "B.E. Computer Engineering",
  when: "2021 – 2025",
  grade: "CGPA 7.10",
};

export const leadership = [
  { title: "President, Coders Club", text: "Led 50+ members, mentored 20+ juniors and hosted 8+ technical events." },
  { title: "Smart India Hackathon", text: "Top 15 of 100+ participants with a working prototype built under a hard deadline." },
  { title: "GDG Cloud Pune & GDG On Campus", text: "Represented 2 developer communities through cloud, AI and software talks." },
];
