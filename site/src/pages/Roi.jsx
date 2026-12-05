import { useEffect, useMemo, useRef, useState } from "react";
import { Chat } from "../components/Tara.jsx";
import { useData } from "../lib/data.js";
import { computeRoi, money } from "../lib/roi.js";
import { CONTACT_EMAIL, Loading, Pill } from "../components/ui.jsx";
import { SignupForm } from "../components/Signup.jsx";
import { CountUp, useCounter } from "../lib/counter.js";

const ROI_CHAT = [
  { who: "tara", mood: "thinking", text: "Honestly? I don't know if I even want an MBA." },
  { who: "kit", mood: "calm", text: "Then start with the money: fees, the salary you'd give up, and what you'd earn after." },
];

const DEFAULTS = { salary: 8, raise: 8, every: 3, jump: 15, living: 1.5, oneTime: 0, horizon: 10, tax: true, discount: 0, loanShare: 0, loanRate: 10, loanYears: 7 };
const CATS = [["All", "All colleges"], ["IIM", "IIMs"], ["Private", "Private"], ["Government", "Govt (non-IIM)"]];

export default function Roi() {
  const { data, error } = useData("colleges");
  const [f, setF] = useState(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("roi-inputs-v1") || "{}") }; } catch { return DEFAULTS; }
  });
  useEffect(() => { try { localStorage.setItem("roi-inputs-v1", JSON.stringify(f)); } catch { /* private mode */ } }, [f]);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  // ?college=S01 (from the call predictor) opens that college and scrolls to it
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).get("college"));
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => document.getElementById(`roi-${open}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Shared "times used" counter: adds 1 once per visit, the first time someone changes an input or opens a college.
  const [uses, hitUse] = useCounter("mba-calculator");
  const counted = useRef(false);
  const used = () => { if (!counted.current) { counted.current = true; hitUse(); } };
  const toggle = (v) => { used(); setOpen(v); };

  const n = (k) => Number(f[k]) || 0;
  const inp = { salary: n("salary") * 1e5, raise: n("raise") / 100, every: n("every"), jump: n("jump") / 100, living: n("living") * 1e5, oneTime: n("oneTime") * 1e5, tax: !!f.tax, discount: n("discount") / 100,
                horizon: n("horizon") || 10, loanShare: n("loanShare"), loanRate: n("loanRate"), loanYears: n("loanYears") };
  const H = inp.horizon;

  const { good, bad } = useMemo(() => {
    if (!data) return { good: [], bad: [] };
    const rows = data[0].colleges
      .filter((c) => (cat === "All" || c.category === cat) && c.name.toLowerCase().includes(q.trim().toLowerCase()))
      .map((c) => ({ c, r: computeRoi(c, inp) }))
      .filter((x) => x.r)
      .sort((a, b) => b.r.net - a.r.net);
    return { good: rows.filter((x) => x.r.net >= 0), bad: rows.filter((x) => x.r.net < 0) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cat, q, JSON.stringify(f)]);

  if (!data) return <Loading error={error} />;
  const set = (k) => (e) => { used(); setF((s) => ({ ...s, [k]: e.target.value })); };
  const maxNet = Math.max(1, ...[...good, ...bad].map((x) => Math.abs(x.r.net)));
  const anyRow = good[0] || bad[0];

  return (
    <div>
      <header className="mb-8 max-w-3xl">
        {uses != null && <p className="anim-fade mb-3 text-[15px] text-ink-soft"><CountUp value={uses} className="font-serif text-[20px] text-ink tnum" /> times used</p>}
        <h1 className="text-[34px] text-ink sm:text-[44px]">Is an MBA worth it for you?</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
          We compare two paths: you do the MBA, or you stay on your current career path. Both grow with yearly raises and job switches.
          Then we show which colleges leave you better off after {H} years, and which don't.
        </p>
        <p className="mt-4 rounded-lg border border-warn/25 bg-warn-soft px-4 py-3 text-[14px] leading-relaxed text-ink">
          <strong className="text-warn">This is only the money side.</strong> It isn't a recommendation of which college to choose. What you want
          to learn, a career change, the network, the brand, the location and your chances of admission matter too, and aren't counted here.
        </p>
      </header>
      <Chat lines={ROI_CHAT} className="mb-8 max-w-xl" />

      <section aria-label="Your details" className="rounded-[5px] border border-rule bg-card p-5 sm:p-6">
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Your salary today (CTC)" unit="₹ lakh/yr" hint="fresher? enter the job offer you'd take instead" value={f.salary} onChange={set("salary")} step="0.5" />
          <Field label="Normal yearly raise" unit="%/yr" hint="in years you don't switch" value={f.raise} onChange={set("raise")} step="1" />
          <label className="block">
            <span className="block text-[13px] font-medium text-ink">How often you switch company</span>
            <select value={f.every} onChange={set("every")}
                    className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2 text-[15px] text-ink focus:border-accent focus:outline-none">
              <option value={0}>I don't switch</option>
              <option value={2}>Every 2 years</option>
              <option value={3}>Every 3 years</option>
              <option value={4}>Every 4 years</option>
              <option value={5}>Every 5 years</option>
            </select>
            <span className="mt-1 block text-[12px] text-muted">same in both paths</span>
          </label>
          <Field label="Pay rise when you switch" unit="%" hint="instead of the normal raise that year" value={f.jump} onChange={set("jump")} step="1" disabled={!Number(f.every)} />
          <Field label="Living costs during the MBA" unit="₹ lakh/yr" hint="mess, travel, personal (not in the fee)" value={f.living} onChange={set("living")} step="0.25" />
          <Field label="One-time costs" unit="₹ lakh" hint="laptop, applications, moving" value={f.oneTime} onChange={set("oneTime")} step="0.25" />
          <div className="block" role="group" aria-labelledby="tax-label">
            <span id="tax-label" className="block text-[13px] font-medium text-ink">Count income tax</span>
            <span className="mt-1 flex rounded-md border border-rule p-0.5">
              {[[true, "After tax"], [false, "Before tax"]].map(([v, l]) => (
                <button key={l} type="button" onClick={() => { used(); setF((s) => ({ ...s, tax: v })); }} aria-pressed={f.tax === v}
                        className={`flex-1 rounded px-2 py-1.5 text-[13.5px] ${f.tax === v ? "bg-accent-soft font-medium text-ink" : "text-ink-soft hover:text-ink"}`}>{l}</button>
              ))}
            </span>
            <span className="mt-1 block text-[12px] text-muted">new tax regime, FY 2025-26 slabs</span>
          </div>
          <Field label="Value future money at" unit="%/yr" hint="0 = ignore; 6-7% ≈ inflation or what savings earn" value={f.discount} onChange={set("discount")} step="0.5" />
          <label className="block">
            <span className="block text-[13px] font-medium text-ink">Compare over</span>
            <select value={f.horizon} onChange={set("horizon")}
                    className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2 text-[15px] text-ink focus:border-accent focus:outline-none">
              {[5, 10, 15, 20].map((y) => <option key={y} value={y}>{y} years after the MBA</option>)}
            </select>
          </label>
          <details className="self-start rounded-md border border-rule-soft px-3 py-2 sm:col-span-2">
            <summary className="cursor-pointer text-[13.5px] text-ink-soft">Education loan (optional){Number(f.loanShare) ? `: ${f.loanShare}% of fee at ${f.loanRate}%` : ""}</summary>
            <div className="mt-3 grid grid-cols-3 gap-3">
              <Field label="Share of fee" unit="%" value={f.loanShare} onChange={set("loanShare")} step="10" max="100" />
              <Field label="Interest" unit="%/yr" value={f.loanRate} onChange={set("loanRate")} step="0.25" />
              <Field label="Repaid over" unit="yrs" value={f.loanYears} onChange={set("loanYears")} step="1" />
            </div>
          </details>
        </div>
      </section>

      {anyRow && (
        <p className="mt-6 rounded-lg border border-rule bg-card px-5 py-4 text-[15px] leading-relaxed text-ink-soft">
          Without an MBA you'd earn about <strong className="text-ink">{money(anyRow.r.earnNo)}</strong> {f.tax ? "after tax " : ""}over the next {H + 2} years{n("discount") ? " (in today's money)" : ""},
          reaching a CTC of <strong className="text-ink">{money(anyRow.r.noEnd)}</strong> a year.{" "}
          <strong className="text-good">{good.length}</strong> of the {good.length + bad.length} colleges below leave you better off than that;{" "}
          <strong className="text-warn">{bad.length}</strong> don't.
        </p>
      )}

      <div className="mb-3 mt-8 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap rounded-md border border-rule p-0.5">
          {CATS.map(([k, label]) => (
            <button key={k} type="button" onClick={() => setCat(k)} aria-pressed={cat === k}
                    className={`rounded px-2.5 py-1 text-[13px] ${cat === k ? "bg-accent-soft font-medium text-ink" : "text-ink-soft hover:text-ink"}`}>{label}</button>
          ))}
        </div>
        <input type="search" placeholder="Search college" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search colleges"
               className="min-w-0 flex-1 rounded-md border border-rule bg-paper px-3 py-1.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none sm:max-w-[220px]" />
      </div>

      <Group title="MBA worth it, financially" tone="good" count={good.length}
             note={`These colleges leave you ahead of your no-MBA path after ${H} years, after paying the fee and giving up 2 years of salary.`}>
        {good.map((x) => <RowItem key={x.c.id} {...x} H={H} f={f} maxNet={maxNet} open={open} setOpen={toggle} />)}
      </Group>
      <Group title="Not worth it, financially" tone="warn" count={bad.length}
             note={`After ${H} years you'd still be behind where you'd be without the MBA.`}>
        {bad.map((x) => <RowItem key={x.c.id} {...x} H={H} f={f} maxNet={maxNet} open={open} setOpen={toggle} />)}
      </Group>

      <section aria-labelledby="updates-h" className="mt-10 rounded-[5px] border border-accent/30 bg-card p-6">
        <h2 id="updates-h" className="text-[20px] text-ink">Get updates (optional)</h2>
        <p className="mt-1 text-[14.5px] leading-relaxed text-ink-soft">
          We'll email you when fees or placement figures change and when CAT results are out. Meanwhile, <a href="/call-predictor">check your calls</a>.
        </p>
        <SignupForm page="mba-roi" product="MBA calculator updates" button="Keep me updated"
                    collegePlaceholder="College you're considering (optional)" doneText="We'll email you when there's an update." />
      </section>

      <section aria-labelledby="how-h" className="mt-12 rounded-[5px] border border-rule bg-card p-6 text-[14.5px] leading-relaxed text-ink-soft">
        <h2 id="how-h" className="mb-3 text-[22px] text-ink">How this is calculated</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong className="text-ink">Without the MBA:</strong> your salary today grows every year by your normal raise, and by your switch raise in the years you change company. We add up {H + 2} years of it (the 2 years the MBA would take + {H} years after).</li>
          <li><strong className="text-ink">With the MBA:</strong> 2 years with no salary (the summer stipend counts where the college reports its period), then the college's post-MBA salary, growing by the same raise and switch rules for {H} years. From that we take off the fee, your living costs and any loan interest.</li>
          <li><strong className="text-ink">Net gain</strong> is the difference between the two paths. Positive means the MBA is worth it on these numbers.</li>
          <li><strong className="text-ink">Post-MBA salary</strong> is the college's final-placement median; if it doesn't publish one, its average; if neither, the median it reported to NIRF. <strong className="text-ink">Fees</strong> are official; where a college publishes only per-year figures we add them up ("fee calculated"); four colleges publish no total, so we use a figure from an education website ("unofficial fee").</li>
          <li><strong className="text-ink">Tax:</strong> with "After tax", each year's salary on both paths is reduced by income tax under the new regime (FY 2025-26 slabs, ₹75,000 standard deduction, no tax up to ₹12 lakh taxable income, surcharge and 4% cess). Higher post-MBA salaries are taxed more, which narrows the gain.</li>
          <li><strong className="text-ink">Value of money:</strong> set a rate to count money later as worth less than money now (inflation, or what your savings could earn). 0% leaves amounts as they are.</li>
          <li><strong className="text-ink">Timing:</strong> the fee is spread over the 2 years; one-time costs and the summer stipend fall in year 1; loan interest is spread over the repayment years.</li>
          <li><strong className="text-ink">Not counted:</strong> the chance of not being placed (each college's NIRF placement rate is in its details), bonuses or ESOPs beyond the reported CTC, and scholarships. Salaries are CTC as reported by colleges; batch medians are not a promise of what you'll earn.</li>
        </ul>
        <p className="mt-4 text-[13.5px] text-muted">
          A planning aid, not financial advice. Found a wrong or newer number?{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=MBA%20calculator%20-%20data%20correction`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </div>
  );
}

function Group({ title, tone, count, note, children }) {
  return (
    <section className="mt-6" aria-label={title}>
      <div className="mb-1 flex items-baseline gap-3">
        <h2 className={`text-[22px] ${tone === "good" ? "text-good" : "text-warn"}`}>{title}</h2>
        <span className="text-[14px] text-muted tnum">{count} {count === 1 ? "college" : "colleges"}</span>
      </div>
      <p className="mb-3 text-[13.5px] text-muted">{note}</p>
      {count > 0 && (
        <div className="hidden grid-cols-[1.6fr_0.9fr_0.9fr_0.8fr_1.3fr] gap-4 px-4 pb-2 text-[11.5px] text-muted lg:grid">
          <span>College</span><span className="text-right">Fee</span><span className="text-right">Salary after MBA</span>
          <span className="text-right">Pays back</span><span className="text-right">Net gain vs no MBA</span>
        </div>
      )}
      {count ? <ul className="space-y-2">{children}</ul> : <p className="rounded-[5px] border border-dashed border-rule px-4 py-6 text-center text-[14px] text-muted">None.</p>}
    </section>
  );
}

function RowItem({ c, r, H, f, maxNet, open, setOpen }) {
  const isOpen = open === c.id;
  return (
    <li className={`rounded-[5px] border bg-card ${isOpen ? "border-accent/50" : "border-rule"}`}>
      <button type="button" id={`roi-${c.id}`} onClick={() => setOpen(isOpen ? null : c.id)} aria-expanded={isOpen}
              className="grid w-full grid-cols-2 gap-x-4 gap-y-2 px-4 py-3.5 text-left sm:grid-cols-4 lg:grid-cols-[1.6fr_0.9fr_0.9fr_0.8fr_1.3fr] lg:items-center">
        <span className="col-span-2 sm:col-span-4 lg:col-span-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15.5px] font-medium text-ink">
            {c.name}
            {c.fee_basis === "unofficial" && <span title="The college publishes no total fee, so this figure comes from an education website, not the college." className="rounded bg-accent-soft px-1.5 py-0.5 text-[10.5px] font-medium text-accent-strong">fee: education site</span>}
            {c.fee_basis === "calculated_official" && <span className="rounded bg-rule-soft px-1.5 py-0.5 text-[10.5px] text-muted">fee calculated</span>}
          </span>
          <span className="block text-[12.5px] text-muted">{c.category === "Government" ? "Govt" : c.category}{c.nirf_rank ? `, NIRF #${c.nirf_rank}` : ", not NIRF-ranked"}, {c.city}</span>
        </span>
        <Cell label="Fee" value={money(r.fee)} />
        <Cell label="Salary after MBA" value={money(r.basis.value)} sub={r.basis.kind} />
        <Cell label="Pays back" value={r.payback === null ? "no" : `${r.payback.toFixed(1)} yrs`} sub={r.payback === null ? `within ${H} yrs` : "after MBA"} />
        <span className="col-span-2 sm:col-span-1 lg:text-right">
          <span className="block text-[11.5px] text-muted lg:hidden">Net gain after {H} yrs</span>
          <span className={`block text-[15px] font-semibold tnum ${r.net >= 0 ? "text-good" : "text-warn"}`}>{r.net >= 0 ? "+" : ""}{money(r.net)}</span>
          <span className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-rule-soft" aria-hidden>
            <span className={`block h-full rounded-full ${r.net >= 0 ? "bg-good/70" : "bg-warn/70"} lg:ml-auto`} style={{ width: `${Math.max(2, (Math.abs(r.net) / maxNet) * 100)}%` }} />
          </span>
        </span>
      </button>
      {isOpen && <Details c={c} r={r} H={H} f={f} />}
    </li>
  );
}

function Field({ label, unit, hint, ...rest }) {
  return (
    <label className={`block ${rest.disabled ? "opacity-50" : ""}`}>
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

function Cell({ label, value, sub }) {
  return (
    <span className="lg:text-right">
      <span className="block text-[11.5px] text-muted lg:hidden">{label}</span>
      <span className="block text-[15px] font-medium tnum text-ink">{value}</span>
      {sub && <span className="block text-[12px] text-muted">{sub}</span>}
    </span>
  );
}

function Src({ href }) {
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-[12.5px]">source ↗</a> : null;
}

function Details({ c, r, H, f }) {
  const acc = [c.aacsb && "AACSB", c.equis && "EQUIS", c.amba && "AMBA"].filter(Boolean);
  return (
    <div className="grid gap-6 border-t border-rule px-4 py-5 text-[14px] leading-relaxed lg:grid-cols-2">
      <div>
        <h3 className="mb-2 text-[12px] font-semibold text-muted">The two paths over {H + 2} years</h3>
        <dl className="space-y-1.5">
          <Row k="Without MBA: total earnings" v={money(r.earnNo)} />
          <Row k="With MBA: total earnings after costs" v={money(r.earnMba)} />
          <Row k={r.net >= 0 ? "MBA leaves you ahead by" : "MBA leaves you behind by"} v={money(Math.abs(r.net))} bold tone={r.net >= 0 ? "text-good" : "text-warn"} />
        </dl>
        <p className="mt-2 text-[12.5px] text-muted">
          Salary (CTC) {H} years after the MBA: {money(r.mbaEnd)} with it vs {money(r.noEnd)} without.
          {f.tax && ` First year after the MBA, take-home: ${money(r.postTakeHome)} vs ${money(r.noTakeHome3)} without.`}
        </p>

        <h3 className="mb-2 mt-5 text-[12px] font-semibold text-muted">What the MBA costs you</h3>
        <dl className="space-y-1.5">
          <Row k="Programme fee" v={money(r.fee)} extra={<Src href={c.fee_info?.source} />} />
          <p className="text-[12.5px] text-muted">
            {c.fee_basis === "unofficial" && <strong className="text-warn">Unofficial: </strong>}
            {c.fee_basis === "calculated_official" && <strong className="text-ink-soft">Calculated from official figures: </strong>}
            {[c.fee_info?.period, c.fee_info?.note].filter(Boolean).join("; ")}
          </p>
          <Row k="Fee + living + one-time costs + loan interest" v={money(r.spend)} />
          {r.interest > 0 && <p className="text-[12.5px] text-muted">includes loan interest of {money(r.interest)}, spread over the repayment years</p>}
          <Row k={`Salary you give up (2 yrs${f.tax ? ", after tax" : ""})`} v={money(r.forgone)} />
          <Row k="Summer stipend" v={r.stipend ? `− ${money(r.stipend)}` : "not counted"} extra={<Src href={c.stipend_info?.source} />} />
          <Row k="Total opportunity cost" v={money(r.totalCost)} bold />
          {Number(f.discount) > 0 && <p className="text-[12.5px] text-muted">All amounts in today's money at {f.discount}% a year.</p>}
        </dl>
      </div>
      <div>
        <h3 className="mb-2 text-[12px] font-semibold text-muted">Post-MBA salary used</h3>
        <p className="text-ink">{r.basis.kind}: <strong>{money(r.basis.value)}</strong> a year <Src href={r.basis.source} /></p>
        <p className="text-[12.5px] text-muted">{[r.basis.period, r.basis.note].filter(Boolean).join("; ")}</p>
        <p className="mt-2 text-[13px] text-ink-soft">
          {[c.median && c.average && `Median ${money(c.median)}, average ${money(c.average)}`, c.highest && `highest (domestic) ${money(c.highest)}`,
            c.nirf_median && `NIRF median ${money(c.nirf_median)} (${c.nirf_batch})`].filter(Boolean).join("; ")}
        </p>
        {c.audited && <p className="text-[12.5px] text-muted">Audit: {c.audited}</p>}
        {c.nirf_pct_placed && <p className="mt-1 text-[12.5px] text-muted">Placed (NIRF, graduated {c.nirf_batch}): {c.nirf_pct_placed}% of graduating students. The calculation assumes you're placed at the median.</p>}
        {c.sectors && <p className="mt-3 text-[13px] text-ink-soft"><span className="text-muted">Where the batch went: </span>{c.sectors}</p>}
        {c.recruiters && <p className="mt-1 text-[13px] text-ink-soft"><span className="text-muted">Recruiters: </span>{c.recruiters}</p>}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {c.degree && <Pill>{c.degree}</Pill>}
          {acc.length ? acc.map((a) => <Pill key={a} tone="accent">{a}</Pill>) : <Pill>No AACSB / EQUIS / AMBA</Pill>}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, extra, bold, tone }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${bold ? "border-t border-rule pt-1.5 font-semibold text-ink" : "text-ink-soft"}`}>
      <dt>{k} {extra}</dt><dd className={`tnum ${tone || ""}`}>{v}</dd>
    </div>
  );
}
