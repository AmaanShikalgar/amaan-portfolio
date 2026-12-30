"use client";

import { useEffect, useRef, useState } from "react";
import { games, genres } from "@/lib/off-duty";
import type { Scene } from "./scene";

const albums = genres.flatMap((g, genre) => g.albums.map((a) => ({ ...a, genre })));

const chip = (on: boolean) =>
  `rounded-lg border px-3 pb-1.5 pt-2 text-[15px] font-semibold leading-snug transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:px-4 md:text-[17px] ${
    on ? "border-[#f4efe6] bg-[#f4efe6] text-[#17130f]" : "border-[#fff0dc]/20 bg-[#14100d]/65 hover:bg-[#14100d]/90"
  }`;

/** The shelf page. The 3D scene does the showing; this holds the labels, links and controls around it. */
export function OffDuty() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [progress, setProgress] = useState(0);
  const [album, setAlbum] = useState(0);
  const [game, setGame] = useState(1);
  const [half, setHalf] = useState<0 | 1>(0);

  useEffect(() => {
    let gone = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./scene")
      .then((m) => {
        if (gone || !host.current) return null;
        setGame(m.FIRST_GAME);
        return m.startScene(
          host.current,
          { progress: (p) => !gone && setProgress(p), album: setAlbum, game: setGame },
          still,
        );
      })
      .then((s) => {
        if (!s) return;
        if (gone) return s.dispose();
        scene.current = s;
        setStatus("ready");
      })
      .catch((e) => {
        console.error(e);
        if (!gone) setStatus("failed"); // no WebGL: show the plain shelf instead
      });
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  if (status === "failed") return <PlainShelf />;

  const a = albums[album];
  const g = games[game];
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#15120f] text-[#f4efe6]">
      <h1 className="sr-only">Off duty: the records and games on my shelf</h1>
      <div ref={host} aria-hidden className="absolute inset-0 touch-manipulation [&>canvas]:block" />

      {status === "loading" && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="w-56 text-center text-xl" role="status">
            Stacking the shelf
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/15">
              <div className="h-full origin-left bg-[#f4efe6] transition-transform" style={{ transform: `scaleX(${progress})` }} />
            </div>
          </div>
        </div>
      )}

      <header className="pointer-events-none absolute inset-x-5 top-4 flex items-start justify-between gap-5 text-[15px] md:inset-x-10 md:top-6 md:text-[17px] [&_a]:pointer-events-auto">
        {/* #top lands on the page itself instead of replaying the opening */}
        <a href="/#top" className="link shrink-0 py-1">
          ← Amaan Shikalgar
        </a>
        {status === "ready" && (
          <div className="min-w-0 text-right" aria-live="polite">
            <p className={`truncate py-1 ${half === 1 ? "portrait:hidden" : ""}`}>
              <span className="opacity-75 portrait:hidden [@media(max-height:500px)]:hidden">On the record player: </span>
              <a href={a.link} target="_blank" rel="noreferrer" className="link font-bold">
                {a.title}, {a.artist}
              </a>
            </p>
            <p className={`truncate py-1 ${half === 0 ? "portrait:hidden" : ""}`}>
              <span className="opacity-75 portrait:hidden [@media(max-height:500px)]:hidden">On the TV: </span>
              <a href={g.link} target="_blank" rel="noreferrer" className="link font-bold">
                {g.name}
              </a>
            </p>
          </div>
        )}
      </header>

      {status === "ready" && (
        <div className="absolute inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 md:bottom-6">
          <div className="hidden gap-1.5 portrait:flex">
            {(["Music", "Games"] as const).map((label, i) => (
              <button
                key={label}
                aria-pressed={half === i}
                className={chip(half === i)}
                onClick={() => {
                  setHalf(i as 0 | 1);
                  scene.current?.view(i as 0 | 1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={`flex flex-wrap justify-center gap-1.5 ${half === 1 ? "portrait:invisible" : ""}`}>
            {genres.map((genre, i) => (
              <button key={genre.name} aria-pressed={a.genre === i} className={chip(a.genre === i)} onClick={() => scene.current?.pick(i)}>
                {genre.name}
              </button>
            ))}
          </div>

          {/* The same shelf for keyboards and screen readers: moving focus pulls the item out. */}
          <ul className="sr-only" aria-label="Records">
            {albums.map((x, i) => (
              <li key={x.slug}>
                <button onFocus={() => scene.current?.putOn(i)} onClick={() => scene.current?.putOn(i)}>
                  {x.title}, {x.artist}
                </button>
              </li>
            ))}
          </ul>
          <ul className="sr-only" aria-label="Games">
            {games.map((x, i) => (
              <li key={x.slug}>
                <button onFocus={() => scene.current?.play(i)} onClick={() => scene.current?.play(i)}>
                  {x.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}

function PlainShelf() {
  const cover = "block w-full rounded-sm";
  return (
    <main className="min-h-screen bg-[#15120f] px-5 py-8 text-[#f4efe6] md:px-10">
      <a href="/#top" className="link">
        ← Amaan Shikalgar
      </a>
      <h1 className="mt-12 text-5xl font-semibold">Off duty</h1>
      {genres.map((genre) => (
        <section key={genre.name} className="mt-12">
          <h2 className="mb-4 text-2xl font-semibold">{genre.name}</h2>
          <div className="grid grid-cols-3 gap-3 md:grid-cols-8">
            {genre.albums.map((x) => (
              <a key={x.slug} href={x.link} target="_blank" rel="noreferrer">
                <img src={`/off-duty/albums/${x.slug}.webp`} alt={`${x.title}, ${x.artist}`} loading="lazy" className={cover} />
              </a>
            ))}
          </div>
        </section>
      ))}
      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-semibold">Games</h2>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-8">
          {games.map((x) => (
            <a key={x.slug} href={x.link} target="_blank" rel="noreferrer">
              <img src={`/off-duty/games/${x.slug}-cover.webp`} alt={x.name} loading="lazy" className={cover} />
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
