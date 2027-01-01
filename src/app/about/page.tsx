import type { Metadata } from "next";
import { experience, profile, projects, publication } from "@/lib/content";
import { faq, intro, quickFacts } from "@/lib/facts";
import { SITE, UPDATED, UPDATED_AT } from "@/lib/site";

const title = "About Amaan Shikalgar: full-stack & AI engineer in Pune";
const description =
  "Who Amaan Shikalgar is, in short: full-stack and AI engineer in Pune, India. Work, projects, education and how to get in touch.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/about" },
  openGraph: {
    title,
    description,
    type: "profile",
    url: "/about",
    images: [{ url: "/og-desk.jpg", width: 1200, height: 630, type: "image/jpeg" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": `${SITE}/about#page`,
  url: `${SITE}/about`,
  name: title,
  description,
  dateModified: UPDATED_AT,
  inLanguage: "en",
  isPartOf: { "@id": `${SITE}/#website` },
  mainEntity: { "@id": `${SITE}/#person` },
  author: { "@id": `${SITE}/#person` },
};

export default function AboutPage() {
  const updated = new Date(UPDATED).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="border-b border-rule">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between px-5 md:px-10">
          {/* A full page load on purpose: the home page's opening is set up before first paint. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="py-2 font-pixel text-xl leading-none">
            Amaan Shikalgar
          </a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="link-under text-sm">
            See the portfolio
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1080px] px-5 pb-28 pt-14 md:px-10 md:pt-20">
        <article>
          <div className="grid items-start gap-10 md:grid-cols-12 md:gap-x-10">
            <div className="md:col-span-8">
              <h1 className="font-serif text-5xl leading-[0.95] md:text-7xl">About Amaan Shikalgar</h1>
              <p className="mt-8 text-xl leading-relaxed md:text-2xl md:leading-relaxed">{intro}</p>
              <p className="label mt-5">
                Last updated <time dateTime={UPDATED}>{updated}</time>
              </p>
            </div>
            <figure className="max-w-[260px] rotate-2 bg-white p-3 pb-4 shadow-lg md:col-span-4 md:justify-self-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/desk/me.webp" width={236} height={236} alt="Amaan Shikalgar, full-stack and AI engineer from Pune" className="block aspect-square w-full object-cover" />
              <figcaption className="mt-3 text-center font-hand text-2xl leading-none">that&apos;s me</figcaption>
            </figure>
          </div>

          <h2 className="mt-20 font-serif text-4xl md:text-5xl">Quick facts</h2>
          <dl className="mt-6 border-t border-ink">
            {quickFacts.map(([k, v]) => (
              <div key={k} className="grid gap-1 border-b border-rule py-4 text-[17px] leading-relaxed sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="font-semibold">{k}</dt>
                <dd className="text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-20 font-serif text-4xl md:text-5xl">Questions and answers</h2>
          <div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {faq.map((f) => (
              <section key={f.q}>
                <h3 className="text-xl font-semibold leading-snug">{f.q}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-ink-2">{f.a}</p>
              </section>
            ))}
          </div>

          <h2 className="mt-20 font-serif text-4xl md:text-5xl">Projects</h2>
          <ul className="mt-6 border-t border-ink">
            {projects.map((p) => (
              <li key={p.id} className="grid gap-1 border-b border-rule py-5 text-[17px] leading-relaxed sm:grid-cols-[10rem_1fr] sm:gap-4">
                <h3 className="font-semibold">
                  <a href={p.live ?? p.repo} target="_blank" rel="noreferrer" className="link-under">
                    {p.title}
                  </a>
                </h3>
                <div>
                  <p>{p.line}</p>
                  <p className="label mt-1">
                    {p.kind}, {p.year}. {p.stack.join(", ")}.
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <h2 className="mt-20 font-serif text-4xl md:text-5xl">Work so far</h2>
          <ul className="mt-6 border-t border-ink">
            {experience.map((e) => (
              <li key={e.org} className="grid gap-1 border-b border-rule py-5 text-[17px] leading-relaxed sm:grid-cols-[10rem_1fr] sm:gap-4">
                <p className="text-muted">{e.when}</p>
                <div>
                  <h3 className="font-semibold">
                    {e.role}, {e.org}
                  </h3>
                  <p className="mt-1 text-ink-2">{e.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[17px] leading-relaxed text-ink-2">
            Published:{" "}
            <a href={publication.url} target="_blank" rel="noreferrer" className="link-under text-ink">
              {publication.title}
            </a>
            , {publication.venue}.
          </p>

          <h2 className="mt-20 font-serif text-4xl md:text-5xl">Find Amaan</h2>
          <p className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-[17px]">
            {[
              ["Email", `mailto:${profile.email}`],
              ["GitHub", profile.github],
              ["LinkedIn", profile.linkedin],
              ["X", profile.x],
              ["Instagram", profile.instagram],
              ["Resume (PDF)", profile.resume],
            ].map(([label, href]) => (
              <a key={label} href={href} rel="me" className="link-under">
                {label}
              </a>
            ))}
          </p>
        </article>
      </main>
    </>
  );
}
