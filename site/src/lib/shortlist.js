// CAT 2026 shortlist (interview-call) predictor. Stage 1 only: will you get a call, not final selection.
// Rules come from each institute's own admission documents (see data/shortlist/colleges/*.json and
// site/public/data/shortlist.json). Nothing here invents a cut-off: where a college depends on numbers it never
// publishes, we say so instead of guessing.

export const CATS = [["general", "General"], ["ews", "EWS"], ["nc_obc", "NC-OBC"], ["sc", "SC"], ["st", "ST"]];

// CAT 2025 scaled score at each percentile, as reported by Cracku (not official). Used ONLY to estimate scaled
// scores before CAT 2026 results; once you have your scorecard, enter your real scaled score instead.
const CURVE_2025 = {
  o: [[0, 0], [70, 29.5], [80, 38], [85, 44.2], [90, 51.5], [95, 62.3], [99, 84.8], [99.5, 93], [99.9, 111.48]],
};
function interp(curve, p) {
  if (p <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i - 1], [x2, y2] = curve[i];
    if (p <= x2) return y1 + ((p - x1) * (y2 - y1)) / (x2 - x1);
  }
  const [x1, y1] = curve[curve.length - 2], [x2, y2] = curve[curve.length - 1];
  return y2 + ((p - x2) * (y2 - y1)) / (x2 - x1);
}
export function overallScaled(inp) {
  if (Number(inp.scaled) > 0) return { value: Number(inp.scaled), estimated: false };
  return { value: interp(CURVE_2025.o, Number(inp.pOverall) || 0), estimated: true };
}

const MAX_POSSIBLE = 204; // 68 questions x 3 marks; colleges that divide by the "maximum possible" score

const nonMale = (inp) => inp.gender === "female" || inp.gender === "transgender";

// IIM Ahmedabad's 20 undergraduate disciplines (Admission Policy PGP 2027-29, Table 3), grouped for the form.
export const DISCIPLINES = [
  ["Engineering and technology", ["Engineering & Technology", "Architecture & Planning"]],
  ["Computing, maths and science", ["Computer Science & IT", "Mathematics", "Statistics & Actuarial Science", "Pure Sciences", "Life Sciences"]],
  ["Commerce, economics and management", ["Commerce, Accounting & Finance", "Economics", "Management", "Professional (CA/CS/ICWA/FIAI)"]],
  ["Health and agriculture", ["Medical & Health Sciences", "Agriculture & Allied Sciences", "Hospitality & Food Sciences"]],
  ["Arts, law and media", ["Arts & Humanities", "Social Sciences", "Law", "Journalism & Media", "Fashion & Design", "Others"]],
];
export const isEngineer = (inp) => inp.discipline === "Engineering & Technology";
const MATHS_LIKELY = new Set(["Engineering & Technology", "Computer Science & IT", "Mathematics", "Statistics & Actuarial Science", "Economics"]);
export const mathsDefault = (discipline) => MATHS_LIKELY.has(discipline);

// Degree marks as a percentage. CGPA: the university's own conversion if given, else CGPA / scale x 100
// (the rule IIM Ahmedabad and others state when a university has no conversion scheme).
export function gradPct(inp) {
  if (inp.gradMode === "cgpa") {
    if (Number(inp.gradConv) > 0) return Number(inp.gradConv);
    const g = Number(inp.cgpa), sc = Number(inp.cgpaScale) || 10;
    return g > 0 ? (100 * g) / sc : 0;
  }
  return Number(inp.pGrad) || 0;
}
// IIT Kharagpur VGSoM's mandatory CGPA conversion (2026-28 policy), used even if the university has its own.
function vgsomGradPct(inp) {
  if (inp.gradMode !== "cgpa" || !(Number(inp.cgpa) > 0)) return gradPct(inp);
  const sc = Number(inp.cgpaScale) || 10;
  return 60 + (40 / 3.5) * ((Number(inp.cgpa) / sc) * 10 - 6.5);
}
export function degreeWarnings(inp) {
  const w = [];
  if (inp.gradMode !== "cgpa" && Number(inp.pGrad) > 0 && Number(inp.pGrad) < 15)
    w.push(`${inp.pGrad} looks like a CGPA, not a percentage. Switch your degree marks to CGPA.`);
  if (!(gradPct(inp) > 0)) w.push("Enter your bachelor's marks to check each college's degree minimum.");
  return w;
}

// ---- minimum-cutoff check ------------------------------------------------------------------------------------
function gateFor(c, inp) {
  const cat = inp.category;
  const g = c.gates || {};
  if (c.slug === "spjimr") return g.base.general; // SPJIMR: no category relaxations
  let gate = (inp.pwd && g.pwd?.[cat]) || g.base?.[cat] || null;
  if (c.slug === "cap_2027" && nonMale(inp)) { // CAP 2026 relaxation for female & transgender candidates
    const rel = { general: [85, 65, 65, 65], ews: [70, 50, 50, 50], nc_obc: [70, 45, 45, 45], sc: [55, 40, 40, 40], st: [35, 25, 30, 30] }[cat];
    if (rel && !inp.pwd) gate = { o: rel[0], v: rel[1], d: rel[2], q: rel[3] };
  }
  if (c.slug === "iim_sambalpur" && cat === "general" && !inp.pwd && (nonMale(inp) || (Number(inp.weMonths) || 0) >= 12))
    gate = { ...gate, o: 85 }; // 85 for women and for men with at least one year of work experience
  return gate;
}

function checkGate(c, inp) {
  const g = gateFor(c, inp);
  if (!g) return { gate: null, pass: true, fails: [] };
  const mine = { o: +inp.pOverall, v: +inp.pV, d: +inp.pD, q: +inp.pQ };
  const fails = [["o", "Overall"], ["v", "VARC"], ["d", "DILR"], ["q", "QA"]]
    .filter(([k]) => g[k] != null && !(mine[k] >= g[k]))
    .map(([k, l]) => `${l} ${mine[k] || 0} < ${g[k]}`);
  return { gate: g, pass: fails.length === 0, fails };
}

// Minimum bachelor's percentage from the college's own document (c.eligibility.min_grad_pct); where a college
// only defers to CAT eligibility we use CAT's own rule: 50%, or 45% for SC, ST and PwD.
function gradMinimum(c, inp) {
  const m = c.eligibility?.min_grad_pct || {};
  if (/no minimum/i.test(m.note || "")) return null; // e.g. TISS states no minimum percentage
  const cat = inp.category, reserved = ["sc", "st"].includes(cat) || inp.pwd;
  const keys = inp.pwd ? ["pwd", "sc_st_pwd", "obc_ncl_ews_pwd_cw", "sc_st_pd"] : [];
  keys.push(cat, ...(cat === "sc" || cat === "st" ? ["sc_st_pwd", "sc_st", "sc_st_pd"] : ["general_ews_obc", "obc_ncl_ews_pwd_cw"]),
            "all_categories", reserved ? "sc_st_pwd" : "general");
  for (const k of keys) {
    if (k === "obc_ncl_ews_pwd_cw" && cat === "general" && !inp.pwd) continue;
    if (typeof m[k] === "number") return m[k];
    if (k in m && m[k] !== null && typeof m[k] !== "number") return null; // e.g. "passing marks", "First Class"
  }
  return reserved ? 45 : 50;
}

function eligibility(c, inp) {
  const out = [];
  const reserved = ["sc", "st"].includes(inp.category) || inp.pwd;
  const g = gradPct(inp), engineer = isEngineer(inp);
  if (g > 0 && !(inp.gradMode !== "cgpa" && g < 15)) {
    const min = c.slug === "iisc_mgmt" ? 60 : gradMinimum(c, inp);
    if (min && g < min) out.push(`${c.slug === "iisc_mgmt" ? "First class (60%)" : `${min}%`} needed in your bachelor's degree; yours is ${Math.round(g * 10) / 10}%`);
  }
  if (c.slug === "iim_kozhikode") {
    const min = reserved ? 55 : 60;
    if (+inp.p10 < min || +inp.p12 < min) out.push(`${min}% needed in Class 10 and 12`);
  }
  if (c.slug === "iit_kanpur") {
    if (!reserved && (+inp.p10 < 65 || +inp.p12 < 65)) out.push("65% needed in Class 10 and 12");
    if (!inp.maths) out.push("Mathematics must be a subject in your bachelor's degree");
  }
  if (c.slug === "iisc_mgmt" && !engineer) out.push("Only BE/BTech graduates are eligible");
  if (c.slug === "iit_kharagpur_vgsom" && !engineer && !inp.masters)
    out.push("Needs a 4-year engineering, technology or pharmacy degree, or a master's degree");
  return out;
}

// ---- composite scores, only where the formula and a past cut-off are on the same, published scale -----------
const slab = (x, rows) => { for (const [min, pts] of rows) if (x >= min) return pts; return 0; };

const iimaRating = (x) => (x > 90 ? 10 : x > 80 ? 8 : x > 70 ? 5 : x > 60 ? 3 : x > 55 ? 2 : 1);

const COMPOSITES = {
  // IIM Ahmedabad, Admission Policy PGP 2027-29: AR = A + B + C + D + E (max 38); raw composite = 0.35 x AR / top-50 average
  // + 0.65 x percentile / 100, then normalised within the UG discipline. The top-50 average and discipline top-1% are not
  // published; we assume a perfect 38 and 1.0, so the figure is your raw composite, not IIMA's final number.
  iim_ahmedabad(inp) {
    const m = +inp.weMonths || 0;
    const A = iimaRating(+inp.p10), B = iimaRating(+inp.p12), C = iimaRating(gradPct(inp));
    const D = m < 12 ? 0 : m <= 36 ? 0.2 * (m - 11) : 5, E = nonMale(inp) ? 3 : 0;
    const ar = A + B + C + D + E;
    return { max: 1, noCompare: true, parts: [["Profile rating out of 38 (x 0.35 / 38)", (0.35 * ar) / 38], ["CAT percentile (x 0.65)", (0.65 * +inp.pOverall) / 100]],
             detail: `Profile rating ${Math.round(ar * 100) / 100} of 38: Class 10 ${A}, Class 12 ${B}, degree ${C}, work experience ${Math.round(D * 100) / 100}, gender ${E}`,
             notes: ["IIMA divides by the average of the top 50 ratings (we assume 38) and then normalises within your degree discipline (not published), so this is your raw composite", "No past cut-off on this new scale yet"] };
  },
  // IIT Kharagpur VGSoM, 2026-28: CAT out of 20 + A (10th, 3) + B (12th, 4) + C/D (degree) + E (master's) + F (PG/professional, 2) + G (work-ex, 5) + 4 for women.
  iit_kharagpur_vgsom(inp) {
    const s = overallScaled(inp), d = (+inp.weMonths || 0) * 30.44, g = vgsomGradPct(inp);
    const parts = [["CAT (20)", (20 * s.value) / MAX_POSSIBLE],
      ["Class 10 (3)", slab(+inp.p10, [[85, 3], [75, 2], [65, 1]])], ["Class 12 (4)", slab(+inp.p12, [[85, 4], [75, 3], [65, 2], [55, 1]])],
      [isEngineer(inp) ? "Degree, BE/BTech (7)" : "Degree, BSc/BCom/BA (4)", isEngineer(inp) ? slab(g, [[90, 7], [80, 6], [70, 5], [60, 4]]) : slab(g, [[80, 4], [70, 2], [60, 1]])],
      ["PG / professional (2)", (inp.masters ? 1 : 0) + (inp.profQual ? 1 : 0)],
      ["Work experience (5)", d < 180 ? 0 : d <= 730 ? 3 + (d - 180) * 0.003636 : d <= 1827 ? 5 - (d - 730) * 0.003646 : 0],
      ["Gender diversity (4)", inp.gender === "female" ? 4 : 0]];
    return { max: 45, parts, notes: [s.estimated && "CAT scaled score estimated from your percentile", "CAT taken as scaled score / 204 x 20",
      inp.gradMode === "cgpa" && "Degree % converted with VGSoM's formula: 60 + (40/3.5) x (CGPA/scale x 10 - 6.5)", "Work experience counted as on 31 July 2026", "Master's rating (E) not included"].filter(Boolean) };
  },
  // IIFT MBA (IB/BA), 2026-28 as reported (Careers360; the official prospectus is behind an OTP form):
  // CAT score / maximum x 90 + work experience (max 5, peaks at 30-36 months) + 5 for female / other gender.
  iift(inp) {
    const s = overallScaled(inp), m = +inp.weMonths || 0;
    const we = m < 6 ? 0 : m <= 12 ? 1 : m <= 18 ? 2 : m <= 24 ? 3 : m <= 30 ? 4 : m <= 36 ? 5 : m <= 42 ? 4 : m <= 48 ? 3 : m <= 54 ? 2 : m <= 60 ? 1 : 0;
    const parts = [["CAT (90)", (90 * s.value) / MAX_POSSIBLE], ["Work experience (5)", we], ["Gender diversity (5)", nonMale(inp) ? 5 : 0]];
    return { max: 100, parts, notes: [s.estimated && "CAT scaled score estimated from your percentile", "Formula as reported for 2026-28, not from an IIFT document",
      "Maximum CAT score taken as 204"].filter(Boolean) };
  },
  // IIT Bombay SJMSOM, 2026-28: CAT 75 + academics 20 + work experience 5 (official split). The academic breakdown
  // (degree 10, Class 12 5, Class 10 5) and the 24-36 month work-ex peak come from the owner's third-party compilation;
  // marks are scored in proportion. Women have their own official cut-off, so no gender points are added.
  iit_bombay_sjmsom(inp) {
    const s = overallScaled(inp), m = +inp.weMonths || 0;
    const parts = [["CAT (75)", (75 * s.value) / MAX_POSSIBLE], ["Degree (10)", (10 * Math.min(gradPct(inp), 100)) / 100],
      ["Class 12 (5)", (5 * Math.min(+inp.p12 || 0, 100)) / 100], ["Class 10 (5)", (5 * Math.min(+inp.p10 || 0, 100)) / 100],
      ["Work experience (5)", m >= 24 && m <= 36 ? 5 : 0]];
    return { max: 100, parts, notes: [s.estimated && "CAT scaled score estimated from your percentile", "Maximum CAT score taken as 204",
      "Academic split from a third-party compilation, scored in proportion to your marks; not verified",
      "Work experience counted only at 24-36 months, the one band reported"].filter(Boolean) };
  },
  // IIM Calcutta, MBA 2027-29 policy: (A/B) x 56 + Class 10 (max 10) + Class 12 (max 15) + 4 for female/transgender.
  iim_calcutta(inp) {
    const s = overallScaled(inp);
    const cat = (56 * s.value) / MAX_POSSIBLE;
    const p10 = slab(+inp.p10, [[80, 10], [75, 8], [70, 6], [65, 4], [60, 2]]);
    const p12 = slab(+inp.p12, [[80, 15], [75, 12], [70, 9], [65, 6], [60, 3]]);
    const gd = nonMale(inp) ? 4 : 0;
    return { max: 85, parts: [["CAT (56)", cat], ["Class 10 (10)", p10], ["Class 12 (15)", p12], ["Gender diversity (4)", gd]],
             notes: [s.estimated && "CAT scaled score estimated from your percentile", "B = 204, the maximum possible CAT score"].filter(Boolean) };
  },
  // IIT Delhi DMS, 2026-28 criteria: 65 x CAT/max + degree (5) + 12th (5) + 10th (5) + work-ex (7) + gender (8) + MoE/IoE/INI (5).
  iit_delhi_dms(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const acad = [[90, 5], [85, 3], [80, 2], [75, 1]];
    const parts = [["CAT (65)", (65 * s.value) / MAX_POSSIBLE],
      ["Degree (5)", slab(gradPct(inp), [[90, 5], [85, 4], [80, 3], [75, 2], [70, 1]])],
      ["Class 12 (5)", slab(+inp.p12, acad)], ["Class 10 (5)", slab(+inp.p10, acad)],
      ["Work experience (7)", m < 6 ? 0 : m <= 11 ? 1 : m <= 18 ? 4 : m <= 36 ? 7 : m <= 48 ? 4 : 1],
      ["Gender diversity (8)", inp.gender === "female" ? 8 : 0],
      ["MoE-funded / IoE / INI graduate (5)", inp.ini ? 5 : 0]];
    return { max: 100, parts, notes: [s.estimated && "CAT scaled score estimated from your percentile",
      "Maximum CAT score taken as 204", "Gender points go to the 'deficit gender'; we assume that is female", "Work experience counted as on 31 July 2026"].filter(Boolean) };
  },
  // IIT Madras DoMS, Admission Report 2026-28: 75 x scaled/total + XII (4) + degree (6) + work-ex (10) + female (3) + non-engineer (2).
  iit_madras_doms(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const parts = [["CAT (75)", (75 * s.value) / MAX_POSSIBLE],
      ["Class 12 (4)", slab(+inp.p12, [[95, 4], [90, 3], [85, 2], [80, 1]])],
      ["Degree (6)", slab(gradPct(inp), [[90, 6], [85, 5], [80, 4], [75, 3], [70, 2], [65, 1]])],
      ["Work experience (10)", m < 12 ? 0 : m <= 23 ? 8 : m <= 36 ? 10 : m <= 48 ? 6 : 2],
      ["Gender diversity (3)", inp.gender === "female" ? 3 : 0], ["Academic diversity (2)", isEngineer(inp) ? 0 : 2]];
    return { max: 100, parts, notes: [s.estimated && "CAT scaled score estimated from your percentile", "Total CAT score taken as 204", "Work experience counted as on 31 July 2026"].filter(Boolean) };
  },
};

// What each college weighs, for colleges where we can't compute a comparable score (shown as context).
export const FORMULA_NOTES = {
  iim_ahmedabad: "65% CAT percentile + 35% profile (Class 10, 12, degree, work experience, 3 points for non-male), then normalised within your degree discipline against the top 1% of applicants. IIMA changed its formula this year, so past cut-offs aren't on the same scale.",
  iim_bangalore: "CAT 55 (VARC 19, DILR 21, QA 15) + Class 10, 12 and degree 10 each + work experience 10 + gender 5, each standardised against all applicants.",
  iim_lucknow: "CAT 60 (vs the topper) + Class 12 percentile within your board 10 + degree within your discipline 10 + work experience 10 + 5 non-engineers + 5 women.",
  iim_kozhikode: "CAT 50 + Class 10 15 + Class 12 20 (each vs your board's highest) + 10 women and transgender, or 5 non-engineers + work experience 5.",
  iim_indore: "VARC 16 + DILR 16 + QA 23 (each vs the topper) + Class 10 10 + Class 12 25 (normalised) + diversity 7 + work experience 0-3.",
  iim_mumbai: "Interview calls go on CAT score once the minimum cut-offs are met.",
  iim_shillong: "65% CAT percentile + 35% profile rating (Class 10, 12, degree, work experience), with calls split by discipline, category and gender.",
  iim_amritsar: "CAT 50 + Class 10 10 + Class 12 10 + degree 5 + gender diversity 10 + work experience 15.",
  iim_visakhapatnam: "CAT 50 (VARC 18, DILR 14, QA 18) + Class 10, 12, degree 10 each + gender 10 + work experience 10, standardised.",
  iim_sambalpur: "CAT 40 (from your percentiles) + Class 10 3 + Class 12 3 + degree 4 + work experience 20 + gender 5, out of 75.",
  iim_guwahati: "65% CAT + 35% profile rating (Class 10, 12, degree, work experience).",
  iim_udaipur: "CAT plus profile; the weights aren't published.",
  iim_nagpur: "CAT plus profile; the shortlisting weights aren't published.",
  iim_rohtak: "Shortlisting formula not published.",
  jap_2027: "Calls are on CAT percentile alone, merged across the four IIMs.",
  cap_2027: "Calls are on CAT percentile; lower minimums for female and transgender candidates.",
  fms_delhi: "40% VARC + 30% DILR + 30% QA scores, +5 for women. No academics or work experience. The bulletin doesn't say how section scores are scaled, so we don't compute it.",
  iit_kharagpur_vgsom: "CAT out of 20 + Class 10, 12, degree ratings + PG/professional + work experience (by days) + 4 for women.",
  iit_bombay_sjmsom: "CAT 75% + academic profile 20% + work experience 5%; the academic breakdown isn't published.",
  iit_kanpur: "CAT percentile cut-off; maths needed in your degree.",
  iit_roorkee: "No percentile minimums published.",
  iisc_mgmt: "CAT percentile cut-off; BE/BTech with first class only.",
  iift: "90 CAT + 5 work experience + 5 gender (as reported for 2026-28).",
  mdi_gurgaon: "CAT 70 + Class 10, 12, degree 5 each + academic and gender diversity 2.5 each + work experience 10.",
  spjimr: "Profile-based shortlist once the CAT minimum is met; work experience under 5 years.",
  tiss: "CAT 95-97% + gender or academic diversity points, depending on the programme.",
};

const MARGIN = 3; // composite points either side of last year's cut-off treated as borderline (year-to-year swing)
const MARGIN_PCT = 1; // percentile points, for percentile cut-offs
// Colleges whose calls go on CAT percentile alone, so last year's percentile cut-off is a fair comparison.
const PERCENTILE_ONLY = new Set(["jap_2027", "iisc_mgmt"]);

function latestActual(c, inp, percentileOnly = false) {
  const want = inp.pwd ? ["pwd", inp.category] : [inp.category];
  const rows = (c.actual || []).filter((a) => typeof a.value === "number" && (!percentileOnly || /percentile/i.test(a.scale || "")));
  for (const k of want) {
    const hit = rows.filter((a) => a.category === k).sort((a, b) => String(b.cycle).localeCompare(String(a.cycle)))[0];
    if (hit) return hit;
  }
  return null;
}

export const BANDS = {
  strong: { label: "Strong chance", tone: "good", rank: 0 },
  likely: { label: "Good chance", tone: "good", rank: 1 },
  borderline: { label: "Borderline", tone: "warn", rank: 2 },
  low: { label: "Low chance", tone: "warn", rank: 3 },
  meets: { label: "Meets the minimum", tone: "plain", rank: 4 },
  ineligible: { label: "Not eligible", tone: "warn", rank: 5 },
};

function band(diff, margin) {
  if (diff >= margin) return "strong";
  if (diff >= 0) return "likely";
  if (diff >= -margin) return "borderline";
  return "low";
}

export function predict(c, inp) {
  const elig = eligibility(c, inp);
  const g = checkGate(c, inp);
  const res = { college: c, gate: g.gate, gateFails: g.fails, elig, composite: null, compare: null, band: "meets" };
  if (elig.length || !g.pass) { res.band = "ineligible"; return res; }
  const actual = latestActual(c, inp);
  const fn = COMPOSITES[c.slug];
  if (fn) {
    const r = fn(inp);
    r.total = r.parts.reduce((t, [, v]) => t + v, 0);
    res.composite = r;
    if (actual && !r.noCompare && !/percentile/i.test(actual.scale || "")) { // past cut-offs on an old scale are not compared
      res.compare = { kind: "score", cutoff: actual.value, cycle: actual.cycle, source: actual.source_type, diff: r.total - actual.value };
      res.band = band(res.compare.diff, MARGIN);
    }
    return res;
  }
  const pct = latestActual(c, inp, true);
  if (pct && !PERCENTILE_ONLY.has(c.slug)) res.context = pct; // e.g. IIM Bangalore's lowest percentile called: shown, not banded
  if (pct && PERCENTILE_ONLY.has(c.slug)) {
    res.compare = { kind: "percentile", cutoff: pct.value, cycle: pct.cycle, source: pct.source_type, diff: +inp.pOverall - pct.value };
    res.band = band(res.compare.diff, MARGIN_PCT);
  }
  return res;
}

// ---- "What percentile would I need?" ---------------------------------------------------------------------------
// Worked back only where it can be: the college publishes its whole formula AND last year's cut-off on that scale
// (IIM Calcutta, IIT Delhi DMS, IIT Madras DoMS), or calls go on percentile alone (JAP, IISc). Your profile points
// are taken off last year's cut-off; the CAT points left are turned into a scaled score and then a percentile using
// CAT 2025's reported score table. Everywhere else we show only the published minimum percentiles.
const CAT_WEIGHT = { iim_calcutta: 56, iit_delhi_dms: 65, iit_madras_doms: 75, iift: 90, iit_kharagpur_vgsom: 20, iit_bombay_sjmsom: 75 };

// Figures from a third-party compilation the site owner supplied ("B-School Composite Score RTI Cutoffs &
// Shortlisting Criteria"), NOT verified against institute documents. Used only to fill gaps where we have no official
// or RTI figure; where an official figure exists it always wins. No PwD figures are given, so PwD uses the category's.
const THIRD_PARTY = {
  percentile: {
    iim_mumbai: { general: 94, ews: 88, nc_obc: 88, sc: 78, st: 68 },
    cap_2027: { general: 81, ews: 70, nc_obc: 70, sc: 55, st: 40 },
    iim_rohtak: { general: 83, ews: 75, nc_obc: 75, sc: 60, st: 50 },
    iit_kanpur: { general: 90, ews: 85, nc_obc: 82, sc: 70, st: 60 },
    // Last year's (CAT 2025) General cut-off as reported by aggregator sites (Careers360, CollegeDekho); not official.
    mdi_gurgaon: { general: 95 },
    iit_roorkee: { general: 96 },
  },
  score: {
    iift: { general: 25, ews: 19.5, nc_obc: 18.5, sc: 14, st: 10.5 },
    iit_kharagpur_vgsom: { general: 20.8, ews: 16.5, nc_obc: 15.5, sc: 11.5, st: 8.5 },
  },
};
const thirdParty = (kind, c, inp) => {
  const t = THIRD_PARTY[kind][c.slug];
  const v = t?.[inp.category] ?? t?.general; // only the General figure is known: an upper bound for other categories
  return v == null ? null : { value: v, cycle: "last year", source_type: "third-party", category: t[inp.category] != null ? inp.category : "general", scale: kind };
};

function percentileForScaled(score) {
  const c = CURVE_2025.o;
  if (score <= 0) return 0;
  if (score > c[c.length - 1][1]) return null; // beyond the top of the reported table (99.9)
  for (let i = 1; i < c.length; i++) {
    const [p1, s1] = c[i - 1], [p2, s2] = c[i];
    if (score <= s2) return p1 + ((score - s1) * (p2 - p1)) / (s2 - s1);
  }
  return null;
}

export function neededPercentile(c, inp) {
  const elig = eligibility(c, inp);
  const gate = gateFor(c, inp);
  if (elig.length) return { kind: "ineligible", reasons: elig, gate };
  const minO = gate?.o ?? null;
  const W = CAT_WEIGHT[c.slug];
  if (W) {
    const actual = latestActual(c, inp) || thirdParty("score", c, inp);
    if (actual && !/percentile/i.test(actual.scale || "")) {
      const r = COMPOSITES[c.slug]({ ...inp, pOverall: "0", scaled: "" }); // CAT part is the first entry; with no CAT it is 0
      const profile = r.parts.slice(1).reduce((t, [, v]) => t + v, 0);
      const catPoints = Math.max(0, actual.value - profile);
      const scaled = (catPoints * MAX_POSSIBLE) / W;
      const pct = percentileForScaled(scaled);
      const low = pct != null && pct < 70 && (minO || 0) < 70; // the reported table has no points below 70
      return { kind: "score", cutoff: actual.value, cycle: actual.cycle, source: actual.source_type, category: actual.category, profile, catPoints, weight: W, scaled,
               pct: pct == null ? null : Math.max(pct, minO || 0), beyond: pct == null, low, minO, gate };
    }
  }
  if (PERCENTILE_ONLY.has(c.slug)) {
    const pct = latestActual(c, inp, true);
    if (pct) return { kind: "percentile", pct: Math.max(pct.value, minO || 0), cutoff: pct.value, cycle: pct.cycle, source: pct.source_type, category: pct.category, minO, gate };
  }
  const tp = thirdParty("percentile", c, inp);
  if (tp) return { kind: "percentile", pct: Math.max(tp.value, minO || 0), cutoff: tp.value, cycle: tp.cycle, source: tp.source_type, category: tp.category, minO, gate };
  // Nothing to work back from: the official minimum overall percentile is still a real floor.
  const last = latestActual(c, inp); // shown for reference only; on the college's own scale
  return gate ? { kind: "minimum", gate, last } : { kind: "none", last };
}
