import type { Project } from "@/lib/content";
import { Shot } from "./live-window";

export function ProjectBlock({
  project,
  children,
}: {
  project: Project;
  children?: React.ReactNode;
}) {
  return (
    <article id={project.id} className="border-t border-ink pt-6">
      <header className="mb-10 grid gap-y-3 md:grid-cols-12 md:gap-x-8">
        <h3 className="font-serif text-5xl leading-[0.95] md:col-span-7 md:text-7xl">{project.title}</h3>
        <div className="flex flex-col gap-1 md:col-span-5 md:items-end md:text-right">
          <span className="label">{project.kind}</span>
          <span className="label">{project.year}</span>
        </div>
      </header>

      <Shot project={project} />

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-4">
          <p className="font-serif text-2xl leading-snug md:text-[1.75rem]">{project.line}</p>
          <p className="mt-6 text-sm text-muted">{project.stack.join(" · ")}</p>
          <div className="mt-4 flex gap-5 text-sm">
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
        <dl className="grid content-start gap-x-10 gap-y-7 md:grid-cols-2 lg:col-span-7 lg:col-start-6">
          {project.notes.map((n) => (
            <div key={n.label}>
              <dt className="mb-1 font-semibold">{n.label}</dt>
              <dd className="text-[17px] leading-relaxed text-ink-2">{n.text}</dd>
            </div>
          ))}
        </dl>
      </div>

      {children && <div className="mt-14">{children}</div>}
    </article>
  );
}
