import { useEffect, useMemo, useState } from "react";
import { useData } from "../lib/data.js";
import {
  BANDS,
  CATS,
  DISCIPLINES,
  FORMULA_NOTES,
  TIERS,
  degreeWarnings,
  gradPct,
  mathsDefault,
  overallScaled,
  predict,
  solveTargetPercentile
} from "../lib/shortlist.js";
import { CONTACT_EMAIL, Loading, Pill } from "../components/ui.jsx";

const KEY = "shortlist-inputs-v3";
const DEFAULTS = {
  category: "general",
  pwd: false,
  gender: "male",
  pOverall: "",
  pV: "",
  pD: "",
  pQ: "",
  scaled: "",
  p10: "90",
  p12: "88",
  discipline: "Engineering & Technology",
  gradMode: "pct",
  pGrad: "80",
  cgpa: "",
  cgpaScale: "10",
  gradConv: "",
  maths: true,
  masters: false,
  profQual: false,
  weMonths: "0",
  ini: false
};

const GROUPS = [
  ["IIM", "IIMs"],
  ["IIT", "IIT Management Departments"],
  ["Other", "Top Non-IIM B-Schools"]
];

const fmt = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toString();

export default function Shortlist() {
  const { data, error } = useData("shortlist");
  const [f, setF] = useState(() => {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    } catch {
      return DEFAULTS;
    }
  });

  // User modes: 'target' (What percentile do I need? - Back-Propagation) vs 'scorecard' (Will I get the call? - Forward)
  const [mode, setMode] = useState("target");
  // View mode: 'table' (Vercel matrix table) vs 'cards' (Expandable cards)
  const [view, setView] = useState("table");
  const [open, setOpen] = useState(null);
  const [filterGroup, setFilterGroup] = useState("all");
  const [filterTier, setFilterTier] = useState("all");
  const [sortKey, setSortKey] = useState("targetAsc"); // targetAsc, targetDesc, nameAsc, groupAsc

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(f));
    } catch {
      /* private mode */
    }
  }, [f]);

  const hasScore = ["pOverall", "pV", "pD", "pQ"].every((k) => f[k] !== "" && !Number.isNaN(+f[k]));

  // Compute predictions for all colleges
  const allResults = useMemo(() => {
    if (!data) return [];
    return data[0].colleges.map((c) => {
      const p = predict(c, f);
      const targetObj = solveTargetPercentile(c, f);
      return {
        ...p,
        targetObj,
        target: targetObj.targetPercentile
      };
    });
  }, [data, f]);

  // Sort and filter results
  const filteredResults = useMemo(() => {
    let list = allResults.filter((r) => {
      if (filterGroup !== "all" && r.college.group !== filterGroup) return false;
      if (filterTier !== "all" && r.tier !== filterTier) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortKey === "targetAsc") return a.target - b.target;
      if (sortKey === "targetDesc") return b.target - a.target;
      if (sortKey === "nameAsc") return a.college.name.localeCompare(b.college.name);
      if (sortKey === "groupAsc") return a.college.group.localeCompare(b.college.group);
      return (TIERS[a.tier]?.rank ?? 9) - (TIERS[b.tier]?.rank ?? 9);
    });

    return list;
  }, [allResults, filterGroup, filterTier, sortKey]);

  if (!data) return <Loading error={error} />;

  const set = (k) => (e) =>
    setF((s) => ({
      ...s,
      [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value
    }));

  const counts = allResults.reduce(
    (t, r) => ({ ...t, [r.tier]: (t[r.tier] || 0) + 1 }),
    { safe: 0, target: 0, dream: 0, ineligible: 0 }
  );

  const est = hasScore && overallScaled(f);

  // Sync slider with overall and sections proportionally
  const handleSliderChange = (e) => {
    const val = Number(e.target.value);
    setF((s) => ({
      ...s,
      pOverall: val.toString(),
      pV: Math.min(99.9, Math.max(50, val - 0.5)).toFixed(1),
      pD: Math.min(99.9, Math.max(50, val + 0.2)).toFixed(1),
      pQ: Math.min(99.9, Math.max(50, val - 0.2)).toFixed(1)
    }));
  };

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header with Mode Toggle */}
      <header className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[32px] font-extrabold tracking-tight text-ink sm:text-[42px]">
              {mode === "target" ? "Target Percentile Solver" : "Interview Call Predictor"}
            </h1>
            <p className="mt-2 text-[16px] text-ink-soft sm:text-[17px]">
              {mode === "target"
                ? "Our estimate of the CAT 2026 percentile your profile may need at 29 B-schools, worked back from each college's published rules and past cut-offs. These are estimates, not official figures."
                : "Evaluate your expected CAT 2026 percentiles against Stage-1 shortlisting rules of 29 IIMs, IITs & top B-schools."}
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="inline-flex rounded-lg border border-rule bg-card p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setMode("target")}
              className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-[14px] font-bold transition-all ${
                mode === "target"
                  ? "bg-accent text-paper shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <span>🎯</span>
              <span>Target %ile Needed</span>
              <span className="rounded bg-paper/20 px-1.5 py-0.2 text-[11px] font-semibold text-paper uppercase">
                CAT 2026
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode("scorecard")}
              className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-[14px] font-bold transition-all ${
                mode === "scorecard"
                  ? "bg-accent text-paper shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <span>📊</span>
              <span>Will I Get The Call?</span>
              <span className="text-[12px] text-muted">(Scorecard)</span>
            </button>
          </div>
        </div>
      </header>

      {/* Profile & Score Inputs Form */}
      <form
        className="mb-8 rounded-lg border border-rule bg-card p-5 shadow-xs sm:p-6"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Your CAT score and academic profile"
      >
        {/* Conditional CAT Score Fieldset for Scorecard Mode */}
        {mode === "scorecard" && (
          <div className="mb-6 rounded-md border border-accent/20 bg-accent-soft/30 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[14px] font-bold text-ink">
                Enter your expected or scorecard percentiles:
              </span>
              <div className="flex items-center gap-3">
                <span className="text-[13px] text-muted">Quick test slider:</span>
                <input
                  type="range"
                  min="80"
                  max="99.9"
                  step="0.1"
                  value={Number(f.pOverall) || 98.0}
                  onChange={handleSliderChange}
                  className="h-1.5 w-36 cursor-pointer accent-[var(--color-accent)] sm:w-48"
                  aria-label="Percentile test slider"
                />
                <span className="tnum text-[13px] font-bold text-accent">
                  {f.pOverall || "98.0"}%ile
                </span>
              </div>
            </div>

            <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Num
                id="pOverall"
                label="Overall %ile"
                value={f.pOverall}
                onChange={set("pOverall")}
                placeholder="e.g. 99.2"
              />
              <Num
                id="pV"
                label="VARC %ile"
                value={f.pV}
                onChange={set("pV")}
                placeholder="e.g. 98.5"
              />
              <Num
                id="pD"
                label="DILR %ile"
                value={f.pD}
                onChange={set("pD")}
                placeholder="e.g. 97.8"
              />
              <Num
                id="pQ"
                label="QA %ile"
                value={f.pQ}
                onChange={set("pQ")}
                placeholder="e.g. 99.1"
              />
              <Num
                id="scaled"
                label="Overall scaled score"
                unit="marks"
                hint="optional, from scorecard"
                value={f.scaled}
                onChange={set("scaled")}
                max={204}
                placeholder="e.g. 88"
              />
            </fieldset>
          </div>
        )}

        {/* Academic and Profile Inputs */}
        <div className="grid min-w-0 gap-6 lg:grid-cols-12">
          {/* Column 1: Demographics & Schooling */}
          <fieldset className="space-y-4 lg:col-span-4">
            <legend className="mb-2 text-[14px] font-bold text-ink">
              1. Category & Academics
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <Select
                id="category"
                label="Category"
                value={f.category}
                onChange={set("category")}
                options={CATS}
              />
              <Select
                id="gender"
                label="Gender"
                value={f.gender}
                onChange={set("gender")}
                options={[
                  ["male", "Male"],
                  ["female", "Female"],
                  ["transgender", "Transgender"]
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Num
                id="p10"
                label="Class 10"
                unit="%"
                value={f.p10}
                onChange={set("p10")}
                placeholder="90"
              />
              <Num
                id="p12"
                label="Class 12"
                unit="%"
                value={f.p12}
                onChange={set("p12")}
                placeholder="88"
              />
            </div>
            <label className="flex items-center gap-2 pt-1 text-[13.5px] text-ink-soft">
              <input
                id="pwd"
                name="pwd"
                type="checkbox"
                checked={f.pwd}
                onChange={set("pwd")}
                className="h-4 w-4 shrink-0 rounded accent-[var(--color-accent)]"
              />
              Person with Disability (PwD)
            </label>
          </fieldset>

          {/* Column 2: Bachelor's Degree */}
          <fieldset className="space-y-4 lg:col-span-5">
            <legend className="mb-2 text-[14px] font-bold text-ink">
              2. Bachelor's Degree
            </legend>
            <label htmlFor="discipline" className="block">
              <span className="block text-[13px] font-bold text-ink">Discipline</span>
              <select
                id="discipline"
                name="discipline"
                value={f.discipline}
                onChange={(e) => {
                  const d = e.target.value;
                  setF((s) => ({
                    ...s,
                    discipline: d,
                    maths: mathsDefault(d) || s.maths
                  }));
                }}
                className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2 text-[14.5px] text-ink focus:border-accent focus:outline-none"
              >
                {DISCIPLINES.map(([group, items]) => (
                  <optgroup key={group} label={group}>
                    {items.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[13px] font-bold text-ink">Marks Format</span>
                <div className="mt-1 flex rounded-md border border-rule p-0.5">
                  {[
                    ["pct", "%"],
                    ["cgpa", "CGPA"]
                  ].map(([v, l]) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setF((s) => ({ ...s, gradMode: v }))}
                      className={`flex-1 rounded py-1 text-[13px] ${
                        f.gradMode === v
                          ? "bg-accent-soft font-bold text-ink"
                          : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {f.gradMode === "pct" ? (
                <Num
                  id="pGrad"
                  label="Degree %"
                  unit="%"
                  value={f.pGrad}
                  onChange={set("pGrad")}
                  placeholder="80"
                />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Num
                    id="cgpa"
                    label="CGPA"
                    unit=""
                    value={f.cgpa}
                    onChange={set("cgpa")}
                    placeholder="8.5"
                    max={Number(f.cgpaScale) || 10}
                  />
                  <Select
                    id="cgpaScale"
                    label="Out of"
                    value={f.cgpaScale}
                    onChange={set("cgpaScale")}
                    options={[
                      ["10", "10"],
                      ["4", "4"],
                      ["7", "7"],
                      ["5", "5"]
                    ]}
                  />
                </div>
              )}
            </div>
          </fieldset>

          {/* Column 3: Work Experience & Diversity */}
          <fieldset className="space-y-3 lg:col-span-3">
            <legend className="mb-2 text-[14px] font-bold text-ink">
              3. Experience & Credentials
            </legend>
            <Num
              id="weMonths"
              label="Work Experience"
              unit="months"
              hint="full-time post-grad on 31 July 2026"
              value={f.weMonths}
              onChange={set("weMonths")}
              max={240}
              step="1"
              placeholder="0"
            />
            <div className="space-y-1.5 pt-1 text-[13px] text-ink-soft">
              <label className="flex items-center gap-2">
                <input
                  id="maths"
                  name="maths"
                  type="checkbox"
                  checked={f.maths}
                  onChange={set("maths")}
                  className="h-3.5 w-3.5 rounded accent-[var(--color-accent)]"
                />
                Maths in degree (IIT Kanpur)
              </label>
              <label className="flex items-center gap-2">
                <input
                  id="ini"
                  name="ini"
                  type="checkbox"
                  checked={f.ini}
                  onChange={set("ini")}
                  className="h-3.5 w-3.5 rounded accent-[var(--color-accent)]"
                />
                IIT/NIT/BITS graduate (IITD +5)
              </label>
              <label className="flex items-center gap-2">
                <input
                  id="masters"
                  name="masters"
                  type="checkbox"
                  checked={f.masters}
                  onChange={set("masters")}
                  className="h-3.5 w-3.5 rounded accent-[var(--color-accent)]"
                />
                Master's / CA / CS (VGSoM +2)
              </label>
            </div>
          </fieldset>
        </div>
      </form>

      {/* Warnings & Notices */}
      {degreeWarnings(f).map((w) => (
        <p
          key={w}
          role="status"
          className="mb-4 rounded-md border border-warn/30 bg-warn-soft px-4 py-2.5 text-[14px] text-ink"
        >
          {w}
        </p>
      ))}

      {/* Summary tiles: your percentile vs our estimate (not probabilities) */}
      <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-good/40 bg-good-soft/30 p-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[13px] font-bold text-good">
            <span>🟢</span> Above our estimate
          </div>
          <div className="mt-1 text-[26px] font-extrabold text-ink">{counts.safe}</div>
          <div className="text-[11.5px] text-muted">0.5+ %ile above it</div>
        </div>

        <div className="rounded-lg border border-accent/40 bg-accent-soft/30 p-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[13px] font-bold text-accent">
            <span>🟡</span> Close to it
          </div>
          <div className="mt-1 text-[26px] font-extrabold text-ink">{counts.target}</div>
          <div className="text-[11.5px] text-muted">within about 1.5 %ile</div>
        </div>

        <div className="rounded-lg border border-warn/40 bg-warn-soft/30 p-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[13px] font-bold text-warn">
            <span>🔴</span> Below our estimate
          </div>
          <div className="mt-1 text-[26px] font-extrabold text-ink">{counts.dream}</div>
          <div className="text-[11.5px] text-muted">more than 1.5 %ile short</div>
        </div>

        <div className="rounded-lg border border-rule bg-card p-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[13px] font-bold text-ink-soft">
            <span>⚪</span> Not Eligible
          </div>
          <div className="mt-1 text-[26px] font-extrabold text-ink">{counts.ineligible}</div>
          <div className="text-[11.5px] text-muted">fails a minimum or cut-off</div>
        </div>
      </section>

      {/* Control Bar: Filters, Sort, and View Switcher */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter colleges">
          <span className="text-[12.5px] font-bold text-ink mr-1">Show:</span>
          {[
            ["all", `All (${allResults.length})`],
            ["IIM", `IIMs (${allResults.filter((r) => r.college.group === "IIM").length})`],
            ["IIT", `IITs (${allResults.filter((r) => r.college.group === "IIT").length})`],
            ["Other", `Top Non-IIMs (${allResults.filter((r) => r.college.group === "Other").length})`]
          ].map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => setFilterGroup(v)}
              className={`rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                filterGroup === v
                  ? "bg-accent text-paper font-bold"
                  : "border border-rule bg-card text-ink-soft hover:text-ink"
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {/* View Toggle (Table vs Cards) and Sort Selector */}
        <div className="flex items-center gap-2">
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value)}
            className="rounded-md border border-rule bg-card px-2.5 py-1 text-[12.5px] text-ink focus:outline-none"
            aria-label="Sort colleges"
          >
            <option value="targetAsc">Sort by Target %ile (Lowest first)</option>
            <option value="targetDesc">Sort by Target %ile (Highest first)</option>
            <option value="nameAsc">Sort by Name</option>
            <option value="groupAsc">Sort by Group</option>
          </select>

          <div className="flex rounded-md border border-rule bg-card p-0.5" role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => setView("table")}
              title="Matrix Table View"
              className={`rounded px-2.5 py-1 text-[13px] ${
                view === "table" ? "bg-accent-soft font-bold text-ink" : "text-muted hover:text-ink"
              }`}
            >
              📋 Table
            </button>
            <button
              type="button"
              onClick={() => setView("cards")}
              title="Detailed Cards View"
              className={`rounded px-2.5 py-1 text-[13px] ${
                view === "cards" ? "bg-accent-soft font-bold text-ink" : "text-muted hover:text-ink"
              }`}
            >
              🗂️ Cards
            </button>
          </div>
        </div>
      </div>

      {/* Main Results Display */}
      {view === "table" ? (
        <div className="overflow-x-auto rounded-lg border border-rule bg-card shadow-xs">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-rule bg-paper/60 text-[12px] font-bold uppercase tracking-wider text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">College</th>
                <th scope="col" className="px-3 py-3">Group</th>
                <th scope="col" className="px-3 py-3">Category Gate</th>
                <th scope="col" className="px-3 py-3 text-right">Estimated %ile needed</th>
                <th scope="col" className="px-4 py-3 text-center">Status</th>
                <th scope="col" className="px-4 py-3">How they shortlist</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/60 text-ink">
              {filteredResults.map((r) => {
                const c = r.college;
                const tierInfo = TIERS[r.tier] || TIERS.target;
                const g = r.gate;
                const gateStr = g
                  ? `Min ${g.o || 80}%ile (${[g.v && `V:${g.v}`, g.d && `D:${g.d}`, g.q && `Q:${g.q}`].filter(Boolean).join(" ")})`
                  : "No gate";

                return (
                  <tr key={c.slug} className="hover:bg-accent-soft/20 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-ink">{c.name}</div>
                      <div className="flex items-center gap-2 text-[11.5px] text-muted">
                        <span>{c.cycle}</span>
                        {c.sources?.[0]?.url && (
                          <a
                            href={c.sources[0].url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-accent underline hover:text-accent-hover"
                          >
                            policy ↗
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-muted">{c.group}</td>
                    <td className="px-3 py-3.5 tnum text-[12.5px] text-ink-soft">{gateStr}</td>
                    <td className="px-3 py-3.5 text-right font-bold tnum text-[16px] text-ink">
                      {fmt(r.target)}%ile
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                          r.tier === "safe"
                            ? "bg-good-soft text-good"
                            : r.tier === "target"
                            ? "bg-accent-soft text-accent"
                            : r.tier === "dream"
                            ? "bg-warn-soft text-warn"
                            : "bg-paper text-muted border border-rule"
                        }`}
                      >
                        {tierInfo.badge}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] leading-snug text-ink-soft">
                      <div>{r.targetObj.summary || FORMULA_NOTES[c.slug]}</div>
                      {r.compare && (
                        <div className="mt-1 text-[11.5px] text-muted">
                          Last year call cutoff: {r.compare.cutoff} ({r.compare.source})
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Card Breakdown View */
        <div className="space-y-3">
          {filteredResults.map((r) => (
            <ResultCard
              key={r.college.slug}
              r={r}
              f={f}
              open={open === r.college.slug}
              toggle={() => setOpen(open === r.college.slug ? null : r.college.slug)}
            />
          ))}
        </div>
      )}

      {/* Explanatory Methodology Card */}
      <section className="mt-10 rounded-lg border border-rule bg-card p-6 text-[14px] leading-relaxed text-ink-soft">
        <h2 className="mb-3 text-[20px] font-bold text-ink">
          How this works
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-ink">Estimated percentile needed:</strong> for each college we work back from its published shortlisting rules and last year's cut-offs to the CAT percentile your profile might need. Most colleges don't publish everything this needs, so treat each figure as our estimate, not an official cut-off. Colleges change their cut-offs every year.
          </li>
          <li>
            <strong className="text-ink">Profile-based colleges:</strong> for IIM Calcutta, Bangalore, Lucknow, Kozhikode and Indore we use their published profile points where available and assume a topper scaled score of about 115. Some of the inputs these colleges use (like the highest score in the applicant pool) aren't public, so these are the least certain estimates.
          </li>
          <li>
            <strong className="text-ink">Free and open:</strong> no sign-up, and every college links to the official policy we used.
          </li>
          <li>
            <strong className="text-ink">Gender & discipline diversity:</strong> We include the extra points or seats colleges give women (CAP, IIMK, FMS) and academic diversity rating pools (IIM Ahmedabad Table 3).
          </li>
        </ul>
        <p className="mt-4 text-[13px] text-muted">
          Notice a policy change for the 2027–29 admissions cycle?{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=Shortlist%20predictor%20-%20rule%20update`}
            className="text-accent underline"
          >
            Submit an update
          </a>
          .
        </p>
      </section>
    </div>
  );
}

function ResultCard({ r, f, open, toggle }) {
  const c = r.college;
  const tierInfo = TIERS[r.tier] || TIERS.target;
  const current = c.cycle === "2027-29";

  return (
    <div
      className={`rounded-lg border bg-card transition-colors duration-150 ${
        open ? "border-accent/60 shadow-xs" : "border-rule"
      }`}
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between p-4 text-left sm:p-5"
      >
        <div className="min-w-0 flex-1 pr-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[17px] font-bold text-ink">{c.name}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                r.tier === "safe"
                  ? "bg-good-soft text-good"
                  : r.tier === "target"
                  ? "bg-accent-soft text-accent"
                  : r.tier === "dream"
                  ? "bg-warn-soft text-warn"
                  : "bg-paper text-muted border border-rule"
              }`}
            >
              {tierInfo.badge}
            </span>
            <span className="text-[12px] text-muted">
              {current ? "2027–29 policy" : "last year's policy"}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-ink-soft">
            <span>
              Target Needed: <strong className="tnum text-ink">{fmt(r.target)}%ile</strong>
            </span>
            {r.gate && (
              <span className="text-muted">
                Qualifying: Overall {r.gate.o}% ({[r.gate.v && `V:${r.gate.v}`, r.gate.d && `D:${r.gate.d}`, r.gate.q && `Q:${r.gate.q}`].filter(Boolean).join(" ")})
              </span>
            )}
            {r.targetObj.profileStrength && (
              <span className="text-muted">
                Profile: <strong className="text-ink">{r.targetObj.profileStrength}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className={`shrink-0 text-muted transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </span>
        </div>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-rule px-5 pb-5 pt-4 text-[14px] leading-relaxed text-ink-soft">
            <p className="mb-2">
              <strong className="text-ink">Shortlisting Strategy: </strong>
              {r.targetObj.summary || FORMULA_NOTES[c.slug]}
            </p>

            {r.composite && (
              <div className="mt-3 rounded-md border border-rule/60 bg-paper/50 p-3.5">
                <p className="font-bold text-ink">
                  Projected Composite Score: {fmt(r.composite.total, r.composite.max === 1 ? 3 : 2)} / {r.composite.max}
                </p>
                <Meter
                  value={r.composite.total}
                  max={r.composite.max}
                  cutoff={r.compare?.kind === "score" ? r.compare.cutoff : null}
                  tier={r.tier}
                />
                <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {r.composite.parts.map(([k, v]) => (
                    <li key={k} className="flex justify-between gap-3 text-[13px]">
                      <span>{k}</span>
                      <span className="tnum font-medium text-ink">{fmt(v)}</span>
                    </li>
                  ))}
                </ul>
                {r.composite.notes?.length > 0 && (
                  <p className="mt-2 text-[12px] text-muted">
                    {r.composite.notes.join(". ")}.
                  </p>
                )}
              </div>
            )}

            {r.compare && (
              <p className="mt-3 text-[13px] text-muted">
                Last year's cutoff for your category:{" "}
                <strong className="text-ink">{r.compare.cutoff}</strong> ({r.compare.cycle},{" "}
                {r.compare.source})
              </p>
            )}

            {c.sources?.length > 0 && (
              <p className="mt-3 text-[13px]">
                Official Admission Document:{" "}
                {c.sources.map((s, i) => (
                  <a
                    key={i}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mr-3 text-accent underline hover:text-accent-hover"
                  >
                    {s.title || "admission policy"} ↗
                  </a>
                ))}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Num({ id, label, unit = "%ile", hint, placeholder, ...rest }) {
  return (
    <label htmlFor={id} className="block">
      <span className="block text-[13px] font-bold text-ink">{label}</span>
      <span className="mt-1 flex items-center rounded-md border border-rule bg-paper focus-within:border-accent">
        <input
          id={id}
          name={id}
          type="number"
          inputMode="decimal"
          min="0"
          max={rest.max ?? 100}
          step={rest.step ?? "0.01"}
          placeholder={placeholder}
          {...rest}
          className="w-full min-w-0 bg-transparent px-3 py-1.5 text-[14.5px] text-ink tnum focus:outline-none"
        />
        <span className="shrink-0 pr-2.5 text-[12px] text-muted">{unit}</span>
      </span>
      {hint && <span className="mt-1 block text-[11.5px] text-muted">{hint}</span>}
    </label>
  );
}

function Select({ id, label, options, ...rest }) {
  return (
    <label htmlFor={id} className="block">
      <span className="block text-[13px] font-bold text-ink">{label}</span>
      <select
        id={id}
        name={id}
        {...rest}
        className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-1.5 text-[14.5px] text-ink focus:border-accent focus:outline-none"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function Meter({ value, max, cutoff, tier }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      setShown(Math.max(0, Math.min(1, value / max)))
    );
    return () => cancelAnimationFrame(id);
  }, [value, max]);

  const tone =
    tier === "safe"
      ? "bg-good"
      : tier === "target"
      ? "bg-accent"
      : tier === "dream"
      ? "bg-warn"
      : "bg-ink-soft";

  return (
    <div
      className="relative mt-2 mb-4 h-2 rounded-full bg-rule-soft"
      role="img"
      aria-label={`Score ${Math.round(value * 100) / 100} of ${max}${
        cutoff != null ? `, cut-off ${cutoff}` : ""
      }`}
    >
      <span
        className={`meter-fill absolute inset-y-0 left-0 w-full rounded-full ${tone}`}
        style={{ transform: `scaleX(${shown})` }}
      />
      {cutoff != null && (
        <span
          className="absolute -top-1 -bottom-1 w-0.5 bg-ink"
          style={{ left: `${(100 * cutoff) / max}%` }}
        >
          <span className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap text-[11px] text-muted">
            last year {cutoff}
          </span>
        </span>
      )}
    </div>
  );
}
