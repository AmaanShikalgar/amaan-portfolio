// Plain questions and answers about Amaan, shown on /about and in /llms.txt.
// Each answer stands on its own, so a search engine or AI assistant can quote it without the rest of the page.
import { profile } from "@/lib/content";

export const intro =
  "Amaan Shikalgar is a full-stack and AI engineer from Pune, India. Amaan builds web apps end to end, mostly with TypeScript, React, Next.js, Node.js, Python and PostgreSQL, and works as an Associate Software Engineer Intern at CloudHub B.V., a Dutch company, remotely.";

export const quickFacts: [string, string][] = [
  ["Name", "Amaan Shikalgar"],
  ["Work", "Full-stack and AI engineer"],
  ["Based in", "Pune, Maharashtra, India"],
  ["Now", "Associate Software Engineer Intern, CloudHub B.V. (since July 2026)"],
  ["Studied", "B.E. Computer Engineering, Dr. D. Y. Patil Institute of Engineering, Management and Research, Pune (2021–2025)"],
  ["Looking for", "A full-stack or AI engineering role"],
];

export const faq: { q: string; a: string }[] = [
  {
    q: "What does Amaan Shikalgar do?",
    a: "Amaan Shikalgar builds web apps from the database to the screen. At CloudHub B.V., Amaan integrates the Wound AI and Skin AI modules into a multi-tenant app and works on its access control: JWT sign-in, role permissions and Postgres row-level security.",
  },
  {
    q: "What has Amaan Shikalgar built?",
    a: "Amaan's main projects are DocuMind, a PDF question-answering tool that cites the exact passage; Bash (bashlive.in), a ticketing platform for club nights and events in India; ship-legal, an open source skill that checks an app's code for legal problems; the Deus Clothing storefront; SyncChat, a real-time chat app; and Brainly, a tool for saving links and posts.",
  },
  {
    q: "Who built Bash (bashlive.in)?",
    a: "Amaan Shikalgar built Bash alone, from design to launch, as a freelance developer for Hivelane Ventures between March and June 2026. It handles listings, bookings, QR tickets and check-in at the door. In a load test, 10 gates admitted 1,000 guests in 88 seconds with no double entries.",
  },
  {
    q: "What AI work has Amaan Shikalgar done?",
    a: "Amaan built DocuMind, a retrieval-augmented generation (RAG) tool for PDFs. Changing how it splits, searches and ranks text raised the share of questions where it finds the right passage from 74% to 95%, measured on the same set of hand-written questions. Amaan also published a paper on AI-powered resume screening in IJNRD in June 2025.",
  },
  {
    q: "Is Amaan Shikalgar open to work?",
    a: `Yes. Amaan is looking for a full-stack or AI engineering role. The best way to get in touch is by email at ${profile.email} or on LinkedIn at linkedin.com/in/amaan-shikalgar.`,
  },
  {
    q: "Is it Amaan, Aman or Amman Shikalgar?",
    a: "It's Amaan, spelled A-m-a-a-n. It sometimes gets typed as Aman or Amman Shikalgar. Other people share the name too: this is the site of the software engineer from Pune, who is AmaanShikalgar on GitHub and amaan-shikalgar on LinkedIn.",
  },
];
