import Image from "next/image";
import type { Project } from "@/lib/content";

// macOS window controls: close, minimise, zoom. Their symbols show when the cluster is hovered.
const LIGHTS = [
  { fill: "#ff5f57", ring: "#e2463f", glyph: "M3 3l4 4M7 3l-4 4" },
  { fill: "#febc2e", ring: "#e1a116", glyph: "M2.5 5h5" },
  { fill: "#28c840", ring: "#14ae2c", glyph: "M3 6.6V3h3.6zM7 3.4V7H3.4z", solid: true },
];

function TrafficLights() {
  return (
    <span aria-hidden className="group/lights flex items-center gap-2">
      {LIGHTS.map((l) => (
        <span
          key={l.fill}
          className="grid h-3 w-3 place-items-center rounded-full"
          style={{ background: l.fill, boxShadow: `inset 0 0 0 0.5px ${l.ring}` }}
        >
          <svg viewBox="0 0 10 10" className="h-2 w-2 opacity-0 transition-opacity group-hover/lights:opacity-100">
            <path
              d={l.glyph}
              fill={l.solid ? "rgba(0,0,0,0.55)" : "none"}
              stroke={l.solid ? "none" : "rgba(0,0,0,0.55)"}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </svg>
        </span>
      ))}
    </span>
  );
}

function Shot({ project }: { project: Project }) {
  const img = (
    <figure className="overflow-hidden rounded-md border border-ink/15 bg-paper-2 shadow-[0_30px_60px_-30px_rgba(22,21,19,0.35)]">
      <div className="flex h-8 items-center border-b border-ink/10 bg-paper px-3">
        <TrafficLights />
        {project.url && <span className="ml-4 truncate font-mono text-[10px] text-muted">{project.url}</span>}
      </div>
      <Image
        src={project.image.src}
        width={project.image.w}
        height={project.image.h}
        alt={project.image.alt}
        sizes="(min-width: 1024px) 760px, 100vw"
        className="block h-auto w-full transition duration-700 group-hover:scale-[1.015]"
      />
    </figure>
  );
  return project.live ? (
    <a href={project.live} target="_blank" rel="noreferrer" className="group block" aria-label={`Open ${project.title}`}>
      {img}
    </a>
  ) : (
    img
  );
}

export function ProjectBlock({
  project,
  index,
  children,
}: {
  project: Project;
  index: number;
  children?: React.ReactNode;
}) {
  return (
    <article id={project.id} className="border-t border-ink pt-6">
      <header className="mb-10 grid gap-y-3 md:grid-cols-12 md:gap-x-8">
        <span className="font-mono text-xs text-muted md:col-span-1">{String(index + 1).padStart(2, "0")}</span>
        <h3 className="font-serif text-5xl leading-[0.95] md:col-span-6 md:text-7xl">{project.title}</h3>
        <div className="flex flex-col gap-1 md:col-span-5 md:items-end md:text-right">
          <span className="label">{project.kind}</span>
          <span className="label">{project.year}</span>
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-7 lg:col-start-1">
          <Shot project={project} />
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          <p className="font-serif text-2xl leading-snug">{project.line}</p>
          <dl className="mt-8 space-y-5">
            {project.notes.map((n) => (
              <div key={n.label}>
                <dt className="label mb-1">{n.label}</dt>
                <dd className="text-[15px] leading-relaxed text-ink-2">{n.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-sm text-muted">{project.stack.join(" · ")}</p>
          <div className="mt-5 flex gap-5 text-sm">
            {project.live && (
              <a href={project.live} target="_blank" rel="noreferrer" className="link-under" data-print-url={project.url}>
                Visit site ↗
              </a>
            )}
            {project.repo && (
              <a href={project.repo} target="_blank" rel="noreferrer" className="link-under">
                Source ↗
              </a>
            )}
          </div>
        </div>
      </div>

      {children && <div className="mt-14">{children}</div>}
    </article>
  );
}
