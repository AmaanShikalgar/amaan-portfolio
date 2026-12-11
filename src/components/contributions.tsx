// A year of GitHub contributions, drawn in the site's own ink instead of GitHub green.
// Read on the server from GitHub's public calendar (no token), refreshed once a day.
// If GitHub changes the markup or is unreachable, the figure is simply left out.

const USER = "AmaanShikalgar";
const CELL = 11;
const GAP = 3;
const LEFT = 26;
const TOP = 18;

type Day = { date: string; level: number; count: number };

async function loadDays(): Promise<Day[] | null> {
  try {
    const res = await fetch(`https://github.com/users/${USER}/contributions`, {
      next: { revalidate: 86_400 },
      headers: { "user-agent": "portfolio-site" },
    });
    if (!res.ok) return null;
    const html = await res.text();

    const counts = new Map<string, number>();
    for (const m of html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
      const n = /^(\d+) contribution/.exec(m[2]);
      counts.set(m[1], n ? Number(n[1]) : 0);
    }
    const days: Day[] = [];
    for (const m of html.matchAll(/data-date="([\d-]+)" id="(contribution-day-component-[\d-]+)" data-level="(\d)"/g)) {
      days.push({ date: m[1], level: Number(m[3]), count: counts.get(m[2]) ?? 0 });
    }
    days.sort((a, b) => a.date.localeCompare(b.date));
    return days.length > 300 ? days : null;
  } catch {
    return null;
  }
}

const fill = ["var(--color-paper-2)", "#c9c2b4", "#8f887b", "#3d3a35", "var(--color-signal)"];
const fmtDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const fmtMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const fmtShortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export async function ContributionGraph() {
  const days = await loadDays();
  if (!days) return null;

  const first = Date.parse(days[0].date + "T00:00:00Z");
  const startSunday = first - new Date(first).getUTCDay() * 86_400_000;
  const placed = days.map((d) => {
    const t = Date.parse(d.date + "T00:00:00Z");
    return { ...d, t, col: Math.floor((t - startSunday) / (7 * 86_400_000)), row: new Date(t).getUTCDay() };
  });
  const weeks = placed[placed.length - 1].col + 1;
  const width = LEFT + weeks * (CELL + GAP);
  const height = TOP + 7 * (CELL + GAP);

  // Month labels on the first week that starts in a new month.
  const months: { col: number; label: string }[] = [];
  let lastMonth = -1;
  for (const d of placed) {
    const m = new Date(d.t).getUTCMonth();
    if (d.row === 0 && m !== lastMonth) {
      if (d.col < weeks - 2) months.push({ col: d.col, label: fmtMonth.format(d.t) });
      lastMonth = m;
    }
  }

  const total = days.reduce((s, d) => s + d.count, 0);
  const activeDays = days.filter((d) => d.count > 0).length;
  const best = placed.reduce((a, b) => (b.count > a.count ? b : a));
  const byMonth = new Map<string, number>();
  for (const d of placed) byMonth.set(d.date.slice(0, 7), (byMonth.get(d.date.slice(0, 7)) ?? 0) + d.count);
  const [bestMonth, bestMonthCount] = [...byMonth].reduce((a, b) => (b[1] > a[1] ? b : a));

  return (
    <figure className="mt-24 md:mt-32">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-ink pb-4">
        <div>
          <p className="label mb-2">A year on GitHub</p>
          <p className="font-serif text-4xl leading-none md:text-5xl">
            {total.toLocaleString("en-IN")} <em>contributions</em>
          </p>
        </div>
        <dl className="grid w-full grid-cols-3 gap-4 text-sm sm:flex sm:w-auto sm:gap-8">
          <div>
            <dt className="label">Active days</dt>
            <dd className="mt-1 whitespace-nowrap font-serif text-xl md:text-2xl">{activeDays}</dd>
          </div>
          <div>
            <dt className="label">Top month</dt>
            <dd className="mt-1 whitespace-nowrap font-serif text-xl md:text-2xl">
              {fmtMonth.format(Date.parse(bestMonth + "-01T00:00:00Z"))}{" "}
              <span className="text-base text-muted">{bestMonthCount}</span>
            </dd>
          </div>
          <div>
            <dt className="label">Top day</dt>
            <dd className="mt-1 whitespace-nowrap font-serif text-xl md:text-2xl">
              {fmtShortDay.format(best.t)} <span className="text-base text-muted">{best.count}</span>
            </dd>
          </div>
        </dl>
      </div>

      <a
        href={`https://github.com/${USER}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`${total} GitHub contributions in the last year. Open my GitHub profile.`}
        className="block overflow-x-auto pb-2 [direction:rtl]"
      >
        {/* On narrow screens the graph keeps a readable size and scrolls; rtl makes it open on the latest weeks. */}
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[640px] [direction:ltr]"
          role="img"
          aria-hidden
        >
          {months.map((m) => (
            <text
              key={m.col}
              x={LEFT + m.col * (CELL + GAP)}
              y={10}
              className="fill-muted font-mono"
              fontSize={9}
              letterSpacing="0.06em"
            >
              {m.label.toUpperCase()}
            </text>
          ))}
          {[1, 3, 5].map((r) => (
            <text key={r} x={0} y={TOP + r * (CELL + GAP) + 9} className="fill-muted font-mono" fontSize={8}>
              {["", "MON", "", "WED", "", "FRI"][r]}
            </text>
          ))}
          {placed.map((d) => (
            <rect
              key={d.date}
              x={LEFT + d.col * (CELL + GAP)}
              y={TOP + d.row * (CELL + GAP)}
              width={CELL}
              height={CELL}
              rx={1.5}
              fill={fill[d.level]}
            >
              <title>{`${d.count || "No"} contribution${d.count === 1 ? "" : "s"} on ${fmtDay.format(d.t)}`}</title>
            </rect>
          ))}
        </svg>
      </a>

      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span>
          Commits, pull requests and issues across public and private repositories, last 12 months. Updated daily.
        </span>
        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider">
          Less
          {fill.map((f, i) => (
            <span key={i} className="h-2.5 w-2.5 rounded-[1.5px]" style={{ background: f }} />
          ))}
          More
        </span>
      </figcaption>
    </figure>
  );
}
