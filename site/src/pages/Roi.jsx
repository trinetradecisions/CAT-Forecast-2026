import { useMemo, useState } from "react";
import { useData } from "../lib/data.js";
import { computeRoi, money, salaryBasis } from "../lib/roi.js";
import { CONTACT_EMAIL, Loading, PageHeader, Pill } from "../components/ui.jsx";

const DEFAULTS = { salary: 8, raise: 10, postRaise: 10, living: 1.5, horizon: 10, loanShare: 0, loanRate: 10, loanYears: 7 };
const CATS = ["All", "IIM", "Private", "Government"];
const SORTS = { net: "Net gain", payback: "Fastest payback", cost: "Lowest total cost", salary: "Highest post-MBA salary" };

export default function Roi() {
  const { data, error } = useData("colleges");
  const [f, setF] = useState(DEFAULTS);
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState("net");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [userFee, setUserFee] = useState({}); // ₹ lakh, typed by the user for colleges with no published total fee

  const inp = { ...f, salary: f.salary * 1e5, living: f.living * 1e5 };
  const results = useMemo(() => {
    if (!data) return { ok: [], missing: [] };
    const all = data[0].colleges
      .filter((c) => (cat === "All" || c.category === cat) && c.name.toLowerCase().includes(q.trim().toLowerCase()))
      .map((c) => {
        const own = !c.fee && Number(userFee[c.id]) > 0;
        const cc = own ? { ...c, fee: Number(userFee[c.id]) * 1e5, fee_user: true } : c;
        return { c: cc, r: computeRoi(cc, inp) };
      });
    const ok = all.filter((x) => x.r);
    const key = { net: (x) => -x.r.net, payback: (x) => x.r.payback ?? 1e9, cost: (x) => x.r.cost, salary: (x) => -x.r.basis.value }[sort];
    ok.sort((a, b) => key(a) - key(b));
    return { ok, missing: all.filter((x) => !x.r).map((x) => x.c) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cat, sort, q, JSON.stringify(f), JSON.stringify(userFee)]);

  if (!data) return <Loading error={error} />;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value === "" ? "" : Number(e.target.value) }));
  const H = f.horizon;

  return (
    <div>
      <PageHeader kicker="Free tool" title="Is an MBA worth it for you?">
        Enter your salary and see what an MBA at each of {data[0].colleges.length} colleges would really cost you, and how long it takes to
        pay back, using each college's published fees and placement reports.
      </PageHeader>

      <section aria-label="Your details" className="mb-8 rounded-xl border border-rule bg-card p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Your current salary (CTC)" unit="₹ lakh / year" hint="0 if you're a fresher" value={f.salary} onChange={set("salary")} step="0.5" />
          <Field label="Yearly raise if you stay" unit="% / year" value={f.raise} onChange={set("raise")} step="1" />
          <Field label="Yearly raise after the MBA" unit="% / year" value={f.postRaise} onChange={set("postRaise")} step="1" />
          <Field label="Living costs not in the fee" unit="₹ lakh / year" hint="mess, travel, personal" value={f.living} onChange={set("living")} step="0.25" />
          <Field label="Fee paid by education loan" unit="% of fee" value={f.loanShare} onChange={set("loanShare")} step="10" min="0" max="100" />
          <Field label="Loan interest rate" unit="% / year" value={f.loanRate} onChange={set("loanRate")} step="0.25" disabled={!f.loanShare} />
          <Field label="Loan repaid over" unit="years" value={f.loanYears} onChange={set("loanYears")} step="1" disabled={!f.loanShare} />
          <label className="block">
            <span className="block text-[13px] font-medium text-ink">Compare over</span>
            <select value={f.horizon} onChange={set("horizon")}
                    className="mt-1.5 w-full rounded-md border border-rule bg-paper px-3 py-2 text-[15px] text-ink focus:border-accent focus:outline-none">
              {[5, 10, 15].map((y) => <option key={y} value={y}>{y} years after the MBA</option>)}
            </select>
          </label>
        </div>
        <button type="button" onClick={() => setF(DEFAULTS)} className="mt-4 text-[13px] text-muted underline hover:text-ink">Reset to defaults</button>
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {CATS.map((k) => (
          <button key={k} type="button" onClick={() => setCat(k)} aria-pressed={cat === k}
                  className={`rounded-md border px-3 py-1.5 text-[13.5px] ${cat === k ? "border-accent bg-accent-soft text-ink" : "border-rule bg-card text-ink-soft hover:text-ink"}`}>
            {k === "All" ? "All colleges" : k === "Government" ? "Other government" : k === "Private" ? "Private" : "IIMs"}
          </button>
        ))}
        <input type="search" placeholder="Search a college" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search colleges"
               className="ml-auto w-full rounded-md border border-rule bg-paper px-3 py-1.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none sm:w-56" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by"
                className="w-full rounded-md border border-rule bg-paper px-3 py-1.5 text-[14px] text-ink focus:border-accent focus:outline-none sm:w-auto">
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>Sort: {v}</option>)}
        </select>
      </div>

      <div className="hidden grid-cols-[1.6fr_1fr_1.1fr_0.8fr_1fr] gap-4 px-4 pb-2 text-[12px] uppercase tracking-wide text-muted md:grid">
        <span>College</span><span className="text-right">Total cost</span><span className="text-right">Salary after MBA</span>
        <span className="text-right">Payback</span><span className="text-right">Net gain, {H} yrs</span>
      </div>
      <ul className="space-y-2">
        {results.ok.map(({ c, r }) => (
          <li key={c.id} className="rounded-xl border border-rule bg-card">
            <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}
                    className="grid w-full grid-cols-2 gap-x-4 gap-y-2 px-4 py-3.5 text-left md:grid-cols-[1.6fr_1fr_1.1fr_0.8fr_1fr] md:items-center">
              <span className="col-span-2 md:col-span-1">
                <span className="block text-[15.5px] font-medium text-ink">{c.name}</span>
                <span className="block text-[12.5px] text-muted">{c.category}{c.nirf_rank ? ` · NIRF #${c.nirf_rank}` : " · not NIRF-ranked"} · {c.city}{c.fee_user ? " · your fee" : ""}</span>
              </span>
              <Cell label="Total cost" value={money(r.cost)} />
              <Cell label="Salary after MBA" value={money(r.basis.value)} sub={r.basis.kind} />
              <Cell label="Payback" value={r.payback === null ? `> ${H} yrs` : `${r.payback.toFixed(1)} yrs`} />
              <Cell label={`Net gain, ${H} yrs`} value={money(r.net)} tone={r.net >= 0 ? "text-good" : "text-warn"} />
            </button>
            {open === c.id && <Details c={c} r={r} H={H} />}
          </li>
        ))}
      </ul>
      {!results.ok.length && <p className="py-8 text-center text-muted">No colleges match.</p>}

      {results.missing.length > 0 && (
        <section aria-labelledby="missing-h" className="mt-8">
          <h2 id="missing-h" className="mb-1 text-[20px] text-ink">Not enough published data</h2>
          <p className="mb-4 text-[14px] text-muted">
            These colleges don't publish a total programme fee (or placement figures) that we could source. If you know the fee,
            for example from your offer letter, type it in and the college joins the list above, marked "your fee".
          </p>
          <ul className="grid gap-3 md:grid-cols-2">
            {results.missing.map((c) => {
              const hasSalary = !!salaryBasis(c);
              return (
                <li key={c.id} className="rounded-xl border border-rule bg-card p-4">
                  <p className="text-[15px] font-medium text-ink">{c.name}</p>
                  {hasSalary ? (
                    <>
                      <p className="mt-1 text-[12.5px] text-muted">
                        {c.fee_raw ? <>Published: “{c.fee_raw.slice(0, 160)}{c.fee_raw.length > 160 ? "…" : ""}” <Src href={c.fee_raw_source} /></> : "No fee published on its official website."}
                      </p>
                      <label className="mt-3 flex items-center gap-2 text-[13px] text-ink-soft">
                        Total fee for the 2 years
                        <span className="flex items-center rounded-md border border-rule bg-paper focus-within:border-accent">
                          <input type="number" min="0" step="0.5" inputMode="decimal" value={userFee[c.id] ?? ""} placeholder="e.g. 25"
                                 onChange={(e) => setUserFee((u) => ({ ...u, [c.id]: e.target.value }))}
                                 className="w-20 bg-transparent px-2 py-1 text-[14px] text-ink tnum focus:outline-none" aria-label={`Total fee for ${c.name} in lakh`} />
                          <span className="pr-2 text-[12px] text-muted">₹ lakh</span>
                        </span>
                      </label>
                    </>
                  ) : (
                    <p className="mt-1 text-[12.5px] text-muted">No official placement figures we could access{!c.fee ? ", and no total fee" : ""}.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="how-h" className="mt-12 rounded-xl border border-rule bg-card p-6 text-[14.5px] leading-relaxed text-ink-soft">
        <h2 id="how-h" className="mb-3 text-[22px] text-ink">How this is calculated</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong className="text-ink">Total cost</strong> = programme fee + 2 years of your living costs + the salary you'd have earned in those 2 years + loan interest − the college's average summer-internship stipend (only where the report says what period it covers).</li>
          <li><strong className="text-ink">Salary after the MBA</strong> is the college's own final-placement median; if it doesn't publish one, its average; if neither, the median it reported to NIRF. The tag on each row says which.</li>
          <li><strong className="text-ink">Payback and net gain</strong> compare your post-MBA salary with what you'd have earned by staying in your job, year by year, after taking off the total cost. Pre-tax and not adjusted for inflation.</li>
          <li>Salaries are CTC as reported by colleges, which can include variable pay. Batches differ by college (most are 2024-26), and some reports combine several programmes — open a college to see exactly what each figure covers, with a link to the source.</li>
          <li>Nothing is estimated: a college that doesn't publish a fee or salary figure is listed above as "not enough data" rather than given a guess.</li>
        </ul>
        <p className="mt-4 text-[13.5px] text-muted">
          A planning aid, not financial advice. Averages and medians describe a whole batch, not what you will earn. Found a wrong or newer number?{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=MBA%20calculator%20-%20data%20correction`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </div>
  );
}

function Field({ label, unit, hint, ...rest }) {
  return (
    <label className={`block ${rest.disabled ? "opacity-50" : ""}`}>
      <span className="block text-[13px] font-medium text-ink">{label}</span>
      <span className="mt-1.5 flex items-center rounded-md border border-rule bg-paper focus-within:border-accent">
        <input type="number" inputMode="decimal" min={rest.min ?? 0} {...rest}
               className="w-full bg-transparent px-3 py-2 text-[15px] text-ink tnum focus:outline-none" />
        <span className="shrink-0 pr-3 text-[12px] text-muted">{unit}</span>
      </span>
      {hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

function Cell({ label, value, sub, tone = "text-ink" }) {
  return (
    <span className="md:text-right">
      <span className="block text-[11.5px] uppercase tracking-wide text-muted md:hidden">{label}</span>
      <span className={`block text-[15px] font-medium tnum ${tone}`}>{value}</span>
      {sub && <span className="block text-[12px] text-muted">{sub}</span>}
    </span>
  );
}

function Src({ href, children = "source" }) {
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-[12.5px]">{children} ↗</a> : null;
}

function Details({ c, r, H }) {
  const acc = [c.aacsb && "AACSB", c.equis && "EQUIS", c.amba && "AMBA"].filter(Boolean);
  return (
    <div className="grid gap-6 border-t border-rule px-4 py-5 text-[14px] leading-relaxed md:grid-cols-2">
      <div>
        <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">Cost breakdown</h3>
        <dl className="space-y-1.5">
          <Row k={c.fee_user ? "Programme fee (you entered)" : "Programme fee"} v={money(r.fee)} extra={c.fee_user ? null : <Src href={c.fee_info?.source} />} />
          {c.fee_info?.period && <p className="text-[12.5px] text-muted">{c.fee_info.period}{c.fee_includes ? ` · covers: ${c.fee_includes}` : ""}</p>}
          {c.fee_info?.note && <p className="text-[12.5px] text-muted">{c.fee_info.note}</p>}
          <Row k="Your living costs (2 yrs)" v={money(r.living)} />
          <Row k="Salary given up (2 yrs)" v={money(r.forgone)} />
          {r.interest > 0 && <Row k="Loan interest" v={money(r.interest)} />}
          <Row k="Summer stipend" v={r.stipend ? `− ${money(r.stipend)}` : "not counted"}
               extra={<Src href={c.stipend_info?.source} />} />
          {!r.stipend && c.stipend_raw && <p className="text-[12.5px] text-muted">Reported as {money(c.stipend_raw)}, but the source doesn't say if that is per month or for the whole internship.</p>}
          <Row k="Total cost" v={money(r.cost)} bold />
        </dl>
      </div>
      <div>
        <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">Salary used</h3>
        <p className="text-ink">{r.basis.kind}: <strong>{money(r.basis.value)}</strong> a year <Src href={r.basis.source} /></p>
        <p className="text-[12.5px] text-muted">{r.basis.period}{r.basis.note ? ` · ${r.basis.note}` : ""}</p>
        <p className="mt-2 text-[13px] text-ink-soft">
          {c.median && c.average && `Median ${money(c.median)} · average ${money(c.average)}`}
          {c.highest && ` · highest (domestic) ${money(c.highest)}`}
          {c.nirf_median && ` · NIRF median ${money(c.nirf_median)} (${c.nirf_batch})`}
        </p>
        {c.audited && <p className="text-[12.5px] text-muted">Audit: {c.audited}</p>}
        <p className="mt-3 text-ink-soft">
          After {H} years: {r.net >= 0 ? "ahead by " : "behind by "}<strong className={r.net >= 0 ? "text-good" : "text-warn"}>{money(Math.abs(r.net))}</strong>
          {r.payback !== null ? `, having paid back the MBA ${r.payback.toFixed(1)} years after graduating.` : `; the MBA doesn't pay back within ${H} years on these figures.`}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Pill>{c.degree || "—"}</Pill>
          {acc.length ? acc.map((a) => <Pill key={a} tone="accent">{a}</Pill>) : <Pill>No AACSB/EQUIS/AMBA</Pill>}
        </div>
        {c.sectors && <p className="mt-3 text-[13px] text-ink-soft"><span className="text-muted">Where the batch went: </span>{c.sectors}</p>}
        {c.recruiters && <p className="mt-1 text-[13px] text-ink-soft"><span className="text-muted">Recruiters: </span>{c.recruiters}</p>}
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
