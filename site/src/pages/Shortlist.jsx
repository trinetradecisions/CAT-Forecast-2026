import { useEffect, useMemo, useState } from "react";
import { useData } from "../lib/data.js";
import { BANDS, CATS, DISCIPLINES, FORMULA_NOTES, degreeWarnings, gradPct, mathsDefault, neededPercentile, overallScaled, predict } from "../lib/shortlist.js";
import { CONTACT_EMAIL, Loading, Pill } from "../components/ui.jsx";

const KEY = "shortlist-inputs-v2";
const DEFAULTS = { category: "general", pwd: false, gender: "male", pOverall: "", pV: "", pD: "", pQ: "", scaled: "",
                   p10: "", p12: "", discipline: "Engineering & Technology", gradMode: "pct", pGrad: "", cgpa: "", cgpaScale: "10",
                   gradConv: "", maths: true, masters: false, profQual: false, weMonths: "0", ini: false };
const GROUPS = [["IIM", "IIMs"], ["IIT", "IIT schools of management"], ["Other", "Other B-schools"]];
const fmt = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toString();

export default function Shortlist() {
  const { data, error } = useData("shortlist");
  const [f, setF] = useState(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return DEFAULTS; }
  });
  const [open, setOpen] = useState(null);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* private mode */ } }, [f]);

  const ready = ["pOverall", "pV", "pD", "pQ"].every((k) => f[k] !== "" && !Number.isNaN(+f[k]));
  const results = useMemo(() => {
    if (!data || !ready) return [];
    return data[0].colleges.map((c) => ({ ...predict(c, f), needed: neededPercentile(c, f) })).sort((a, b) => BANDS[a.band].rank - BANDS[b.band].rank);
  }, [data, f, ready]);

  if (!data) return <Loading error={error} />;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const counts = results.reduce((t, r) => ({ ...t, [r.band]: (t[r.band] || 0) + 1 }), {});
  const est = ready && overallScaled(f);

  return (
    <div>
      <header className="mb-8 max-w-3xl">
        <h1 className="text-[34px] text-ink sm:text-[44px]">Will you get the call?</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
          Check your CAT 2026 percentiles against the shortlisting rules of {data[0].colleges.length} IIMs, IIT B-schools and others,
          taken from each institute's own admission documents. Fill in your profile first to see the percentile you'd need where it
          can be worked out; then add your expected percentiles, or your scorecard in January.
        </p>
      </header>

      <form className="rounded-[5px] border border-rule bg-card p-5 sm:p-6" onSubmit={(e) => e.preventDefault()} aria-label="Your CAT and profile">
        <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <legend className="mb-3 text-[15px] font-bold text-ink">Your CAT 2026 percentiles</legend>
          <Num id="pOverall" label="Overall" value={f.pOverall} onChange={set("pOverall")} />
          <Num id="pV" label="VARC" value={f.pV} onChange={set("pV")} />
          <Num id="pD" label="DILR" value={f.pD} onChange={set("pD")} />
          <Num id="pQ" label="QA" value={f.pQ} onChange={set("pQ")} />
          <Num id="scaled" label="Overall scaled score" unit="marks" hint="optional, from your scorecard" value={f.scaled} onChange={set("scaled")} max={204} />
        </fieldset>
        <fieldset className="mt-6 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <legend className="mb-3 text-[15px] font-bold text-ink">About you</legend>
          <Select id="category" label="Category" value={f.category} onChange={set("category")} options={CATS} />
          <Select id="gender" label="Gender" value={f.gender} onChange={set("gender")}
                  options={[["male", "Male"], ["female", "Female"], ["transgender", "Transgender"]]} />
          <Num id="p10" label="Class 10" unit="%" value={f.p10} onChange={set("p10")} />
          <Num id="p12" label="Class 12" unit="%" value={f.p12} onChange={set("p12")} />
          <Num id="weMonths" label="Full-time work experience" unit="months" hint="after graduation, as on 31 July 2026" value={f.weMonths} onChange={set("weMonths")} max={240} step="1" />
          <div className="flex flex-col justify-end gap-2 text-[14px] text-ink-soft sm:col-span-1 lg:col-span-3">
            <label className="flex items-start gap-2"><input id="pwd" name="pwd" type="checkbox" checked={f.pwd} onChange={set("pwd")} className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]" /> Person with disability (PwD)</label>
          </div>
        </fieldset>
        <fieldset className="mt-6 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <legend className="mb-3 text-[15px] font-bold text-ink">Your bachelor's degree</legend>
          <label htmlFor="discipline" className="block sm:col-span-2">
            <span className="block text-[13px] font-bold text-ink">Discipline</span>
            <select id="discipline" name="discipline" value={f.discipline}
                    onChange={(e) => { const d = e.target.value; setF((s) => ({ ...s, discipline: d, maths: mathsDefault(d) || s.maths })); }}
                    className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2 text-[15px] text-ink focus:border-accent focus:outline-none">
              {DISCIPLINES.map(([group, items]) => (
                <optgroup key={group} label={group}>{items.map((d) => <option key={d} value={d}>{d}</option>)}</optgroup>
              ))}
            </select>
            <span className="mt-1 block text-[12px] text-muted">BTech/BE in any branch, including CS, is Engineering & Technology. BSc CS or BCA is Computer Science & IT.</span>
          </label>
          <div className="block" role="group" aria-labelledby="grad-mode-label">
            <span id="grad-mode-label" className="block text-[13px] font-bold text-ink">Marks given as</span>
            <span className="mt-1 flex rounded-md border border-rule p-0.5">
              {[["pct", "Percentage"], ["cgpa", "CGPA"]].map(([v, l]) => (
                <button key={v} type="button" aria-pressed={f.gradMode === v} onClick={() => setF((s) => ({ ...s, gradMode: v }))}
                        className={`flex-1 rounded px-2 py-1.5 text-[14px] ${f.gradMode === v ? "bg-accent-soft font-bold text-ink" : "text-ink-soft hover:text-ink"}`}>{l}</button>
              ))}
            </span>
          </div>
          {f.gradMode === "pct" ? (
            <Num id="pGrad" label="Degree aggregate" unit="%" hint="final-year: your aggregate so far" value={f.pGrad} onChange={set("pGrad")} />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Num id="cgpa" label="CGPA" unit="" value={f.cgpa} onChange={set("cgpa")} max={Number(f.cgpaScale) || 10} />
              <Select id="cgpaScale" label="Out of" value={f.cgpaScale} onChange={set("cgpaScale")} options={[["10", "10"], ["4", "4"], ["7", "7"], ["5", "5"]]} />
            </div>
          )}
          {f.gradMode === "cgpa" && (
            <Num id="gradConv" label="University's own % conversion" unit="%" hint="optional; otherwise CGPA / scale x 100" value={f.gradConv} onChange={set("gradConv")} />
          )}
          <div className="flex flex-col justify-end gap-2 text-[14px] text-ink-soft sm:col-span-2">
            <label className="flex items-start gap-2"><input id="maths" name="maths" type="checkbox" checked={f.maths} onChange={set("maths")} className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]" /> Mathematics was a subject in my degree</label>
            <label className="flex items-start gap-2"><input id="ini" name="ini" type="checkbox" checked={f.ini} onChange={set("ini")} className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]" /> Graduated from an IIT, NIT, IIIT or other MoE-funded institute, an Institute of National Importance, or an Institute of Eminence (e.g. BITS Pilani, Manipal)</label>
            <label className="flex items-start gap-2"><input id="masters" name="masters" type="checkbox" checked={f.masters} onChange={set("masters")} className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]" /> I also have a master's degree</label>
            <label className="flex items-start gap-2"><input id="profQual" name="profQual" type="checkbox" checked={f.profQual} onChange={set("profQual")} className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]" /> I'm a CA, CS, CMA, CFA or FRM</label>
          </div>
        </fieldset>
      </form>

      {!ready ? (
        <Needed colleges={data[0].colleges} f={f} />
      ) : (
        <section aria-label="Results" className="mt-8">
          {degreeWarnings(f).map((w) => (
            <p key={w} role="status" className="mb-3 rounded-[5px] border border-warn/30 bg-warn-soft px-4 py-3 text-[14.5px] text-ink">{w}</p>
          ))}
          {f.gradMode === "cgpa" && gradPct(f) > 0 && (
            <p className="mb-3 text-[14px] text-muted">Your degree counts as {fmt(gradPct(f), 1)}% for colleges that convert CGPA to a percentage.</p>
          )}
          <p className="mb-5 text-[15px] leading-relaxed text-ink-soft">
            {["strong", "likely", "borderline", "low", "meets", "ineligible"].filter((b) => counts[b]).map((b) => `${counts[b]} ${BANDS[b].label.toLowerCase()}`).join(", ")}.
            {est.estimated && ` Where a college uses your scaled score, we estimate it at ${fmt(est.value, 1)} from your percentile using CAT 2025's reported score table. Enter your real scaled score once results are out.`}
          </p>
          {GROUPS.map(([g, title]) => {
            const rows = results.filter((r) => r.college.group === g);
            return rows.length ? (
              <div key={g} className="mb-8">
                <h2 className="mb-3 text-[22px] text-ink">{title}</h2>
                <ul className="space-y-2">
                  {rows.map((r) => <Result key={r.college.slug} r={r} f={f} open={open === r.college.slug} toggle={() => setOpen(open === r.college.slug ? null : r.college.slug)} />)}
                </ul>
              </div>
            ) : null;
          })}
        </section>
      )}

      <section aria-labelledby="how-h" className="mt-12 rounded-[5px] border border-rule bg-card p-6 text-[14.5px] leading-relaxed text-ink-soft">
        <h2 id="how-h" className="mb-3 text-[22px] text-ink">How this works</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong className="text-ink">Minimum cut-offs</strong> are checked exactly as each institute publishes them, by category and PwD status. Each college shows whether its 2027-29 rules are out or we're using last year's.</li>
          <li><strong className="text-ink">A score is calculated</strong> only where the institute publishes its full formula and a past cut-off on the same scale exists: IIM Calcutta, IIT Delhi (DMS) and IIT Madras (DoMS). Chances compare your score with last year's last call: within 3 points either side is "Borderline".</li>
          <li><strong className="text-ink">The percentile you'd need</strong> is worked back for those same five colleges only: your profile points are taken off last year's cut-off and the CAT points left are turned into a percentile with CAT 2025's reported score table. CAT 2026's table will differ, so treat it as a rough guide.</li>
          <li><strong className="text-ink">Percentile comparisons</strong> are used only where calls go on percentile alone: the JAP IIMs and IISc.</li>
          <li><strong className="text-ink">Everywhere else</strong> the formula depends on numbers institutes never publish (averages across all applicants, the topper's score, board-wise statistics). We show "Meets the minimum" and what the college weighs, instead of a made-up chance.</li>
          <li>Past cut-offs marked "reported" come from RTI replies published by coaching sites, not the institute. This is a planning aid: actual cut-offs move every year with CAT difficulty and applicant numbers.</li>
        </ul>
        <p className="mt-4 text-[13.5px] text-muted">
          Found a rule that changed? <a href={`mailto:${CONTACT_EMAIL}?subject=Shortlist%20predictor%20-%20rule%20update`}>Tell us</a>.
        </p>
      </section>
    </div>
  );
}

function Result({ r, f, open, toggle }) {
  const c = r.college, b = BANDS[r.band];
  const current = c.cycle === "2027-29";
  let line;
  if (r.band === "ineligible") line = [...r.elig, ...r.gateFails.map((x) => `Below the minimum: ${x}`)].join(". ");
  else if (r.compare?.kind === "score") line = `Your score ${fmt(r.composite.total)} out of ${r.composite.max} vs last year's last call ${r.compare.cutoff} (${r.compare.source === "reported" ? "reported" : "official"})`;
  else if (r.compare?.kind === "percentile") line = `Your ${f.pOverall} percentile vs last year's call cut-off ${r.compare.cutoff} (${r.compare.source === "reported" ? "reported" : "official"})`;
  else line = r.gate ? "You clear the published minimum percentiles. The final shortlist uses more than CAT." : "No minimum percentiles published.";
  return (
    <li className={`rounded-[5px] border bg-card ${open ? "border-accent/50" : "border-rule"}`}>
      <button type="button" onClick={toggle} aria-expanded={open} className="w-full px-5 py-4 text-left">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[16px] font-bold text-ink">{c.name}</span>
          <Pill tone={b.tone}>{b.label}</Pill>
          <span className="text-[12px] text-muted">{current ? "2027-29 rules" : "last year's rules (2027-29 not published yet)"}</span>
        </span>
        <span className="mt-1.5 block text-[14px] leading-relaxed text-ink-soft">{line}</span>
        {r.band !== "ineligible" && r.needed && ["score", "percentile"].includes(r.needed.kind) && (
          <span className="mt-1 block text-[13.5px] text-muted">{neededLine(r.needed, f)}</span>
        )}
      </button>
      {open && (
        <div className="border-t border-rule px-5 pb-5 pt-4 text-[14px] leading-relaxed text-ink-soft">
          {r.gate && (
            <p><strong className="text-ink">Minimum for you: </strong>
              {[r.gate.o != null && `overall ${r.gate.o}`, r.gate.v != null && `VARC ${r.gate.v}`, r.gate.d != null && `DILR ${r.gate.d}`, r.gate.q != null && `QA ${r.gate.q}`].filter(Boolean).join(", ")}
            </p>
          )}
          {r.composite && (
            <div className="mt-3">
              <p className="font-bold text-ink">Your score: {fmt(r.composite.total, r.composite.max === 1 ? 3 : 2)} / {r.composite.max}</p>
              <Meter value={r.composite.total} max={r.composite.max} cutoff={r.compare?.kind === "score" ? r.compare.cutoff : null} band={r.band} />
              <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
                {r.composite.parts.map(([k, v]) => <li key={k} className="flex justify-between gap-3"><span>{k}</span><span className="tnum">{fmt(v)}</span></li>)}
              </ul>
              {r.composite.detail && <p className="mt-2 text-[13px] text-ink-soft">{r.composite.detail}</p>}
              {r.composite.notes.length > 0 && <p className="mt-2 text-[12.5px] text-muted">{r.composite.notes.join(". ")}.</p>}
            </div>
          )}
          {!r.composite && FORMULA_NOTES[c.slug] && <p className="mt-2"><strong className="text-ink">How they shortlist: </strong>{FORMULA_NOTES[c.slug]}</p>}
          {r.context && <p className="mt-2 text-[13px] text-muted">Last year the lowest percentile called was {r.context.value} ({r.context.cycle}, {r.context.source_type}). Profile scores mean this varies a lot by person.</p>}
          {c.sources?.length > 0 && (
            <p className="mt-3 text-[13px]">Official source: {c.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="mr-3">{s.title || "admission policy"}</a>)}</p>
          )}
        </div>
      )}
    </li>
  );
}

function Num({ id, label, unit = "%ile", hint, ...rest }) {
  return (
    <label htmlFor={id} className="block">
      <span className="block text-[13px] font-bold text-ink">{label}</span>
      <span className="mt-1 flex items-center rounded-md border border-rule bg-paper focus-within:border-accent">
        <input id={id} name={id} type="number" inputMode="decimal" min="0" max={rest.max ?? 100} step={rest.step ?? "0.01"} {...rest}
               className="w-full min-w-0 bg-transparent px-3 py-2 text-[15px] text-ink tnum focus:outline-none" />
        <span className="shrink-0 pr-3 text-[12px] text-muted">{unit}</span>
      </span>
      {hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

function Select({ id, label, options, ...rest }) {
  return (
    <label htmlFor={id} className="block">
      <span className="block text-[13px] font-bold text-ink">{label}</span>
      <select id={id} name={id} {...rest} className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2 text-[15px] text-ink focus:border-accent focus:outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function Meter({ value, max, cutoff, band }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setShown(Math.max(0, Math.min(1, value / max)))); return () => cancelAnimationFrame(id); }, [value, max]);
  const tone = band === "strong" || band === "likely" ? "bg-good" : band === "borderline" ? "bg-accent" : band === "low" ? "bg-warn" : "bg-ink-soft";
  return (
    <div className="relative mt-3 mb-5 h-2.5 rounded-full bg-rule-soft" role="img"
         aria-label={`Score ${Math.round(value * 100) / 100} of ${max}${cutoff != null ? `, last year's cut-off ${cutoff}` : ""}`}>
      <span className={`meter-fill absolute inset-y-0 left-0 w-full rounded-full ${tone}`} style={{ transform: `scaleX(${shown})` }} />
      {cutoff != null && (
        <span className="absolute -top-1 -bottom-1 w-0.5 bg-ink" style={{ left: `${(100 * cutoff) / max}%` }}>
          <span className="absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap text-[11.5px] text-muted">last year {cutoff}</span>
        </span>
      )}
    </div>
  );
}

// The percentile needed, in words. Only for colleges where it can be worked back (see neededPercentile).
function neededLine(n, f = {}) {
  const name = { nc_obc: "NC-OBC", ews: "EWS", sc: "SC", st: "ST", pwd: "PwD" }[n.category] || "";
  const cat = name ? ` ${name}` : "";
  const noPwd = f.pwd && n.category !== "pwd" ? " No PwD figure was published, so this uses your category's." : "";
  const src = n.source === "reported" ? "reported" : "official";
  if (n.kind === "percentile") return `Percentile you'd need: about ${fmt(n.pct)} (last year's${cat} cut-off, ${src}).${noPwd}`;
  const base = `last year's${cat} cut-off ${fmt(n.cutoff)} (${src}) minus your ${fmt(n.profile)} profile points leaves ${fmt(n.catPoints)} CAT points, a scaled score of about ${fmt(n.scaled, 1)}`;
  if (n.beyond) return `Percentile you'd need: above 99.9, our estimate: ${base}, more than the 99.9 percentile scored in CAT 2025.${noPwd}`;
  if (n.low) return `Percentile you'd need: under 70, our estimate: ${base}. Last year's score table starts at 70, so we can't be more exact.${noPwd}`;
  return `Percentile you'd need: about ${fmt(n.pct, 1)}, our estimate: ${base}, using CAT 2025's reported score table.${noPwd}`;
}

// Shown before percentiles are entered: what this profile would need, college by college.
function Needed({ colleges, f }) {
  const rows = colleges.map((c) => ({ c, n: neededPercentile(c, f) }));
  const hasProfile = Number(f.p10) > 0 && Number(f.p12) > 0 && gradPct(f) > 0;
  const gateText = (g) => [g.o != null && `overall ${g.o}`, g.v != null && `VARC ${g.v}`, g.d != null && `DILR ${g.d}`, g.q != null && `QA ${g.q}`].filter(Boolean).join(", ");
  return (
    <section aria-labelledby="need-h" className="mt-8">
      <h2 id="need-h" className="text-[24px] text-ink">What percentile would you need?</h2>
      <p className="mt-2 max-w-[70ch] text-[15px] leading-relaxed text-ink-soft">
        {hasProfile
          ? "Worked back from last year's cut-off only where a college publishes both its formula and that cut-off. Elsewhere we show the official minimum percentiles; clearing them gets you considered, not called. Add your percentiles above to check your calls."
          : "Fill in Class 10, Class 12 and your degree marks above to see this for your profile."}
      </p>
      {degreeWarnings(f).filter((w) => !/Enter your bachelor/.test(w)).map((w) => (
        <p key={w} role="status" className="mt-3 rounded-[5px] border border-warn/30 bg-warn-soft px-4 py-3 text-[14.5px] text-ink">{w}</p>
      ))}
      {hasProfile && GROUPS.map(([g, title]) => {
        const list = rows.filter((r) => r.c.group === g);
        return list.length ? (
          <div key={g} className="mt-6">
            <h3 className="mb-2 text-[18px] text-ink">{title}</h3>
            <ul className="divide-y divide-rule-soft rounded-[5px] border border-rule bg-card">
              {list.map(({ c, n }) => (
                <li key={c.slug} className="px-5 py-3 text-[14px] leading-relaxed">
                  <span className="font-bold text-ink">{c.name}</span>
                  <span className="mt-0.5 block text-ink-soft">
                    {n.kind === "ineligible" ? `Not eligible: ${n.reasons.join(". ")}`
                      : n.kind === "score" || n.kind === "percentile" ? neededLine(n, f)
                      : n.kind === "minimum" ? `No past cut-off to work back from. Official minimum: ${gateText(n.gate)}.`
                      : "No minimum percentiles or past cut-off published."}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null;
      })}
    </section>
  );
}
