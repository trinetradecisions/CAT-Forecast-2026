import { useEffect, useState } from "react";
import { useData } from "../lib/data.js";
import { CountUp, useCounter } from "../lib/counter.js";
import { Chat, TARA_PROFILE } from "../components/Tara.jsx";

// Tara and Kit above the form; the exchange changes with where the visitor is.
const CHATS = {
  need: [
    { who: "tara", mood: "worried", text: "What if my 10th marks sink me?" },
    { who: "kit", mood: "calm", text: "At some colleges they count, at others they don't. Put your numbers in and I'll show you, college by college." },
  ],
  call: [
    { who: "tara", mood: "thinking", text: "No scorecard yet. Can I still check?" },
    { who: "kit", mood: "calm", text: "Yes. Use your expected percentiles now, and your real ones in January." },
  ],
  tara: [
    { who: "tara", mood: "happy", text: "These are my numbers. Example profile, not yours." },
    { who: "kit", mood: "wink", text: "Change any box and it becomes yours." },
  ],
  shown: [
    { who: "kit", mood: "happy", text: "Tap any college to see every step of the working, and where each number comes from." },
    { who: "tara", mood: "surprised", text: "Wait, my profile changes the answer that much?" },
  ],
};
import { BANDS, CALLS_AT_MIN, CATS, DISCIPLINES, FORMULA_NOTES, degreeWarnings, gradPct, mathsDefault, neededPercentile, overallScaled, predict } from "../lib/shortlist.js";
import { CONTACT_EMAIL, Loading, Pill } from "../components/ui.jsx";
import Signup from "../components/Signup.jsx";
import { track } from "@vercel/analytics";

// Each college in the call predictor, linked to the same college in the other two tools (cross-tool next steps).
const NEXT = {
  iim_ahmedabad: ["IIM Ahmedabad", "S01"], iim_bangalore: ["IIM Bangalore", "S02"], iim_calcutta: ["IIM Calcutta", "S03"],
  iim_lucknow: ["IIM Lucknow", "S04"], iim_kozhikode: ["IIM Kozhikode", "S05"], iim_indore: ["IIM Indore", "S06"],
  iim_mumbai: ["IIM Mumbai", "S07"], iim_shillong: ["IIM Shillong", "S08"], iim_rohtak: ["IIM Rohtak", "S09"],
  iim_udaipur: [null, "S13"], iim_nagpur: [null, "S15"], iim_amritsar: ["IIM Amritsar", "S18"],
  iim_visakhapatnam: ["IIM Visakhapatnam", "S16"], iim_sambalpur: ["IIM Sambalpur", "S19"], iim_guwahati: [null, null],
  jap_2027: ["IIM Raipur", "S11"], cap_2027: ["CAP IIMs (college not named)", "S17"], fms_delhi: ["FMS Delhi", "S37"],
  iit_delhi_dms: ["IIT Delhi (DMS)", "S41"], iit_kharagpur_vgsom: ["IIT Kharagpur (VGSoM)", "S42"],
  iit_bombay_sjmsom: ["IIT Bombay (SJMSOM)", "S40"], iit_madras_doms: ["IIT Madras (DoMS)", "S43"],
  iit_kanpur: ["IIT Kanpur (DoMS/IME)", null], iit_roorkee: ["IIT Roorkee (DoMS)", null], iisc_mgmt: [null, null],
  iift: ["IIFT", "S39"], mdi_gurgaon: ["MDI", "S22"], spjimr: ["SPJIMR", "S25"], tiss: [null, null],
};

const KEY = "shortlist-inputs-v2";
const DEFAULTS = { category: "general", pwd: false, gender: "male", pOverall: "", pV: "", pD: "", pQ: "", scaled: "",
                   p10: "", p12: "", discipline: "Engineering & Technology", gradMode: "pct", pGrad: "", cgpa: "", cgpaScale: "10",
                   gradConv: "", maths: true, masters: false, profQual: false, weMonths: "0", ini: false };
const GROUPS = [["IIM", "IIMs"], ["IIT", "IIT schools of management"], ["Other", "Other B-schools"]];
const fmt = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toString();

export default function Shortlist() {
  const { data, error } = useData("shortlist");
  // ?example=tara (from Home) opens with Tara's example profile; it is never saved over the visitor's own details.
  const startExample = new URLSearchParams(window.location.search).get("example") === "tara";
  const [f, setF] = useState(() => {
    if (startExample) return { ...DEFAULTS, ...TARA_PROFILE };
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return DEFAULTS; }
  });
  const isTara = Object.entries(TARA_PROFILE).every(([k, v]) => f[k] === v);
  const useTara = () => setF((s) => ({ ...DEFAULTS, ...TARA_PROFILE, pOverall: s.pOverall, pV: s.pV, pD: s.pD, pQ: s.pQ, scaled: s.scaled }));
  const [open, setOpen] = useState(null);
  // Two separate tools on one page, sharing the profile: "need" asks only for your profile and works out the
  // percentile you'd need; "call" takes your percentiles and checks your chances.
  const [mode, setMode] = useState(() => {
    const q = new URLSearchParams(window.location.search).get("mode");
    if (q === "call" || q === "need") return q;
    try { const saved = localStorage.getItem("shortlist-mode"); if (saved) return saved; } catch { /* private mode */ }
    return [10, 11, 0, 1].includes(new Date().getMonth()) ? "call" : "need"; // results season: people have percentiles
  });
  useEffect(() => { if (isTara) return; try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* private mode */ } }, [f, isTara]);
  useEffect(() => { try { localStorage.setItem("shortlist-mode", mode); } catch { /* private mode */ } setOpen(null); }, [mode]);

  const ready = mode === "call" && ["pOverall", "pV", "pD", "pQ"].every((k) => f[k] !== "" && !Number.isNaN(+f[k]));
  // Results show only after "Predict now"; each tool's first prediction in a visit adds 1 to the shared counter.
  const [checks, hitCheck] = useCounter("call-predictor");
  const [shown, setShown] = useState({ need: false, call: false });
  const filled = Number(f.p10) > 0 && Number(f.p12) > 0 && (Number(f.pGrad) > 0 || Number(f.cgpa) > 0);
  const canPredict = filled && (mode === "need" || ready);
  const onPredict = (e) => {
    e.preventDefault();
    if (!canPredict) return;
    if (!shown[mode]) { setShown((s) => ({ ...s, [mode]: true })); hitCheck(); }
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  if (!data) return <Loading error={error} />;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const n = data[0].colleges.length;

  return (
    <div>
      <div className="mb-6 inline-flex rounded-md border border-rule bg-card p-1" role="group" aria-label="Choose a tool">
        {[["call", "Will I get the call?", "Check my calls"], ["need", "What percentile do I need?", "Percentile I need"]].map(([v, l, short]) => (
          <button key={v} type="button" aria-pressed={mode === v} onClick={() => setMode(v)}
                  className={`whitespace-nowrap rounded px-3 py-2 text-[14.5px] sm:px-4 ${mode === v ? "bg-accent font-bold text-paper" : "text-ink-soft hover:text-ink"}`}>
            <span className="sm:hidden">{short}</span><span className="hidden sm:inline">{l}</span>
          </button>
        ))}
      </div>
      <header className="mb-8 max-w-3xl">
        {checks != null && <p className="anim-fade mb-3 text-[15px] text-ink-soft"><CountUp value={checks} className="font-serif text-[20px] text-ink tnum" /> have checked their calls</p>}
        {mode === "need" ? (
          <>
            <h1 key="need" className="anim-in text-[34px] text-ink sm:text-[44px]">What percentile do you need?</h1>
            <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
              Enter your profile, no CAT scores needed. For each of {n} IIMs, IIT B-schools and others we show the minimum percentiles
              for your category and, where the college publishes its formula and last year's cut-off, the overall percentile your
              profile would have needed.
            </p>
          </>
        ) : (
          <>
            <h1 key="call" className="anim-in text-[34px] text-ink sm:text-[44px]">Will you get the call?</h1>
            <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
              Enter your CAT 2026 percentiles and profile. We check them against the shortlisting rules of {n} IIMs, IIT B-schools and
              others, taken from each institute's own admission documents. Use your expected percentiles now, your scorecard in January.
            </p>
          </>
        )}
      </header>

      <div className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-3">
        {(() => { const k = isTara ? "tara" : shown[mode] ? "shown" : mode; return <Chat key={k} lines={CHATS[k]} reserve className="w-full max-w-xl" />; })()}
        {!isTara && (
          <button type="button" onClick={useTara} className="rounded-md border border-rule px-3.5 py-2 text-[14px] text-ink-soft hover:border-accent hover:text-ink">
            Use Tara's profile (example)
          </button>
        )}
      </div>
      <form className="rounded-[5px] border border-rule bg-card p-5 sm:p-6" onSubmit={onPredict} aria-label={mode === "call" ? "Your CAT and profile" : "Your profile"}>
        {mode === "call" && (
          <fieldset className="mb-6 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <legend className="mb-3 text-[15px] font-bold text-ink">Your CAT 2026 percentiles</legend>
            <Num id="pOverall" label="Overall" value={f.pOverall} onChange={set("pOverall")} />
            <Num id="pV" label="VARC" value={f.pV} onChange={set("pV")} />
            <Num id="pD" label="DILR" value={f.pD} onChange={set("pD")} />
            <Num id="pQ" label="QA" value={f.pQ} onChange={set("pQ")} />
            <Num id="scaled" label="Overall scaled score" unit="marks" hint="optional, from your scorecard" value={f.scaled} onChange={set("scaled")} max={204} />
          </fieldset>
        )}
        <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-rule pt-5">
          <button type="submit" disabled={!canPredict}
                  className="rounded-md bg-accent px-6 py-2.5 text-[16px] font-bold text-paper hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50">
            Predict now
          </button>
          {!canPredict && (
            <span className="text-[14px] text-muted">
              Fill in {[mode === "call" && !ready && "your four percentiles", !filled && "Class 10, Class 12 and your degree marks"].filter(Boolean).join(" and ")} first.
            </span>
          )}
          {canPredict && shown[mode] && <span className="text-[14px] text-muted">Results below update as you change your details.</span>}
        </div>
      </form>

      {shown[mode] && (
        <div id="results" key={mode} className="anim-in scroll-mt-20">
          <ResultsTable colleges={data[0].colleges} f={f} mode={mode} ready={ready} open={open} setOpen={setOpen} />
          <Signup page="call-predictor" className="mt-10" />
        </div>
      )}

      <section aria-labelledby="how-h" className="mt-12 rounded-[5px] border border-rule bg-card p-6 text-[14.5px] leading-relaxed text-ink-soft">
        <h2 id="how-h" className="mb-3 text-[22px] text-ink">How this works</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong className="text-ink">Minimum cut-offs</strong> are checked exactly as each institute publishes them, by category and PwD status. Each college shows whether its 2027-29 rules are out or we're using last year's.</li>
          <li><strong className="text-ink">Your score</strong> is calculated with each college's formula, on the same scale as last year's cut-off shown beside it ("/ 100", "/ 85", "%ile"). Where a college ranks marks against other applicants, the topper or your board (IIM Bangalore, Lucknow, Kozhikode, Indore, SJMSOM), the numbers it would need aren't published, so we approximate them the way the public MBA Call Predictor does. Within 3% of the scale either side of the cut-off is "Borderline".</li>
          <li><strong className="text-ink">The percentile you'd need</strong>: your profile points are taken off last year's cut-off and the CAT points left are turned into a percentile with a CAT 2025 score table. "Not possible" means more than anyone scored in CAT 2025. CAT 2026's table will differ, so treat it as a rough guide.</li>
          <li><strong className="text-ink">Percentile cut-offs</strong> (JAP, IISc, IIM Mumbai, Rohtak, CAP, IIT Kanpur, Roorkee, MDI) are compared with your overall percentile directly.</li>
          <li><strong className="text-ink">Where calls reached the minimum</strong> (RTI data for IIM Udaipur, Visakhapatnam, Sambalpur and CAP), the minimum is the cut-off, and your chance is how far above it you are.</li>
          <li><strong className="text-ink">Where nothing is published</strong> (IIM Shillong, Nagpur, Amritsar, Guwahati, SPJIMR, TISS), we say "Eligible · no cut-off published" instead of a made-up chance.</li>
          <li><strong className="text-ink">The number next to each chance</strong> is how far above (+) or below (−) last year's cut-off you are. We don't show a percentage probability: nobody publishes the outcome data needed to calculate one honestly.</li>
          <li>Past cut-offs marked "reported" come from RTI replies published by coaching sites, not the institute. This is a planning aid: actual cut-offs move every year with CAT difficulty and applicant numbers.</li>
        </ul>
        <p className="mt-4 text-[13.5px] text-muted">
          Found a rule that changed? <a href={`mailto:${CONTACT_EMAIL}?subject=Shortlist%20predictor%20-%20rule%20update`}>Tell us</a>.
        </p>
      </section>
    </div>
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
  const noPwd = (f.category && f.category !== "general" && n.category === "general"
    ? " Only the General figure is known, so yours is likely lower." : "")
    + (f.pwd && n.category !== "pwd" ? " No PwD figure was published, so this uses your category's." : "");
  const src = n.source === "reported" ? "reported" : n.source === "third-party" ? "third-party figure, not verified" : "official";
  if (n.kind === "percentile") return n.pct > n.cutoff
    ? `Percentile you'd need: at least ${fmt(n.pct)}, the official minimum for your category, which is higher than last year's${cat} cut-off of ${fmt(n.cutoff)} (${src}).${noPwd}`
    : `Percentile you'd need: about ${fmt(n.pct)} (last year's${cat} cut-off${n.who ? ` for ${n.who}` : ""}, ${src}).${noPwd}`;
  const base = `last year's${cat} cut-off ${fmt(n.cutoff)} (${src}) minus your ${fmt(n.profile)} profile points leaves ${fmt(n.catPoints)} CAT points, a scaled score of about ${fmt(n.scaled, 1)}`;
  if (n.beyond) return `Not possible with this profile: ${base}, more than anyone scored in CAT 2025.${noPwd}`;
  if (n.low) return `Percentile you'd need: under 70, our estimate: ${base}. Last year's score table starts at 70, so we can't be more exact.${noPwd}`;
  return `Percentile you'd need: about ${fmt(n.pct, 1)}, our estimate: ${base}, using CAT 2025's reported score table.${noPwd}`;
}

// One table for every college. "need": published minimums, the percentile you'd need and last year's cut-off.
// "call": published minimums, your score, last year's cut-off and your chance. Click a row for the working and sources.
function ResultsTable({ colleges, f, mode, ready, open, setOpen }) {
  const need = mode === "need";
  const cols = need ? 7 : 8;
  const rows = colleges.map((c) => ({ c, n: neededPercentile(c, f), r: ready ? predict(c, f) : null }));
  // Which colleges' cut-off (as shown in this mode) is reported or unverified, for the legend
  const srcList = (src) => rows.filter(({ n, r }) => (mode === "call" && r?.compare ? r.compare.source : n.source) === src).map(({ c }) => c.name);
  const hasProfile = Number(f.p10) > 0 && Number(f.p12) > 0 && gradPct(f) > 0;
  const counts = rows.reduce((t, { n, r }) => {
    const b = n.kind === "ineligible" ? "ineligible" : r?.band;
    return b ? { ...t, [b]: (t[b] || 0) + 1 } : t;
  }, {});
  const est = ready && overallScaled(f);
  return (
    <section aria-label="Results" className="mt-8">
      {degreeWarnings(f).map((w) => (
        <p key={w} role="status" className="mb-3 rounded-[5px] border border-warn/30 bg-warn-soft px-4 py-3 text-[14.5px] text-ink">{w}</p>
      ))}
      {f.gradMode === "cgpa" && gradPct(f) > 0 && (
        <p className="mb-3 text-[14px] text-muted">Your degree counts as {fmt(gradPct(f), 1)}% for colleges that convert CGPA to a percentage.</p>
      )}
      <p className="mb-4 text-[15px] leading-relaxed text-ink-soft">
        {need
          ? hasProfile
            ? "The percentile you'd need is worked back only for colleges that publish both their formula and last year's cut-off. Elsewhere only the minimums are published: clearing them gets you considered, not called."
            : "Fill in Class 10, Class 12 and your degree above to see the percentile you'd need."
          : ready
            ? <>{["strong", "likely", "borderline", "low", "meets", "ineligible"].filter((b) => counts[b]).map((b) => `${counts[b]} ${BANDS[b].label.toLowerCase()}`).join(", ")}.
                {est.estimated && ` Where a college uses your scaled score, we estimate it at ${fmt(est.value, 1)} from your percentile using CAT 2025's reported score table. Enter your real scaled score once results are out.`}</>
            : "Enter your overall and three sectional percentiles above to see your chances."}
      </p>
      <ShareSummary rows={rows} mode={mode} ready={ready} />
      <div className="overflow-x-auto rounded-[5px] border border-rule bg-card">
        <table className={`w-full ${need ? "min-w-[680px]" : "min-w-[760px]"} border-collapse text-left text-[14px]`}>
          <thead>
            <tr className="text-[12px] font-bold uppercase tracking-wide text-muted">
              <th scope="col" className="sticky left-0 z-10 bg-card px-4 pt-3">College</th>
              <th scope="col" className="px-2 pt-3 text-right">VARC</th>
              <th scope="col" className="px-2 pt-3 text-right">DILR</th>
              <th scope="col" className="px-2 pt-3 text-right">QA</th>
              <th scope="col" className="px-2 pt-3 text-right">Overall</th>
              {need
                ? <th scope="col" className="px-3 pt-3 text-right">%ile you'd need</th>
                : <th scope="col" className="px-3 pt-3 text-right">Your score</th>}
              <th scope="col" className="px-3 pt-3 text-right">Last year's cut-off</th>
              {!need && <th scope="col" className="px-4 pt-3">Status</th>}
            </tr>
            <tr className="border-b border-rule text-[11.5px] text-muted">
              <td className="sticky left-0 z-10 bg-card px-4 pb-2" />
              <td colSpan={4} className="px-2 pb-2 text-center">minimum %ile for your category</td>
              <td colSpan={cols - 5} className="pb-2" />
            </tr>
          </thead>
          {GROUPS.map(([g, title]) => {
            const list = rows.filter((x) => x.c.group === g);
            return list.length ? (
              <tbody key={g}>
                <tr><th colSpan={cols} scope="colgroup" className="bg-paper/60 px-4 py-2 text-[13px] font-bold text-ink">{title}</th></tr>
                {list.map((x) => (
                  <Row key={x.c.slug} {...x} f={f} mode={mode} cols={cols} open={open === x.c.slug} toggle={() => setOpen(open === x.c.slug ? null : x.c.slug)} />
                ))}
              </tbody>
            ) : null;
          })}
        </table>
      </div>
      <div className="mt-2 space-y-1 text-[12.5px] leading-relaxed text-muted">
        <p>
          {need
            ? `"~" is an estimate. "at least" is the official minimum, where there's no cut-off to work back from: clearing it gets you considered, not called.`
            : "Minimums in red are ones you don't clear."}{" "}
          Cut-offs are on each college's own scale and are the institute's own figures unless listed below. Click a college for the working and the source.
        </p>
        {srcList("reported").length > 0 && <p><strong className="font-bold">Reported cut-offs</strong> (from RTI replies posted by coaching sites, not the institute): {srcList("reported").join(", ")}.</p>}
        {srcList("third-party").length > 0 && <p><strong className="font-bold">Unverified cut-offs</strong> (third-party compilation or aggregator sites): {srcList("third-party").join(", ")}.</p>}
      </div>
    </section>
  );
}

// How far above (+) or below (-) last year's cut-off you are, on the college's own scale.
function Margin({ r }) {
  const d = r.compare.diff;
  const dp = r.compare.kind === "score" && r.composite?.max === 1 ? 3 : 1;
  const v = (Math.round(Math.abs(d) * 10 ** dp) / 10 ** dp).toFixed(dp);
  const unit = r.compare.kind === "percentile" ? " %ile" : "";
  return <span className={`text-[12.5px] tnum ${d >= 0 ? "text-good" : "text-warn"}`} title="How far above or below last year's cut-off you are">{d >= 0 ? "+" : "−"}{v}{unit}</span>;
}

function ShareSummary({ rows, mode, ready }) {
  const [done, setDone] = useState("");
  const url = "https://beyondcat.vercel.app/call-predictor";
  let text;
  if (mode === "call" && ready) {
    const c = rows.reduce((t, { n, r }) => { const b = n.kind === "ineligible" ? "ineligible" : r?.band; return b ? { ...t, [b]: (t[b] || 0) + 1 } : t; }, {});
    const parts = ["strong", "likely", "borderline", "low"].filter((b) => c[b]).map((b) => `${c[b]} ${BANDS[b].label.toLowerCase()}`);
    text = `My CAT 2026 call check across ${rows.length} IIMs and B-schools: ${parts.join(", ") || "no chances worked out yet"}. Estimates from last year's cut-offs. Check yours free:`;
  } else {
    const need = rows.filter(({ n }) => n.kind === "score" || n.kind === "percentile").length;
    text = `I checked the CAT percentile my profile needs at ${need} IIMs and B-schools, from their own rules and last year's cut-offs. Check yours free:`;
  }
  const share = async () => {
    track("share_summary", { mode });
    try {
      if (navigator.share) { await navigator.share({ title: "Beyond CAT", text, url }); setDone("Shared"); return; }
      await navigator.clipboard.writeText(`${text} ${url}`); setDone("Copied. Paste it in your CAT group.");
    } catch { /* cancelled */ }
  };
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <button type="button" onClick={share} className="rounded-md border border-accent px-3.5 py-1.5 text-[14px] font-semibold text-accent-strong hover:bg-accent hover:text-paper">Share my summary</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => track("share_summary", { mode, via: "whatsapp" })}
         className="rounded-md border border-rule px-3.5 py-1.5 text-[14px] text-ink-soft no-underline hover:border-accent hover:text-ink">WhatsApp</a>
      {done && <span role="status" className="text-[13px] text-muted">{done}</span>}
    </div>
  );
}

function Row({ c, n, r, f, mode, cols, open, toggle }) {
  const gate = r?.gate ?? n.gate;
  const mine = { o: +f.pOverall, v: +f.pV, d: +f.pD, q: +f.pQ };
  const dash = <span className="text-muted">-</span>;
  const min = (k) => gate?.[k] == null ? dash
    : <span className={r && !(mine[k] >= gate[k]) ? "font-bold text-warn" : ""}>{fmt(gate[k])}</span>;
  const tp = n.source === "third-party";
  const need = n.kind === "score" ? (n.beyond ? "Not possible" : n.low ? "under 70" : `~${fmt(n.pct, 1)}`)
    : n.kind === "percentile" ? (n.pct > n.cutoff ? `at least ${fmt(n.pct)}` : `${tp ? "~" : ""}${fmt(n.pct)}`)
    : n.kind === "minimum" && n.gate?.o != null ? `at least ${fmt(n.gate.o)}`
    : n.kind === "minimum" && n.gate?.v != null ? `${fmt(Math.max(n.gate.v, n.gate.d ?? 0, n.gate.q ?? 0))}+ each section` : null;
  const score = r?.composite ? `${fmt(r.composite.total, r.composite.max === 1 ? 3 : 2)} / ${r.composite.max}` : r && (n.kind === "percentile" || r.compare?.kind === "percentile") ? `${f.pOverall} %ile` : null;
  const mark = () => "";
  const unit = (v, max) => (max ? `${fmt(v, max === 1 ? 3 : 2)} / ${max}` : `${fmt(v)} %ile`);
  const cmp = r?.compare;
  const cut = cmp ? `${unit(cmp.cutoff, cmp.kind === "score" ? r.composite.max : null)}${mark(cmp.source)}`
    : n.cutoff != null ? `${unit(n.cutoff, n.kind === "score" ? n.max : null)}${mark(n.source)}`
    : c.slug === "iim_shillong" ? "not disclosed" : null;
  const inelig = n.kind === "ineligible" || r?.band === "ineligible";
  return (
    <>
      <tr onClick={toggle} className={`cursor-pointer border-b border-rule-soft align-top hover:bg-accent-soft/40 ${open ? "bg-accent-soft/40" : ""}`}>
        <th scope="row" className={`sticky left-0 z-10 px-4 py-3 font-bold text-ink ${open ? "bg-accent-soft" : "bg-card"}`}>
          <button type="button" aria-expanded={open} onClick={(e) => { e.stopPropagation(); toggle(); }} className="flex items-start gap-2 text-left">
            <span aria-hidden className="mt-0.5 w-3 shrink-0 text-muted">{open ? "-" : "+"}</span>
            <span>{c.name}</span>
          </button>
        </th>
        <td className="px-2 py-3 text-right tnum">{min("v")}</td>
        <td className="px-2 py-3 text-right tnum">{min("d")}</td>
        <td className="px-2 py-3 text-right tnum">{min("q")}</td>
        <td className="px-2 py-3 text-right tnum">{min("o")}</td>
        {mode === "need"
          ? <td className="whitespace-nowrap px-3 py-3 text-right tnum font-bold text-ink">{n.kind === "ineligible" ? <span className="text-warn">Not eligible</span> : need ?? dash}</td>
          : <td className="whitespace-nowrap px-3 py-3 text-right tnum">{score ?? dash}</td>}
        <td className="px-3 py-3 text-right tnum">{cut ?? dash}</td>
        {mode === "call" && (
          <td className="whitespace-nowrap px-4 py-3">
            {inelig ? <Pill tone="warn">Not eligible</Pill>
              : r ? <span className="inline-flex flex-wrap items-center gap-1.5"><Pill tone={BANDS[r.band].tone}>{BANDS[r.band].label}</Pill>{r.compare && <Margin r={r} />}</span>
              : dash}
          </td>
        )}
      </tr>
      {open && (
        <tr className="border-b border-rule">
          <td colSpan={cols} className="bg-paper/40 px-5 py-4">
            <div className="sticky left-5 max-w-[calc(100vw-5rem)] sm:max-w-3xl">
              <div className="anim-fade"><Details c={c} n={n} r={r} f={f} mode={mode} /></div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function Details({ c, n, r, f, mode }) {
  const current = c.cycle === "2027-29";
  const reasons = n.kind === "ineligible" ? n.reasons : r?.band === "ineligible" ? [...r.elig, ...r.gateFails.map((x) => `Below the minimum: ${x}`)] : [];
  return (
    <div className="text-[14px] leading-relaxed text-ink-soft">
      <p className="text-[12.5px] text-muted">{current ? "Using the 2027-29 rules." : "Using last year's rules; 2027-29 rules aren't published yet."}</p>
      {reasons.length > 0 && <p className="mt-2 font-bold text-warn">{reasons.join(". ")}.</p>}
      {r?.compare?.kind === "score" && <p className="mt-2">Your score {fmt(r.composite.total)} out of {r.composite.max} vs last year's last call {r.compare.cutoff} ({r.compare.source === "reported" ? "reported" : r.compare.source === "third-party" ? "third-party, not verified" : "official"}). Within {fmt((3 * r.composite.max) / 100, r.composite.max === 1 ? 2 : 1)} either side is "Borderline".</p>}
      {r?.compare?.kind === "percentile" && <p className="mt-2">Your {f.pOverall} percentile vs last year's call cut-off {r.compare.cutoff} ({r.compare.source === "reported" ? "reported" : r.compare.source === "third-party" ? "third-party, not verified" : "official"}).</p>}
      {r?.compare?.atMin && <p className="mt-2">{CALLS_AT_MIN[c.slug]} So clearing the minimum has been enough for a call; how far above it you are is shown next to your chance.</p>}
      {r && !r.compare && r.band === "meets" && <p className="mt-2">{r.gate ? "You clear every minimum this college publishes, but it hasn't published how high last year's interview calls went, so we can't give an honest chance. The final shortlist also uses your profile." : "This college publishes no minimum percentiles, and no past cut-off is available."}</p>}
      {!r && n.kind === "minimum" && CALLS_AT_MIN[c.slug] && <p className="mt-2">{CALLS_AT_MIN[c.slug]} So the minimum shown has been enough for a call.</p>}
      {mode === "need" && ["score", "percentile"].includes(n.kind) && <p className="mt-2">{neededLine(n, f)}</p>}
      {mode === "need" && n.kind === "minimum" && <p className="mt-2">No past cut-off on the same scale to work back from, so we show only the official minimums.</p>}
      {r?.composite && (
        <div className="mt-3">
          <p className="font-bold text-ink">Your score: {fmt(r.composite.total, r.composite.max === 1 ? 3 : 2)} / {r.composite.max}</p>
          <Meter value={r.composite.total} max={r.composite.max} cutoff={r.compare?.kind === "score" ? r.compare.cutoff : null} band={r.band} />
          <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
            {r.composite.parts.map(([k, v]) => <li key={k} className="flex justify-between gap-3"><span>{k}</span><span className="tnum">{fmt(v)}</span></li>)}
          </ul>
          {r.composite.detail && <p className="mt-2 text-[13px]">{r.composite.detail}</p>}
          {r.composite.notes.length > 0 && <p className="mt-2 text-[12.5px] text-muted">{r.composite.notes.join(". ")}.</p>}
        </div>
      )}
      {!r?.composite && FORMULA_NOTES[c.slug] && <p className="mt-2"><strong className="text-ink">How they shortlist: </strong>{FORMULA_NOTES[c.slug]}</p>}
      {r?.context && <p className="mt-2 text-[13px] text-muted">Last year the lowest percentile called was {r.context.value} ({r.context.cycle}, {r.context.source_type}). Profile scores mean this varies a lot by person.</p>}
      {(NEXT[c.slug]?.[0] || NEXT[c.slug]?.[1]) && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] font-semibold">
          <span className="font-normal text-muted">Next for {c.name}:</span>
          {NEXT[c.slug][0] && <a href={`/interviews/${encodeURIComponent(NEXT[c.slug][0])}`}>Read its real interviews →</a>}
          {NEXT[c.slug][1] && <a href={`/mba-roi?college=${NEXT[c.slug][1]}`}>Is it worth the money? →</a>}
        </p>
      )}
      {c.sources?.length > 0 && (
        <p className="mt-3 text-[13px]">Official source: {c.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="mr-3">{s.title || "admission policy"}</a>)}</p>
      )}
    </div>
  );
}
