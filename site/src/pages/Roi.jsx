import { useMemo, useState } from "react";
import { useData } from "../lib/data.js";
import { computeRoi, money } from "../lib/roi.js";
import { CONTACT_EMAIL, Loading, Pill } from "../components/ui.jsx";

const DEFAULTS = { salary: 8, raise: 10, postRaise: 10, living: 1.5, horizon: 10, loanShare: 0, loanRate: 10, loanYears: 7 };
const AREAS = [
  ["consulting", "Consulting"], ["finance", "Finance & banking"], ["marketing", "Sales & marketing"],
  ["tech", "Tech, product & analytics"], ["operations", "Operations & manufacturing"], ["general", "General management"], ["hr", "HR"],
];
const AREA_NAME = Object.fromEntries(AREAS);
const CATS = [["All", "All"], ["IIM", "IIMs"], ["Private", "Private"], ["Government", "Govt (non-IIM)"]];
const SORTS = { fit: "Best match for me", net: "Highest net gain", payback: "Fastest payback", cost: "Lowest total cost", salary: "Highest salary" };

const fitOf = (c, areas) => (c.fit && areas.length ? areas.reduce((t, a) => t + (c.fit[a] || 0), 0) : null);

export default function Roi() {
  const { data, error } = useData("colleges");
  const [f, setF] = useState(DEFAULTS);
  const [areas, setAreas] = useState([]);
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState("net");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);

  const inp = { ...f, salary: (Number(f.salary) || 0) * 1e5, living: (Number(f.living) || 0) * 1e5,
                raise: Number(f.raise) || 0, postRaise: Number(f.postRaise) || 0, loanShare: Number(f.loanShare) || 0,
                loanRate: Number(f.loanRate) || 0, loanYears: Number(f.loanYears) || 0 };

  const { rows, all } = useMemo(() => {
    if (!data) return { rows: [], all: [] };
    const all = data[0].colleges.map((c) => ({ c, r: computeRoi(c, inp), fit: fitOf(c, areas) })).filter((x) => x.r);
    // Best match: half your fit (share of the batch placed in your areas), half the money (net gain), each scaled 0-1.
    const maxFit = Math.max(1, ...all.map((x) => x.fit ?? 0)), maxGain = Math.max(1, ...all.map((x) => x.r.net));
    all.forEach((x) => { x.match = areas.length ? 0.5 * ((x.fit ?? 0) / maxFit) + 0.5 * (Math.max(0, x.r.net) / maxGain) : null; });
    const rows = all.filter((x) => (cat === "All" || x.c.category === cat) && x.c.name.toLowerCase().includes(q.trim().toLowerCase()));
    const key = {
      fit: (x) => -x.match, net: (x) => -x.r.net, payback: (x) => x.r.payback ?? 1e9,
      cost: (x) => x.r.cost, salary: (x) => -x.r.basis.value,
    }[sort === "fit" && !areas.length ? "net" : sort];
    rows.sort((a, b) => key(a) - key(b));
    return { rows, all };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cat, sort, q, JSON.stringify(f), areas.join()]);

  if (!data) return <Loading error={error} />;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const toggleArea = (a) => {
    setAreas((xs) => {
      const next = xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a];
      setSort(next.length ? "fit" : "net");
      return next;
    });
  };
  const H = Number(f.horizon);
  const maxNet = Math.max(1, ...rows.map((x) => Math.abs(x.r.net)));

  // Top picks across all colleges (ignores the category filter and search).
  const used = new Set();
  const best = (score) => {
    const x = [...all].sort((a, b) => score(b) - score(a)).find((y) => !used.has(y.c.id));
    if (x) used.add(x.c.id);
    return x;
  };
  const picks = [
    areas.length && { label: "Best match for you", x: best((x) => x.match),
      value: (x) => `${x.fit === null ? "—" : x.fit.toFixed(0) + "% of batch in your areas"} · ${money(x.r.net)} gain` },
    { label: areas.length ? `Also strong: net gain over ${H} yrs` : `Highest net gain over ${H} years`, x: best((x) => x.r.net), value: (x) => money(x.r.net) },
    { label: "Fastest payback", x: best((x) => -(x.r.payback ?? 1e9)), value: (x) => x.r.payback === null ? "—" : `${x.r.payback.toFixed(1)} years after graduating` },
    !areas.length && { label: "Lowest total cost", x: best((x) => -x.r.cost), value: (x) => money(x.r.cost) },
  ].filter(Boolean);

  return (
    <div>
      <header className="mb-8 max-w-3xl">
        <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">Free tool · {all.length} colleges</p>
        <h1 className="text-[34px] text-ink sm:text-[44px]">Is an MBA worth it for you?</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
          Tell us your salary and what you want to do after the MBA. We'll show what each college would really cost you, how fast it pays back,
          and how much of its batch goes into your field, from each college's own fee notices and placement reports.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[340px_1fr] lg:items-start">
        {/* ---- profile ---- */}
        <aside aria-label="Your details" className="rounded-xl border border-rule bg-card p-5 lg:sticky lg:top-20">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">1 · Your money</h2>
          <div className="mt-3 space-y-3">
            <Field label="Current salary (CTC)" unit="₹ lakh/yr" hint="0 if you're a fresher" value={f.salary} onChange={set("salary")} step="0.5" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Raise if you stay" unit="%/yr" value={f.raise} onChange={set("raise")} step="1" />
              <Field label="Raise after MBA" unit="%/yr" value={f.postRaise} onChange={set("postRaise")} step="1" />
            </div>
            <Field label="Living costs not in the fee" unit="₹ lakh/yr" hint="mess, travel, personal" value={f.living} onChange={set("living")} step="0.25" />
            <details className="group rounded-md border border-rule-soft px-3 py-2">
              <summary className="cursor-pointer text-[13.5px] text-ink-soft group-open:mb-3">Education loan (optional){Number(f.loanShare) ? ` · ${f.loanShare}% of fee` : ""}</summary>
              <div className="space-y-3">
                <Field label="Share of the fee borrowed" unit="%" value={f.loanShare} onChange={set("loanShare")} step="10" max="100" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Interest" unit="%/yr" value={f.loanRate} onChange={set("loanRate")} step="0.25" />
                  <Field label="Repaid over" unit="yrs" value={f.loanYears} onChange={set("loanYears")} step="1" />
                </div>
              </div>
            </details>
          </div>

          <h2 className="mt-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">2 · What you want to do</h2>
          <p className="mt-1 text-[12.5px] text-muted">Pick one or more. "Best match" weighs how much of each college's last batch went into these areas equally with the net gain.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {AREAS.map(([k, label]) => (
              <button key={k} type="button" onClick={() => toggleArea(k)} aria-pressed={areas.includes(k)}
                      className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${areas.includes(k) ? "border-accent bg-accent text-paper" : "border-rule text-ink-soft hover:border-accent hover:text-ink"}`}>
                {label}
              </button>
            ))}
          </div>

          <h2 className="mt-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">3 · Compare over</h2>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-md border border-rule p-1">
            {[5, 10, 15].map((y) => (
              <button key={y} type="button" onClick={() => setF((s) => ({ ...s, horizon: y }))} aria-pressed={H === y}
                      className={`rounded px-2 py-1.5 text-[13.5px] ${H === y ? "bg-accent-soft font-medium text-ink" : "text-ink-soft hover:text-ink"}`}>
                {y} years
              </button>
            ))}
          </div>
          <button type="button" onClick={() => { setF(DEFAULTS); setAreas([]); setSort("net"); }} className="mt-4 text-[12.5px] text-muted underline hover:text-ink">Reset</button>
        </aside>

        {/* ---- results ---- */}
        <section aria-label="Results" className="min-w-0">
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            {picks.map((p) => p.x && (
              <button key={p.label} type="button" onClick={() => { setCat("All"); setQ(""); setOpen(p.x.c.id); document.getElementById(`row-${p.x.c.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                      className="rounded-xl border border-accent/30 bg-accent-soft/40 p-4 text-left transition-colors hover:border-accent">
                <span className="block text-[11.5px] font-semibold uppercase tracking-wide text-accent">{p.label}</span>
                <span className="mt-1 block text-[18px] font-semibold text-ink">{p.x.c.name}</span>
                <span className="block text-[13px] text-ink-soft">{p.value(p.x)}</span>
              </button>
            ))}
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-rule p-0.5">
              {CATS.map(([k, label]) => (
                <button key={k} type="button" onClick={() => setCat(k)} aria-pressed={cat === k}
                        className={`rounded px-2.5 py-1 text-[13px] ${cat === k ? "bg-accent-soft font-medium text-ink" : "text-ink-soft hover:text-ink"}`}>{label}</button>
              ))}
            </div>
            <input type="search" placeholder="Search college" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search colleges"
                   className="min-w-0 flex-1 rounded-md border border-rule bg-paper px-3 py-1.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none sm:max-w-[200px]" />
            <select value={sort === "fit" && !areas.length ? "net" : sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by"
                    className="rounded-md border border-rule bg-paper px-2.5 py-1.5 text-[13.5px] text-ink focus:border-accent focus:outline-none">
              {Object.entries(SORTS).filter(([k]) => k !== "fit" || areas.length).map(([k, v]) => <option key={k} value={k}>Sort: {v}</option>)}
            </select>
          </div>

          <div className={`hidden gap-3 px-4 pb-2 text-[11.5px] uppercase tracking-wide text-muted xl:grid ${areas.length ? "xl:grid-cols-[1.5fr_0.8fr_0.9fr_0.7fr_0.7fr_1.2fr]" : "xl:grid-cols-[1.6fr_0.9fr_0.9fr_0.7fr_1.3fr]"}`}>
            <span>College</span><span className="text-right">Total cost</span><span className="text-right">Salary after</span>
            <span className="text-right">Payback</span>{areas.length > 0 && <span className="text-right">Your fit</span>}<span className="text-right">Net gain · {H} yrs</span>
          </div>
          <ul className="space-y-2">
            {rows.map(({ c, r, fit }) => (
              <li key={c.id} id={`row-${c.id}`} className={`rounded-xl border bg-card ${open === c.id ? "border-accent/50" : "border-rule"}`}>
                <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}
                        className={`grid w-full grid-cols-2 gap-x-4 gap-y-2 px-4 py-3.5 text-left sm:grid-cols-4 xl:items-center ${areas.length ? "xl:grid-cols-[1.5fr_0.8fr_0.9fr_0.7fr_0.7fr_1.2fr]" : "xl:grid-cols-[1.6fr_0.9fr_0.9fr_0.7fr_1.3fr]"}`}>
                  <span className="col-span-2 sm:col-span-4 xl:col-span-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15.5px] font-medium text-ink">
                      {c.name}
                      {c.fee_basis === "unofficial" && <span className="rounded bg-warn-soft px-1.5 py-0.5 text-[10.5px] font-medium text-warn">unofficial fee</span>}
                      {c.fee_basis === "calculated_official" && <span className="rounded bg-rule-soft px-1.5 py-0.5 text-[10.5px] text-muted">fee calculated</span>}
                    </span>
                    <span className="block text-[12.5px] text-muted">{c.category === "Government" ? "Govt" : c.category}{c.nirf_rank ? ` · NIRF #${c.nirf_rank}` : " · not NIRF-ranked"} · {c.city}</span>
                  </span>
                  <Cell label="Total cost" value={money(r.cost)} />
                  <Cell label="Salary after" value={money(r.basis.value)} sub={r.basis.kind} />
                  <Cell label="Payback" value={r.payback === null ? `> ${H} yrs` : `${r.payback.toFixed(1)} yrs`} />
                  {areas.length > 0 && <Cell label="Your fit" value={fit === null ? "—" : `${fit.toFixed(0)}%`} sub={fit === null ? "no sector data" : "of batch"} tone={fit >= 40 ? "text-good" : "text-ink"} />}
                  <span className="col-span-2 sm:col-span-4 xl:col-span-1 xl:text-right">
                    <span className="block text-[11.5px] uppercase tracking-wide text-muted xl:hidden">Net gain · {H} yrs</span>
                    <span className={`block text-[15px] font-semibold tnum ${r.net >= 0 ? "text-good" : "text-warn"}`}>{money(r.net)}</span>
                    <span className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-rule-soft" aria-hidden>
                      <span className={`block h-full rounded-full ${r.net >= 0 ? "bg-good/70" : "bg-warn/70"} xl:ml-auto`} style={{ width: `${Math.max(2, (Math.abs(r.net) / maxNet) * 100)}%` }} />
                    </span>
                  </span>
                </button>
                {open === c.id && <Details c={c} r={r} H={H} areas={areas} />}
              </li>
            ))}
          </ul>
          {!rows.length && <p className="py-8 text-center text-muted">No colleges match.</p>}
        </section>
      </div>

      <section aria-labelledby="how-h" className="mt-12 rounded-xl border border-rule bg-card p-6 text-[14.5px] leading-relaxed text-ink-soft">
        <h2 id="how-h" className="mb-3 text-[22px] text-ink">How this is calculated</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong className="text-ink">Total cost</strong> = programme fee + 2 years of your living costs + the salary you'd have earned in those 2 years + loan interest − the average summer stipend (only where the report states the period it covers).</li>
          <li><strong className="text-ink">Fees</strong> come from each college's official fee notice. Where a college publishes only per-year or per-semester fees, we add up its official figures ("fee calculated"). For IIM Ahmedabad, JBIMS, IIT Bombay and TAPMI no official total was available, so we show the figure reported by an education website, marked "unofficial fee".</li>
          <li><strong className="text-ink">Salary after the MBA</strong> is the college's final-placement median; if it doesn't publish one, its average; if neither, the median it reported to NIRF.</li>
          <li><strong className="text-ink">Your fit</strong> is the share of the college's last placed batch that went into the areas you picked, from the sector or role split in its placement report. Colleges report these differently (some by industry, some by role), so treat it as a guide. <strong className="text-ink">Best match</strong> gives equal weight to your fit and to the net gain, each scaled against the best college.</li>
          <li><strong className="text-ink">Payback and net gain</strong> compare your post-MBA salary with what you'd earn by staying in your job, year by year, after the total cost. Pre-tax, not adjusted for inflation; salaries are CTC as reported.</li>
        </ul>
        <p className="mt-4 text-[13.5px] text-muted">
          A planning aid, not financial advice. Batch medians and averages are not a promise of what you'll earn. Your chances of getting into each
          college aren't shown here; that's the shortlist predictor we're building next. Found a wrong or newer number?{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=MBA%20calculator%20-%20data%20correction`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </div>
  );
}

function Field({ label, unit, hint, ...rest }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium text-ink">{label}</span>
      <span className="mt-1 flex items-center rounded-md border border-rule bg-paper focus-within:border-accent">
        <input type="number" inputMode="decimal" min={rest.min ?? 0} {...rest}
               className="w-full min-w-0 bg-transparent px-3 py-2 text-[15px] text-ink tnum focus:outline-none" />
        <span className="shrink-0 pr-3 text-[12px] text-muted">{unit}</span>
      </span>
      {hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

function Cell({ label, value, sub, tone = "text-ink" }) {
  return (
    <span className="xl:text-right">
      <span className="block text-[11.5px] uppercase tracking-wide text-muted xl:hidden">{label}</span>
      <span className={`block text-[15px] font-medium tnum ${tone}`}>{value}</span>
      {sub && <span className="block text-[12px] text-muted">{sub}</span>}
    </span>
  );
}

function Src({ href, children = "source" }) {
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-[12.5px]">{children} ↗</a> : null;
}

function Details({ c, r, H, areas }) {
  const acc = [c.aacsb && "AACSB", c.equis && "EQUIS", c.amba && "AMBA"].filter(Boolean);
  return (
    <div className="grid gap-6 border-t border-rule px-4 py-5 text-[14px] leading-relaxed lg:grid-cols-2">
      <div>
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">Cost breakdown</h3>
        <dl className="space-y-1.5">
          <Row k="Programme fee" v={money(r.fee)} extra={<Src href={c.fee_info?.source} />} />
          <p className="text-[12.5px] text-muted">
            {c.fee_basis === "unofficial" && <strong className="text-warn">Unofficial: </strong>}
            {c.fee_basis === "calculated_official" && <strong className="text-ink-soft">Calculated from official figures: </strong>}
            {[c.fee_info?.period, c.fee_includes && `covers: ${c.fee_includes}`, c.fee_info?.note].filter(Boolean).join(" · ")}
          </p>
          <Row k="Your living costs (2 yrs)" v={money(r.living)} />
          <Row k="Salary given up (2 yrs)" v={money(r.forgone)} />
          {r.interest > 0 && <Row k="Loan interest" v={money(r.interest)} />}
          <Row k="Summer stipend" v={r.stipend ? `− ${money(r.stipend)}` : "not counted"} extra={<Src href={c.stipend_info?.source} />} />
          {!r.stipend && c.stipend_raw && <p className="text-[12.5px] text-muted">Reported as {money(c.stipend_raw)}, but the source doesn't say if that's per month or for the whole internship.</p>}
          <Row k="Total cost" v={money(r.cost)} bold />
        </dl>
        <p className="mt-4 text-ink-soft">
          After {H} years you'd be {r.net >= 0 ? "ahead by " : "behind by "}<strong className={r.net >= 0 ? "text-good" : "text-warn"}>{money(Math.abs(r.net))}</strong>
          {r.payback !== null ? `, with the MBA paid back ${r.payback.toFixed(1)} years after graduating.` : `; it doesn't pay back within ${H} years on these figures.`}
        </p>
      </div>
      <div>
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">Salary used</h3>
        <p className="text-ink">{r.basis.kind}: <strong>{money(r.basis.value)}</strong> a year <Src href={r.basis.source} /></p>
        <p className="text-[12.5px] text-muted">{[r.basis.period, r.basis.note].filter(Boolean).join(" · ")}</p>
        <p className="mt-2 text-[13px] text-ink-soft">
          {[c.median && c.average && `Median ${money(c.median)} · average ${money(c.average)}`, c.highest && `highest (domestic) ${money(c.highest)}`,
            c.nirf_median && `NIRF median ${money(c.nirf_median)} (${c.nirf_batch})`].filter(Boolean).join(" · ")}
        </p>
        {c.audited && <p className="text-[12.5px] text-muted">Audit: {c.audited}</p>}

        {c.fit && (
          <>
            <h3 className="mb-2 mt-5 text-[12px] font-semibold uppercase tracking-wide text-muted">Where the last batch went</h3>
            <ul className="space-y-1.5">
              {AREAS.filter(([k]) => c.fit[k] > 0).sort((a, b) => c.fit[b[0]] - c.fit[a[0]]).map(([k, label]) => (
                <li key={k} className="grid grid-cols-[150px_1fr_44px] items-center gap-2 text-[13px]">
                  <span className={areas.includes(k) ? "font-medium text-ink" : "text-ink-soft"}>{label}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-rule-soft"><span className={`block h-full rounded-full ${areas.includes(k) ? "bg-accent" : "bg-muted/50"}`} style={{ width: `${Math.min(100, c.fit[k])}%` }} /></span>
                  <span className="text-right tnum text-muted">{c.fit[k].toFixed(0)}%</span>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-[12px] text-muted">From the report's split: {c.sectors}</p>
          </>
        )}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {c.degree && <Pill>{c.degree}</Pill>}
          {acc.length ? acc.map((a) => <Pill key={a} tone="accent">{a}</Pill>) : <Pill>No AACSB / EQUIS / AMBA</Pill>}
        </div>
        {c.recruiters && <p className="mt-3 text-[13px] text-ink-soft"><span className="text-muted">Recruiters: </span>{c.recruiters}</p>}
      </div>
    </div>
  );
}

function Row({ k, v, extra, bold }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${bold ? "border-t border-rule pt-1.5 font-semibold text-ink" : "text-ink-soft"}`}>
      <dt>{k} {extra}</dt><dd className="tnum">{v}</dd>
    </div>
  );
}
