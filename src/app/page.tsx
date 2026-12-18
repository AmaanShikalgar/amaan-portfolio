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

        <Guestbook />
      </main>

      {/* Contact. The landscape's sky was cut out, so the footer's cobalt is its sky and the picture runs
          straight into the page. */}
      <footer id="contact" className="mt-32 overflow-hidden bg-[#1b3fa0] text-paper md:mt-44">
        <div className="relative z-10 mx-auto max-w-[1320px] px-5 pt-24 md:px-10 md:pt-32">
          <p className="label mb-6 !text-paper/60">03 · Contact</p>
          <h2 className="max-w-[14ch] font-serif text-6xl leading-[0.95] md:text-8xl">
            Hiring, or building something? <em className="text-[#ffb59a]">Say hello.</em>
          </h2>
          <a
            href={`mailto:${profile.email}`}
            className="mt-10 inline-block break-all font-serif text-[1.35rem] underline sm:text-3xl decoration-paper/40 decoration-1 underline-offset-8 transition hover:decoration-[#ffb59a] md:text-5xl"
          >
            {profile.email}
          </a>
        </div>
        <picture className="no-print mt-4 block md:-mt-[2vw]">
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
        <div className="bg-ink">
          <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-6 px-5 py-6 text-sm md:flex-row md:px-10">
            <div className="flex gap-6">
              <a href={profile.github} target="_blank" rel="noreferrer" className="link" data-print-url="github.com/AmaanShikalgar">
                GitHub
              </a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="link" data-print-url="linkedin.com/in/amaan-shikalgar">
                LinkedIn
              </a>
              <a href={profile.resume} target="_blank" rel="noreferrer" className="link no-print">
                Resume (PDF)
              </a>
              <PrintButton className="link no-print" />
            </div>
            <p className="text-paper/50">Built with Next.js. Set in Instrument Serif and Inter Tight.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
