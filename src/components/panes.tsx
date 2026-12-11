"use client";

import { useState } from "react";
import {
  education,
  experience,
  leadership,
  metrics,
  profile,
  projects,
  skills,
  type Project,
} from "@/lib/content";

function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-dim">{children}</p>;
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted">{children}</span>
  );
}

function LinkButton({ href, children, primary }: { href: string; children: React.ReactNode; primary?: boolean }) {
  return (
    <a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      className={
        primary
          ? "inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-ink transition hover:opacity-90"
          : "inline-flex items-center gap-2 rounded-md border border-line-2 px-3.5 py-2 text-xs text-fg transition hover:border-fg"
      }
    >
      {children}
    </a>
  );
}

export function ProjectPane({ project }: { project: Project }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-dim">
          {project.kind === "featured" ? "Featured" : "More work"} · {project.year}
        </p>
        <h2 className="mt-2 font-sans text-3xl font-semibold tracking-tight">{project.title}</h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">{project.summary}</p>
      </div>

      {project.stat && (
        <div className="flex items-baseline gap-3 border-y border-line py-4">
          <span className="font-sans text-4xl font-semibold text-accent">{project.stat.value}</span>
          <span className="text-xs uppercase tracking-widest text-muted">{project.stat.label}</span>
        </div>
      )}

      <ul className="space-y-3 text-sm leading-relaxed">
        {project.points.map((p) => (
          <li key={p} className="flex gap-3">
            <span className="mt-[0.55em] h-1 w-1 shrink-0 bg-accent" />
            <span>{p}</span>
          </li>
        ))}
      </ul>

      <div>
        <Label>Stack</Label>
        <div className="flex flex-wrap gap-1.5">
          {project.stack.map((s) => (
            <Chip key={s}>{s}</Chip>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {project.live && (
          <LinkButton href={project.live} primary>
            Open live ↗
          </LinkButton>
        )}
        {project.repo && <LinkButton href={project.repo}>Source on GitHub ↗</LinkButton>}
      </div>
    </div>
  );
}

export function AboutPane() {
  return (
    <div className="space-y-7">
      <div>
        <h2 className="font-sans text-3xl font-semibold tracking-tight">{profile.name}</h2>
        <p className="mt-1 text-sm text-muted">
          {profile.role} · {profile.location}
        </p>
      </div>
      <p className="text-sm leading-relaxed">{profile.intro}</p>
      <p className="text-sm leading-relaxed text-muted">
        Right now I&apos;m interning at CloudHub B.V., integrating AI modules into a multi-tenant app secured with
        JWT, RBAC and PostgreSQL Row-Level Security. Outside work I ship side projects end to end, from schema to
        deploy, and measure them: hit-rates, latency, Core Web Vitals.
      </p>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line">
        {metrics.map((m) => (
          <div key={m.label} className="bg-panel p-4">
            <p className="font-sans text-2xl font-semibold text-accent">{m.value}</p>
            <p className="mt-1 text-xs text-fg">{m.label}</p>
            <p className="mt-0.5 text-[11px] text-dim">{m.note}</p>
          </div>
        ))}
      </div>

      <div>
        <Label>Education</Label>
        <p className="text-sm">{education.degree}</p>
        <p className="text-sm text-muted">
          {education.school}, {education.place}
        </p>
        <p className="mt-1 text-xs text-dim">
          {education.when} · {education.grade}
        </p>
      </div>

      <div>
        <Label>Leadership</Label>
        <ul className="space-y-3">
          {leadership.map((l) => (
            <li key={l.title} className="text-sm">
              <span className="text-fg">{l.title}.</span> <span className="text-muted">{l.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ExperiencePane() {
  return (
    <ol className="relative space-y-8 border-l border-line pl-6">
      {experience.map((e, i) => (
        <li key={e.org} className="relative">
          <span
            className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-bg ${
              i === 0 ? "bg-accent" : "bg-line-2"
            }`}
          />
          <p className="text-[11px] uppercase tracking-[0.18em] text-dim">
            {e.when} · {e.where}
          </p>
          <h3 className="mt-1.5 font-sans text-lg font-semibold">{e.role}</h3>
          <p className="text-sm text-muted">{e.org}</p>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed">
            {e.points.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="text-dim">›</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export function StackPane() {
  return (
    <div className="space-y-1 text-sm">
      <p className="text-dim">{"{"}</p>
      {skills.map((g, i) => (
        <div key={g.group} className="pl-5">
          <span className="text-accent">&quot;{g.group}&quot;</span>
          <span className="text-dim">: [</span>
          <div className="flex flex-wrap gap-x-2 gap-y-1 py-1 pl-5">
            {g.items.map((s, j) => (
              <span key={s}>
                <span className="text-fg">&quot;{s}&quot;</span>
                {j < g.items.length - 1 && <span className="text-dim">,</span>}
              </span>
            ))}
          </div>
          <span className="text-dim">]{i < skills.length - 1 ? "," : ""}</span>
        </div>
      ))}
      <p className="text-dim">{"}"}</p>
    </div>
  );
}

export function ContactPane() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  const rows = [
    { k: "email", v: profile.email, href: `mailto:${profile.email}` },
    { k: "github", v: profile.github.replace("https://", ""), href: profile.github },
    { k: "linkedin", v: profile.linkedin.replace("https://www.", ""), href: profile.linkedin },
  ];

  return (
    <div className="space-y-6">
      <div className="text-sm">
        <p>
          <span className="text-accent">$</span> ./contact.sh
        </p>
        <p className="mt-2 text-muted">
          {profile.status}. Based in {profile.location}, happy to work remotely across time zones. The fastest way to
          reach me is email.
        </p>
      </div>

      <div className="divide-y divide-line rounded-lg border border-line">
        {rows.map((r) => (
          <a
            key={r.k}
            href={r.href}
            target={r.href.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer"
            className="group flex items-center justify-between gap-4 px-4 py-3 text-sm transition hover:bg-bg-2"
          >
            <span className="w-20 shrink-0 text-dim">{r.k}</span>
            <span className="min-w-0 flex-1 truncate">{r.v}</span>
            <span className="text-dim transition group-hover:translate-x-0.5 group-hover:text-accent">↗</span>
          </a>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-ink transition hover:opacity-90"
        >
          {copied ? "Copied ✓" : "Copy email"}
        </button>
        <LinkButton href={`mailto:${profile.email}?subject=Hello%20Amaan`}>Write an email</LinkButton>
        <LinkButton href={profile.resume}>Resume (PDF) ↗</LinkButton>
      </div>
    </div>
  );
}

export function ArchivePane({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <div className="text-sm">
      <div className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-line pb-2 text-[11px] uppercase tracking-[0.18em] text-dim">
        <span>Name</span>
        <span>Year</span>
      </div>
      {projects.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onOpen(p.id)}
          className="grid w-full grid-cols-[1fr_auto] gap-x-4 border-b border-line py-3 text-left transition hover:bg-bg-2"
        >
          <span>
            <span className="text-fg">{p.title}</span>
            <span className="ml-2 text-xs text-dim">{p.stack.slice(0, 3).join(" · ")}</span>
          </span>
          <span className="text-dim">{p.year}</span>
        </button>
      ))}
    </div>
  );
}
