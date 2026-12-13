"use client";

import { useEffect, useState } from "react";
import { profile } from "@/lib/content";
import { NavMascot } from "./nav-mascot";

const CLOCKS = [{ label: "India", name: "India", timeZone: profile.timezone }];

function useClocks() {
  const [times, setTimes] = useState<string[]>([]);
  useEffect(() => {
    const fmts = CLOCKS.map(
      (c) => new Intl.DateTimeFormat("en-GB", { timeZone: c.timeZone, hour: "2-digit", minute: "2-digit", hour12: false }),
    );
    const tick = () => setTimes(fmts.map((f) => f.format(new Date())));
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);
  return times;
}

const nav = [
  ["Work", "#work"],
  ["Ask", "#ask"],
  ["About", "#about"],
  ["Contact", "#contact"],
];

export function Header() {
  const times = useClocks();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled ? "border-b border-rule bg-paper/85 backdrop-blur-md" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-5 md:px-10">
        <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
          <a href="#top" className="py-2 font-serif text-xl leading-none">
            Amaan Shikalgar
          </a>
          <NavMascot />
        </div>
        <div className="flex items-center gap-6 text-sm md:gap-8">
          <nav className="hidden gap-6 sm:flex" aria-label="Sections">
            {nav.map(([label, href]) => (
              <a key={href} href={href} className="link text-ink-2 hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
          <span className="label hidden items-center gap-3 md:flex" suppressHydrationWarning>
            {CLOCKS.map((c, i) => (
              <span key={c.label} title={times[i] ? `${times[i]} in ${c.name}` : undefined}>
                {i > 0 && <span className="mr-3 text-ink/25">/</span>}
                {c.label}
                {times[i] && ` · ${times[i]}`}
              </span>
            ))}
          </span>
          <a
            href={profile.resume}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-ink px-3.5 py-1.5 text-paper transition hover:bg-signal"
          >
            Resume
          </a>
        </div>
      </div>
    </header>
  );
}
