"use client";

import { profile, projects } from "@/lib/content";
import { SITE } from "@/lib/site";

export function PrintButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      Print this issue
    </button>
  );
}

// Only appears on paper: the first page of the printed issue.
// Page numbers as they come out of Chrome/Edge on A4. DocuMind takes two pages (the eval chart).
// Re-check them by printing to PDF after big content changes.
const PAGES: Record<string, number> = { documind: 3, bash: 5, "ship-legal": 7, deus: 9, syncchat: 10, brainly: 11 };
const ABOUT_PAGE = 13;

export function PrintCover() {
  const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date());
  return (
    <div className="print-only">
      <div className="cover">
        <div className="flex items-start justify-between border-b border-ink pb-3">
          <span className="label !text-ink">The Portfolio</span>
          <span className="label !text-ink" suppressHydrationWarning>
            Issue 01 · {month}
          </span>
        </div>

        <div>
          <p className="label mb-6">{profile.role} · {profile.location}</p>
          <p className="font-serif text-[64pt] leading-[0.9]">
            Amaan
            <br />
            Shikalgar<span className="text-signal">.</span>
          </p>
          <p className="mt-8 max-w-[24ch] font-serif text-[22pt] italic leading-tight text-ink-2">
            Web apps built end to end, and the tools that make them useful.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 border-t border-ink pt-4">
          <div>
            <p className="label mb-3">In this issue</p>
            <ol className="space-y-1 font-serif text-[13pt]">
              {projects.map((p) => (
                <li key={p.id} className="flex justify-between gap-4">
                  <span>{p.title}</span>
                  <span className="text-muted">{PAGES[p.id]}</span>
                </li>
              ))}
              <li className="flex justify-between gap-4">
                <span>About, experience & tools</span>
                <span className="text-muted">{ABOUT_PAGE}</span>
              </li>
            </ol>
          </div>
          <div className="self-end text-right text-[9pt] leading-relaxed text-ink-2">
            <p>{profile.email}</p>
            <p>{profile.github.replace("https://", "")}</p>
            <p>{profile.linkedin.replace("https://www.", "")}</p>
            <p className="mt-2 font-mono text-[7pt] uppercase tracking-widest text-muted">
              Read online at {SITE.replace("https://", "")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
