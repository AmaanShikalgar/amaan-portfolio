import Image from "next/image";
import { AskResume } from "@/components/ask-resume";
import { ContributionGraph } from "@/components/contributions";
import { DocuMindGalaxy } from "@/components/documind-galaxy";
import { DocuMindWalkthrough } from "@/components/documind-walkthrough";
import { EvalChart } from "@/components/eval-chart";
import { Guestbook } from "@/components/guestbook";
import { Header } from "@/components/header";
import { HeroMascot } from "@/components/hero-mascot";
import { PrintButton, PrintCover } from "@/components/print-edition";
import { CardDeck } from "@/components/card-deck";
import { ProjectBlock } from "@/components/project";
import { ScrollHero } from "@/components/hero/scroll-hero";
import { StatusBoard } from "@/components/status-board";
import { education, experience, leadership, moreWork, now, profile, projects, publication, skills } from "@/lib/content";

function SectionHead({ n, title, aside }: { n: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-14 flex flex-wrap items-end justify-between gap-4 md:mb-20">
      <h2 className="font-serif text-6xl leading-none md:text-8xl">
        <span className="mr-4 align-top font-mono text-xs text-muted md:text-sm">{n}</span>
        {title}
      </h2>
      {aside}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <PrintCover />
      <Header />
      <ScrollHero />
      <main id="top" className="mx-auto max-w-[1320px] px-5 md:px-10">
        {/* Intro */}
        <section className="flex min-h-[92svh] flex-col justify-end pb-14 pt-28 md:pb-20">
          {/* Phones: the mascot is a byline beside the role. md+: he stands at the end of the headline, sized
              in the headline's own em so he scales with it. */}
          <div className="relative">
            <div className="mb-6 flex items-end gap-4 md:mb-8 md:block">
              <div className="reveal shrink-0 text-[clamp(3rem,9vw,8.75rem)] [animation-delay:200ms] md:absolute md:bottom-0 md:right-0 md:translate-x-[16%] md:translate-y-[7%]">
                <HeroMascot />
              </div>
              <p className="reveal label pb-3 md:pb-0">
                Full-stack & AI engineer<br className="md:hidden" />
                <span className="hidden md:inline"> · </span>Pune, India
              </p>
            </div>
            <h1 className="reveal relative max-w-[16ch] font-serif text-[clamp(3rem,9vw,8.75rem)] leading-[0.92] tracking-[-0.02em]">
              I build web apps end to end, and the tools that make them <em className="text-signal">useful.</em>
            </h1>
          </div>
          <div className="reveal mt-14 grid gap-8 border-t border-rule pt-6 text-[15px] leading-relaxed [animation-delay:120ms] md:grid-cols-12 md:gap-x-8">
            <div className="md:col-span-4">
              <p className="label mb-2">Now</p>
              <p className="text-ink-2">{now.currently}</p>
            </div>
            <div className="md:col-span-3">
              <p className="label mb-2">Before</p>
              <p className="text-ink-2">{now.before}</p>
            </div>
            <div className="md:col-span-3">
              <p className="label mb-2">Looking for</p>
              <p className="text-ink-2">{now.looking}</p>
            </div>
            <div className="flex items-end md:col-span-2 md:justify-end">
              <a href="#work" className="link text-sm">
                Selected work ↓
              </a>
            </div>
          </div>
        </section>

        {/* Ask my resume */}
        <section id="ask" className="no-print border-t border-ink py-24 md:py-32">
          <div className="mb-12 grid gap-6 md:grid-cols-12 md:gap-x-8">
            <div className="md:col-span-6">
              <p className="label mb-4">Try it</p>
              <h2 className="font-serif text-5xl leading-[0.95] md:text-7xl">
                Ask my resume <em>anything.</em>
              </h2>
            </div>
            <p className="max-w-md self-end text-[15px] leading-relaxed text-ink-2 md:col-span-5 md:col-start-8">
              Ask what you&apos;d ask in an interview: a skill, a tool, a project, even what sport I play. The same kind of search I built for DocuMind ranks my
              resume three ways, live in your browser: by exact words, by meaning, and by both combined.
            </p>
          </div>
          <AskResume />
        </section>

        {/* Work */}
        <section id="work" className="pt-24 md:pt-32">
          <SectionHead
            n="01"
            title="Selected work"
            aside={<p className="no-print label max-w-[22ch] text-right">Five projects, all live. Click a screenshot to open it.</p>}
          />
          <div className="space-y-28 md:space-y-40">
            {projects.map((p, i) => (
              <ProjectBlock key={p.id} project={p} index={i}>
                {p.id === "documind" ? (
                  <div className="space-y-16">
                    <DocuMindWalkthrough />
                    <DocuMindGalaxy />
                    <EvalChart />
                  </div>
                ) : null}
              </ProjectBlock>
            ))}
          </div>
        </section>

        {/* Live status of every backend */}
        <section className="no-print pt-32 md:pt-44" aria-label="Project status">
          <StatusBoard />
        </section>

        {/* More */}
        <section className="pt-24 md:pt-32">
          <div className="mb-8 flex items-baseline justify-between border-b border-ink pb-4">
            <h2 className="font-serif text-4xl md:text-5xl">Also built</h2>
            <a href={profile.github} target="_blank" rel="noreferrer" className="link-under text-sm">
              Everything on GitHub ↗
            </a>
          </div>
          {/* overflow-x-clip: a thrown card leaves the screen without adding a sideways scrollbar. */}
          <div className="no-print overflow-x-clip pb-6">
            <CardDeck items={moreWork} />
          </div>
          {/* Paper can't be swiped: the printed issue lists them all. */}
          <div className="print-only">
            <ul>
              {moreWork.map((m) => (
                <li key={m.title} className="group relative grid gap-2 border-b border-rule py-6 md:grid-cols-12 md:gap-x-8">
                  <h3 className="font-serif text-2xl md:col-span-4">{m.title}</h3>
                  <p className="text-[15px] leading-relaxed text-ink-2 md:col-span-5">{m.what}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm md:col-span-3 md:flex-col md:items-end">
                    <span className="text-muted">{m.stack}</span>
                    <span className="flex gap-4">
                      {m.live && (
                        <a href={m.live} target="_blank" rel="noreferrer" className="link-under">
                          Live ↗
                        </a>
                      )}
                      <a href={m.repo} target="_blank" rel="noreferrer" className="link-under">
                        Source ↗
                      </a>
                    </span>
                  </div>
                  {m.image && (
                    <Image
                      src={m.image}
                      alt=""
                      width={2160}
                      height={1350}
                      sizes="320px"
                      className="pointer-events-none absolute right-[28%] top-1/2 z-10 hidden w-72 -translate-y-1/2 rotate-2 rounded border border-ink/15 opacity-0 shadow-xl transition duration-300 group-hover:rotate-0 group-hover:opacity-100 lg:block"
                    />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* About */}
        <section id="about" className="pt-32 md:pt-44">
          <SectionHead n="02" title="About" />
          <div className="grid gap-16 md:grid-cols-12 md:gap-x-8">
            <div className="space-y-14 md:col-span-6 md:self-center">
              <div className="space-y-6 font-serif text-2xl leading-snug md:text-[1.75rem]">
              <p>
                I graduated in Computer Engineering in 2025 and have spent most of the time since shipping things people
                can actually open: a storefront for a paying client, a chat app that survives restarts, and a PDF search
                tool I kept measuring until it found the right passage 95% of the time.
              </p>
              <p className="text-ink-2">
                At CloudHub I work on a multi-tenant product where access control matters, so a lot of my days are JWT,
                RBAC and Postgres row-level security, and tracking bugs back to their cause.
              </p>
              </div>
              <div>
                <p className="label mb-4 border-b border-rule pb-2">Education & community</p>
                <p className="text-[15px] leading-relaxed text-ink-2">{education}</p>
                <ul className="mt-3 space-y-1.5 text-[15px] leading-relaxed text-ink-2">
                  {leadership.map((l) => (
                    <li key={l}>— {l}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="label mb-4 border-b border-rule pb-2">Publication</p>
                <a
                  href={publication.url}
                  target="_blank"
                  rel="noreferrer"
                  className="link-under font-serif text-xl leading-snug"
                  data-print-url={publication.printUrl}
                >
                  {publication.title} ↗
                </a>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{publication.venue}</p>
              </div>
            </div>

            <div className="space-y-12 md:col-span-5 md:col-start-8">
              <div>
                <p className="label mb-4 border-b border-rule pb-2">Experience</p>
                <ol className="space-y-7">
                  {experience.map((e) => (
                    <li key={e.org}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <h3 className="font-medium">
                          {e.role}, {e.org}
                        </h3>
                        <span className="font-mono text-xs text-muted">{e.when}</span>
                      </div>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{e.text}</p>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <p className="label mb-4 border-b border-rule pb-2">Tools I use</p>
                <dl className="space-y-2.5 text-[15px]">
                  {skills.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3">
                      <dt className="text-muted">{k}</dt>
                      <dd className="text-ink-2">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

            </div>
          </div>

          <ContributionGraph />
        </section>

        {/* Pune in ink, full bleed. Its paper was made transparent, so only the ink sits on the page's own
            cream; the bottom fades out so the street has no hard edge. */}
        <figure className="no-print relative left-1/2 mt-24 w-screen -translate-x-1/2 md:mt-32">
          <picture>
            <source media="(min-width: 768px)" srcSet="/plates/pune-2000.webp" />
            <img
              src="/plates/pune-1200.webp"
              alt="Pen-and-ink drawing of an old Pune street: a banyan tree, wooden balconies, an auto-rickshaw, a temple spire and the fort on the hill, under an orange sun."
              width={2000}
              height={667}
              loading="lazy"
              decoding="async"
              className="block h-auto min-h-[240px] w-full object-cover object-[60%_100%] [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]"
            />
          </picture>
          <figcaption className="mx-auto mt-2 max-w-[1320px] px-5 md:px-10">
            <p className="label">Plate II · Pune, India</p>
            <p className="mt-1 font-serif text-lg italic text-ink-2 md:text-2xl">Where all of this gets built.</p>
          </figcaption>
        </figure>

        <Guestbook />
      </main>

      {/* Contact. The landscape's sky was cut out, so the footer's cobalt is its sky and the picture runs
          straight into the page; the top fades in from the cream page so there's no hard edge. */}
      <footer id="contact" className="overflow-hidden bg-[#1b3fa0] text-paper md:mt-24">
        <div aria-hidden="true" className="no-print h-24 bg-[linear-gradient(in_oklab_to_bottom,var(--paper),#1b3fa0)] md:h-32" />
        <div className="relative z-10 mx-auto max-w-[1320px] px-5 pt-4 md:px-10 md:pt-8">
          <p className="label mb-6 !text-paper/60">03 · Contact</p>
          <h2 className="max-w-[14ch] font-serif text-6xl leading-[0.95] md:text-8xl">
            Hiring, or building something? <em className="text-[#ffb59a]">Say hello.</em>
          </h2>
          <a
            href={`mailto:${profile.email}`}
            className="mt-10 inline-block break-all font-serif text-[1.35rem] underline decoration-paper/40 decoration-1 underline-offset-8 transition hover:decoration-[#ffb59a] sm:text-3xl md:text-5xl"
          >
            {profile.email}
          </a>

          <div className="mt-20 grid gap-12 md:mt-28 md:grid-cols-12 md:gap-x-8">
            <div className="md:col-span-5">
              <p className="font-serif text-3xl">{profile.name}</p>
              <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-paper/75">
                {profile.role} in {profile.location}. I build web apps end to end, and the tools that make them useful.
              </p>
              <div className="mt-8 flex gap-5">
                <a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="opacity-85 transition hover:opacity-100">
                  <svg viewBox="0 0 24 24" className="size-6 fill-current"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" /></svg>
                </a>
                <a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="opacity-85 transition hover:opacity-100">
                  <svg viewBox="0 0 24 24" className="size-6 fill-current"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" /></svg>
                </a>
                <a href={`mailto:${profile.email}`} aria-label="Email" className="opacity-85 transition hover:opacity-100">
                  <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth={1.8}><rect x="2.5" y="4.5" width="19" height="15" rx="2" /><path d="m3 6 9 7 9-7" /></svg>
                </a>
              </div>
            </div>
            <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-[15px] md:col-span-5 md:col-start-8">
              <div>
                <p className="mb-5 font-medium">Sections</p>
                <ul className="space-y-3 text-paper/75">
                  <li><a href="#work" className="transition hover:text-paper">Work</a></li>
                  <li><a href="#ask" className="transition hover:text-paper">Ask my resume</a></li>
                  <li><a href="#about" className="transition hover:text-paper">About</a></li>
                  <li><a href="#top" className="transition hover:text-paper">Back to top</a></li>
                </ul>
              </div>
              <div>
                <p className="mb-5 font-medium">Elsewhere</p>
                <ul className="space-y-3 text-paper/75">
                  <li><a href={profile.github} target="_blank" rel="noreferrer" className="transition hover:text-paper" data-print-url="github.com/AmaanShikalgar">GitHub</a></li>
                  <li><a href={profile.linkedin} target="_blank" rel="noreferrer" className="transition hover:text-paper" data-print-url="linkedin.com/in/amaan-shikalgar">LinkedIn</a></li>
                  <li className="no-print"><a href={profile.resume} target="_blank" rel="noreferrer" className="transition hover:text-paper">Resume (PDF)</a></li>
                  <li className="no-print"><PrintButton className="transition hover:text-paper" /></li>
                </ul>
              </div>
            </nav>
          </div>

          <div className="mt-16 flex flex-col justify-between gap-2 border-t border-paper/25 pt-6 text-sm text-paper/75 md:mt-20 md:flex-row">
            <p>Designed and built by {profile.name}. Set in Instrument Serif and Inter Tight.</p>
            <p>© {new Date().getFullYear()} {profile.name}</p>
          </div>
        </div>
        <picture className="no-print -mt-2 block md:-mt-[3vw]">
          <source media="(min-width: 768px)" srcSet="/footer/landscape-1728.webp" />
          <img
            src="/footer/landscape-1080.webp"
            alt=""
            width={1728}
            height={576}
            loading="lazy"
            decoding="async"
            className="block h-auto min-h-[280px] w-full object-cover object-[56%_100%]"
          />
        </picture>
      </footer>
    </>
  );
}
