// A plain-text summary for AI assistants that look for /llms.txt. Google ignores it; it only repeats what /about says.
import { profile, projects } from "@/lib/content";
import { faq, intro, quickFacts } from "@/lib/facts";
import { SITE, UPDATED } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const text = [
    `# ${profile.name}`,
    `> ${intro}`,
    `Last updated: ${UPDATED}`,
    `## Pages\n- [Portfolio](${SITE}/): projects, how each one works, and experience\n- [About](${SITE}/about): short facts and answers\n- [Resume](${SITE}${profile.resume}): one-page PDF`,
    `## Facts\n${quickFacts.map(([k, v]) => `- ${k}: ${v}`).join("\n")}`,
    `## Projects\n${projects.map((p) => `- [${p.title}](${p.live ?? p.repo}): ${p.line}`).join("\n")}`,
    `## Questions\n${faq.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}`,
    `## Profiles\n${[profile.github, profile.linkedin, profile.x, profile.instagram].map((u) => `- ${u}`).join("\n")}`,
  ].join("\n\n");
  return new Response(text + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
