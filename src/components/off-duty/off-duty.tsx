"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { genres } from "@/lib/off-duty";
import type { Backdrop, Player, TitleBox } from "./player";

const albums = genres.flatMap((g, genre) => g.albums.map((a) => ({ ...a, genre })));
const cover = (slug: string) => `/off-duty/albums/${slug}.webp`;

/** The record player: pick a kind of music, and one of my records goes on. */
export function OffDuty() {
  const stage = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const player = useRef<Player | null>(null);
  const drop = useRef(0); // the timer until the needle lands
  const showTitle = useRef(0);
  const now = useRef(-1);
  const isPlaying = useRef(false);

  const [current, setCurrent] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [titled, setTitled] = useState(false);
  const [plain, setPlain] = useState(false); // no WebGL: a still cover instead of the player
  const [floods, setFloods] = useState<(Backdrop & { id: number })[]>([]);
  const [box, setBox] = useState<TitleBox | null>(null);

  const setOn = useCallback((on: boolean) => {
    isPlaying.current = on;
    setPlaying(on);
    player.current?.setPlaying(on);
  }, []);

  const sound = useCallback(() => {
    const a = audio.current;
    if (!a || !isPlaying.current) return;
    a.muted = false;
    a.play().catch((e: Error) => {
      if (e.name !== "AbortError") setOn(false); // blocked or offline: show Play, so it can be tried again
    });
  }, [setOn]);

  const putOn = useCallback(
    (i: number) => {
      const a = audio.current!;
      clearTimeout(drop.current);
      clearTimeout(showTitle.current);
      now.current = i;
      isPlaying.current = true;
      setCurrent(i);
      setPlaying(true);
      setTitled(false);
      // Browsers only allow sound started by a tap, so it starts here, silent, until the needle lands.
      a.src = albums[i].preview;
      a.muted = true;
      a.play().catch(() => {});
      const wait = (player.current?.putOn(i) ?? 0) * 1000;
      showTitle.current = window.setTimeout(() => setTitled(true), Math.max(0, wait - 1300));
      drop.current = window.setTimeout(() => {
        a.currentTime = 0;
        sound();
      }, wait);
    },
    [sound],
  );

  const next = useCallback(() => {
    const row = albums.map((_, i) => i).filter((i) => albums[i].genre === albums[now.current].genre);
    putOn(row[(row.indexOf(now.current) + 1) % row.length]);
  }, [putOn]);

  const pick = (genre: number) => {
    const row = albums.map((_, i) => i).filter((i) => albums[i].genre === genre && i !== now.current);
    putOn(row[Math.floor(Math.random() * row.length)]);
  };

  const toggle = useCallback(() => {
    clearTimeout(drop.current);
    if (isPlaying.current) {
      audio.current!.pause();
      setOn(false);
    } else {
      setOn(true);
      audio.current!.muted = true;
      audio.current!.play().catch(() => {});
      drop.current = window.setTimeout(sound, player.current ? 900 : 0);
    }
  }, [setOn, sound]);

  useEffect(() => {
    let gone = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    import("./player")
      .then(({ createPlayer }) => {
        if (gone) return null;
        return createPlayer(
          stage.current!,
          albums.map((a) => ({ src: cover(a.slug), genre: a.genre })),
          {
            backdrop: (b) => setFloods((f) => [...f.slice(-1), { ...b, id: id++ }]),
            titleBox: setBox,
            chooseRecord: putOn,
            toggle,
          },
          still,
        );
      })
      .then((p) => {
        if (!p) return;
        if (gone) return p.dispose();
        player.current = p;
        // someone was quicker than the download: put their record on now
        if (now.current >= 0) putOn(now.current);
      })
      .catch((e) => {
        console.error(e);
        if (!gone) setPlain(true);
      });
    const a = audio.current!;
    return () => {
      gone = true;
      clearTimeout(drop.current);
      clearTimeout(showTitle.current);
      a.pause();
      player.current?.dispose();
      player.current = null;
    };
  }, [putOn, toggle]);

  const album = current >= 0 ? albums[current] : null;
  const dark = floods.at(-1)?.dark ?? false;

  return (
    <main className="off-duty" data-on={album ? "" : undefined} data-dark={dark ? "" : undefined}>
      <h1 className="sr-only">Off duty: what I listen to</h1>
      <div aria-hidden>
        {floods.map((f) => (
          <i key={f.id} className="off-duty-flood" style={{ background: f.colour, "--x": `${f.x}px`, "--y": `${f.y}px` } as React.CSSProperties} />
        ))}
      </div>
      {plain && album && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover(album.slug)} alt="" className="off-duty-still" />
      )}
      <div ref={stage} aria-hidden className="off-duty-stage" />

      <header className="off-duty-top">
        {/* #top lands on the page itself instead of replaying the opening */}
        <a href="/#top">← Amaan Shikalgar</a>
        {album && (
          <nav aria-label="Kinds of music">
            {genres.map((g, i) => (
              <button key={g.name} aria-pressed={album.genre === i} onClick={() => pick(i)}>
                {g.name}
              </button>
            ))}
          </nav>
        )}
      </header>

      <div className="off-duty-ask" inert={!!album}>
        <h2>What do you want to hear?</h2>
        {genres.map((g, i) => (
          <button key={g.name} onClick={() => pick(i)}>
            {g.name}
          </button>
        ))}
      </div>

      {album && (
        <section className="off-duty-now" data-in={titled ? "" : undefined} style={plain ? undefined : (box ?? undefined)} aria-live="polite">
          <h2>{titled && album.song}</h2>
          <p>{titled && `${album.artist}, ${album.title}`}</p>
          <div>
            <button onClick={toggle}>{playing ? "Pause" : "Play"}</button>
            <button onClick={next}>Next record</button>
            <a href={album.link} target="_blank" rel="noreferrer">
              Full album
            </a>
          </div>
        </section>
      )}
      <audio ref={audio} preload="auto" onEnded={next} />
    </main>
  );
}
