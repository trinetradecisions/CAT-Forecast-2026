export const CONTACT_EMAIL = "dasari.chanukya23@gmail.com";

export const DISCLAIMER =
  "We wrote these questions before CAT 2026 as a forecast, from patterns in past papers. They're practice questions, not the real CAT 2026 paper.";

// A calm note, not a warning: the brand keeps coral for real warnings only. Sizes to its content.
export function Disclaimer({ compact = false }) {
  return (
    <aside
      role="note"
      aria-label="About these questions"
      className={`flex gap-3 self-start rounded-lg border border-rule bg-card text-ink-soft ${compact ? "px-4 py-3 text-[14px]" : "px-5 py-4 text-[15px]"} leading-relaxed`}
    >
      <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-accent/50 font-serif text-[12px] font-bold text-accent">i</span>
      <p>
        <strong className="font-semibold text-ink">Practice, not the real paper. </strong>
        {DISCLAIMER}
      </p>
    </aside>
  );
}

export function PageHeader({ kicker, title, children, aside }) {
  return (
    <header className="mb-10 grid gap-6 sm:mb-12 lg:grid-cols-[1fr_auto] lg:items-end">
      <div>
        {/* `kicker` is kept in the API but not shown: the menu already names the page. */}
        <h1 className="text-[34px] text-ink sm:text-[44px]">{title}</h1>
        {children && <div className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-soft sm:text-lg">{children}</div>}
      </div>
      {aside && <div className="justify-self-start lg:justify-self-end">{aside}</div>}
    </header>
  );
}

export function Pill({ children, tone = "plain" }) {
  const tones = {
    plain: "border-rule text-ink-soft bg-card",
    accent: "border-accent/25 text-accent bg-accent-soft",
    good: "border-good/25 text-good bg-good-soft",
    warn: "border-warn/25 text-warn bg-warn-soft",
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${tones[tone]}`}>{children}</span>;
}

export function DifficultyPill({ level }) {
  const tone = { Easy: "good", Medium: "accent", Hard: "warn" }[level] || "plain";
  return <Pill tone={tone}>{level}</Pill>;
}

// Thin proportional bar (used for predicted weightage). Purely static, no animation.
export function Bar({ value, max, label }) {
  const pct = Math.max(2, Math.min(100, (value / max) * 100));
  return (
    <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-rule-soft" role="img" aria-label={label}>
      <span className="absolute inset-y-0 left-0 rounded-full bg-accent/70" style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Loading({ error }) {
  if (error) return <p className="text-warn">Could not load data: {error}</p>;
  return (
    <div className="min-h-[75vh] space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-32 rounded bg-rule-soft" />
      <div className="h-10 w-2/3 rounded bg-rule-soft" />
      <div className="h-4 w-1/2 rounded bg-rule-soft" />
    </div>
  );
}

export function SectionTitle({ id, children, meta }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-rule pb-3">
      <h2 id={id} className="text-[26px]">{children}</h2>
      {meta && <span className="shrink-0 text-sm text-muted tnum">{meta}</span>}
    </div>
  );
}

// Plain text with paragraphs, line breaks and simple markdown pipe tables (used in DILR set data).
export function RichText({ text, className = "" }) {
  if (!text) return null;
  const blocks = text.split(/\n\s*\n/);
  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        if (lines.length >= 2 && lines.every((l) => l.trim().startsWith("|"))) {
          const rows = lines
            .filter((l) => !/^\|\s*-+/.test(l.trim()))
            .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
          const [head, ...body] = rows;
          return (
            <div key={i} className="overflow-x-auto rounded-md border border-rule">
              <table className="min-w-full border-collapse text-[14px]">
                <thead className="bg-paper">
                  <tr>{head.map((h, j) => <th key={j} className={`border-b border-rule px-3 py-2 font-semibold ${j ? "text-right" : "text-left"}`}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {body.map((r, k) => (
                    <tr key={k} className="even:bg-paper/60">
                      {r.map((c, j) => <td key={j} className={`border-b border-rule-soft px-3 py-1.5 ${j ? "text-right tnum" : ""}`}>{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <p key={i} className="whitespace-pre-line">{block}</p>;
      })}
    </div>
  );
}
