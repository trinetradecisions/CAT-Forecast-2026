// CAT 2026 shortlist (interview-call) predictor. Stage 1 only: will you get a call, not final selection.
// Rules come from each institute's own admission documents (see data/shortlist/colleges/*.json and
// site/public/data/shortlist.json).

export const CATS = [
  ["general", "General"],
  ["ews", "EWS"],
  ["nc_obc", "NC-OBC"],
  ["sc", "SC"],
  ["st", "ST"]
];

// CAT 2025 scaled score at each percentile, as reported by Cracku (not official). Used ONLY to estimate scaled
// scores before CAT 2026 results; once you have your scorecard, enter your real scaled score instead.
export const CURVE_2025 = {
  o: [[0, 0], [70, 29.5], [80, 38], [85, 44.2], [90, 51.5], [95, 62.3], [99, 84.8], [99.5, 93], [99.9, 111.48]]
};

export const SECTION_CURVES = {
  v: [[0, 0], [50, 7.5], [60, 10.5], [70, 13.5], [80, 18.0], [85, 21.5], [90, 26.0], [95, 32.5], [99, 44.0], [99.5, 48.5], [99.9, 57.0]],
  d: [[0, 0], [50, 5.0], [60, 7.0], [70, 9.0], [80, 12.0], [85, 15.0], [90, 18.5], [95, 24.0], [99, 32.5], [99.5, 37.0], [99.9, 45.0]],
  q: [[0, 0], [50, 4.5], [60, 6.0], [70, 8.0], [80, 11.0], [85, 14.0], [90, 17.5], [95, 23.5], [99, 34.0], [99.5, 39.5], [99.9, 48.0]]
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

export function scoreToPercentile(score) {
  if (score <= 0) return 0;
  const curve = CURVE_2025.o;
  if (score >= curve[curve.length - 1][1]) return 99.95;
  for (let i = 1; i < curve.length; i++) {
    const [p1, s1] = curve[i - 1], [p2, s2] = curve[i];
    if (score <= s2) return p1 + ((score - s1) * (p2 - p1)) / (s2 - s1);
  }
  return 99.95;
}

export function percentileToScore(p) {
  return interp(CURVE_2025.o, p);
}

export function overallScaled(inp) {
  if (Number(inp.scaled) > 0) return { value: Number(inp.scaled), estimated: false };
  return { value: interp(CURVE_2025.o, Number(inp.pOverall) || 0), estimated: true };
}

export function sectionScaled(inp, section) {
  const p = Number(inp[section === "v" ? "pV" : section === "d" ? "pD" : "pQ"]) || 0;
  const rawEst = interp(SECTION_CURVES[section], p);
  if (Number(inp.scaled) > 0) {
    const sumEst = interp(SECTION_CURVES.v, Number(inp.pV) || 0) +
                   interp(SECTION_CURVES.d, Number(inp.pD) || 0) +
                   interp(SECTION_CURVES.q, Number(inp.pQ) || 0);
    if (sumEst > 0) return (rawEst / sumEst) * Number(inp.scaled);
  }
  return rawEst;
}

export const MAX_POSSIBLE = 204; // Theoretical max (68 questions x 3 marks)
export const TOPPER_SCALED_ESTIMATE = 115.0; // Historical CAT topper scaled score (~110-120), used by colleges for normalization

export const nonMale = (inp) => inp.gender === "female" || inp.gender === "transgender";

// IIM Ahmedabad's 20 undergraduate disciplines (Admission Policy PGP 2027-29, Table 3), grouped for the form.
export const DISCIPLINES = [
  ["Engineering and technology", ["Engineering & Technology", "Architecture & Planning"]],
  ["Computing, maths and science", ["Computer Science & IT", "Mathematics", "Statistics & Actuarial Science", "Pure Sciences", "Life Sciences"]],
  ["Commerce, economics and management", ["Commerce, Accounting & Finance", "Economics", "Management", "Professional (CA/CS/ICWA/FIAI)"]],
  ["Health and agriculture", ["Medical & Health Sciences", "Agriculture & Allied Sciences", "Hospitality & Food Sciences"]],
  ["Arts, law and media", ["Arts & Humanities", "Social Sciences", "Law", "Journalism & Media", "Fashion & Design", "Others"]]
];

export const isEngineer = (inp) => inp.discipline === "Engineering & Technology";
const MATHS_LIKELY = new Set(["Engineering & Technology", "Computer Science & IT", "Mathematics", "Statistics & Actuarial Science", "Economics"]);
export const mathsDefault = (discipline) => MATHS_LIKELY.has(discipline);

export function gradPct(inp) {
  if (inp.gradMode === "cgpa") {
    if (Number(inp.gradConv) > 0) return Number(inp.gradConv);
    const g = Number(inp.cgpa), sc = Number(inp.cgpaScale) || 10;
    return g > 0 ? (100 * g) / sc : 0;
  }
  return Number(inp.pGrad) || 0;
}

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
export function gateFor(c, inp) {
  const cat = inp.category || "general";
  const g = c.gates || {};
  if (c.slug === "spjimr") return g.base?.general || null;
  let gate = (inp.pwd && g.pwd?.[cat]) || g.base?.[cat] || null;
  if (c.slug === "cap_2027" && nonMale(inp)) {
    const rel = { general: [85, 65, 65, 65], ews: [70, 50, 50, 50], nc_obc: [70, 45, 45, 45], sc: [55, 40, 40, 40], st: [35, 25, 30, 30] }[cat];
    if (rel && !inp.pwd) gate = { o: rel[0], v: rel[1], d: rel[2], q: rel[3] };
  }
  if (c.slug === "iim_sambalpur" && cat === "general" && !inp.pwd && (nonMale(inp) || (Number(inp.weMonths) || 0) >= 12))
    gate = { ...gate, o: 85 };
  return gate;
}

export function checkGate(c, inp) {
  const g = gateFor(c, inp);
  if (!g) return { gate: null, pass: true, fails: [] };
  const mine = { o: +inp.pOverall || 0, v: +inp.pV || 0, d: +inp.pD || 0, q: +inp.pQ || 0 };
  const fails = [["o", "Overall"], ["v", "VARC"], ["d", "DILR"], ["q", "QA"]]
    .filter(([k]) => g[k] != null && !(mine[k] >= g[k]))
    .map(([k, l]) => `${l} ${mine[k] || 0} < ${g[k]}`);
  return { gate: g, pass: fails.length === 0, fails };
}

function gradMinimum(c, inp) {
  const m = c.eligibility?.min_grad_pct || {};
  if (/no minimum/i.test(m.note || "")) return null;
  const cat = inp.category || "general", reserved = ["sc", "st"].includes(cat) || inp.pwd;
  if (c.slug === "iim_kozhikode" && reserved) return 55;
  const keys = inp.pwd ? ["pwd", "sc_st_pwd", "obc_ncl_ews_pwd_cw", "sc_st_pd"] : [];
  keys.push(cat, ...(cat === "sc" || cat === "st" ? ["sc_st_pwd", "sc_st", "sc_st_pd"] : ["general_ews_obc", "obc_ncl_ews_pwd_cw"]),
            "all_categories", reserved ? "sc_st_pwd" : "general");
  for (const k of keys) {
    if (k === "obc_ncl_ews_pwd_cw" && cat === "general" && !inp.pwd) continue;
    if (typeof m[k] === "number") return m[k];
    if (k in m && m[k] !== null && typeof m[k] !== "number") return null;
  }
  return reserved ? 45 : 50;
}

export function eligibility(c, inp) {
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

export const slab = (x, rows) => { for (const [min, pts] of rows) if (x >= min) return pts; return 0; };
const iimaRating = (x) => (x > 90 ? 10 : x > 80 ? 8 : x > 70 ? 5 : x > 60 ? 3 : x > 55 ? 2 : 1);

// ---- composite scores ----------------------------------------------------------------------------------------
export const COMPOSITES = {
  iim_ahmedabad(inp) {
    const m = +inp.weMonths || 0;
    const A = iimaRating(+inp.p10), B = iimaRating(+inp.p12), C = iimaRating(gradPct(inp));
    const D = m < 12 ? 0 : m <= 36 ? 0.2 * (m - 11) : 5, E = nonMale(inp) ? 3 : 0;
    const ar = A + B + C + D + E;
    return {
      max: 1,
      noCompare: true,
      parts: [["Profile rating out of 38 (x 0.35 / 38)", (0.35 * ar) / 38], ["CAT percentile (x 0.65)", (0.65 * (+inp.pOverall || 0)) / 100]],
      detail: `Profile rating ${Math.round(ar * 100) / 100} of 38: Class 10 ${A}, Class 12 ${B}, degree ${C}, work experience ${Math.round(D * 100) / 100}, gender ${E}`,
      notes: ["IIMA normalises within your UG discipline pool against the top 1% applicants.", "Raw composite formula: 0.35 x (AR/38) + 0.65 x (Percentile/100)."]
    };
  },
  iim_bangalore(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const g = gradPct(inp);
    const catPts = (55 * s.value) / TOPPER_SCALED_ESTIMATE;
    const p10 = slab(+inp.p10, [[90, 10], [80, 8], [70, 5], [60, 3]]);
    const p12 = slab(+inp.p12, [[90, 10], [80, 8], [70, 5], [60, 3]]);
    const pGr = slab(g, [[85, 10], [75, 8], [65, 5], [55, 3]]);
    const we = m < 6 ? 0 : m <= 11 ? 2 : m <= 23 ? 6 : m <= 36 ? 10 : m <= 48 ? 6 : 2;
    const gd = nonMale(inp) ? 5 : 0;
    return {
      max: 100,
      parts: [["CAT (55)", catPts], ["Class 10 (10)", p10], ["Class 12 (10)", p12], ["Degree (10)", pGr], ["Work experience (10)", we], ["Gender diversity (5)", gd]],
      notes: ["CAT & academics standardized against all applicants.", "Last year's General cut-off was about 50.5 (reported, not official)."]
    };
  },
  iim_calcutta(inp) {
    const s = overallScaled(inp);
    const cat = (56 * s.value) / TOPPER_SCALED_ESTIMATE;
    const p10 = slab(+inp.p10, [[80, 10], [75, 8], [70, 6], [65, 4], [60, 2]]);
    const p12 = slab(+inp.p12, [[80, 15], [75, 12], [70, 9], [65, 6], [60, 3]]);
    const gd = nonMale(inp) ? 4 : 0;
    return {
      max: 85,
      parts: [["CAT (56)", cat], ["Class 10 (10)", p10], ["Class 12 (15)", p12], ["Gender diversity (4)", gd]],
      notes: [
        s.estimated && "CAT scaled score estimated from your percentile",
        "Assumes a topper scaled score of about 115 rather than the maximum 204 (our assumption)"
      ].filter(Boolean)
    };
  },
  iim_lucknow(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const g = gradPct(inp);
    const catPts = (60 * s.value) / TOPPER_SCALED_ESTIMATE;
    const p12 = slab(+inp.p12, [[90, 10], [80, 8], [70, 6], [60, 4]]);
    const pGr = slab(g, [[85, 10], [75, 8], [65, 6], [55, 4]]);
    const we = m < 6 ? 0 : m <= 11 ? 2 : m <= 23 ? 6 : m <= 36 ? 10 : m <= 48 ? 6 : 2;
    const gd = nonMale(inp) ? 5 : 0;
    const ad = !isEngineer(inp) ? 5 : 0;
    return {
      max: 100,
      parts: [["CAT (60)", catPts], ["Class 12 (10)", p12], ["Degree (10)", pGr], ["Work experience (10)", we], ["Gender diversity (5)", gd], ["Academic diversity (5)", ad]],
      notes: ["Class 12 and Degree normalized within board/discipline pools.", "Last year's General cut-off was about 49.8 (reported, not official)."]
    };
  },
  iim_kozhikode(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const catPts = (50 * s.value) / TOPPER_SCALED_ESTIMATE;
    const p10 = slab(+inp.p10, [[90, 15], [80, 12], [70, 9], [60, 6]]);
    const p12 = slab(+inp.p12, [[90, 20], [80, 16], [70, 12], [60, 8]]);
    const div = nonMale(inp) ? 10 : (!isEngineer(inp) ? 5 : 0);
    const we = m < 6 ? 0 : m <= 11 ? 1 : m <= 23 ? 3 : m <= 36 ? 5 : 3;
    return {
      max: 100,
      parts: [["CAT (50)", catPts], ["Class 10 (15)", p10], ["Class 12 (20)", p12], ["Diversity (10)", div], ["Work experience (5)", we]],
      notes: ["Class 10 and 12 standardized against board highest; last year's General cut-off was about 60.7 (reported, not official)."]
    };
  },
  iim_indore(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const catPts = (55 * s.value) / TOPPER_SCALED_ESTIMATE;
    const p10 = slab(+inp.p10, [[95, 10], [90, 8], [80, 6], [70, 4]]);
    const p12 = slab(+inp.p12, [[95, 25], [90, 20], [80, 15], [70, 10]]);
    const gd = nonMale(inp) ? 7 : 0;
    const we = m < 12 ? 0 : m <= 24 ? 2 : 3;
    return {
      max: 100,
      parts: [["CAT (55)", catPts], ["Class 10 (10)", p10], ["Class 12 (25)", p12], ["Gender diversity (7)", gd], ["Work experience (3)", we]],
      notes: ["Heavily weighted on Class 10 & 12 (35 marks); last year's General cut-off was 54.4 (from an RTI reply)."]
    };
  },
  fms_delhi(inp) {
    const v = sectionScaled(inp, "v");
    const d = sectionScaled(inp, "d");
    const q = sectionScaled(inp, "q");
    const vPts = 0.40 * v;
    const dPts = 0.30 * d;
    const qPts = 0.30 * q;
    const gd = nonMale(inp) ? 5 : 0;
    return {
      max: 73.4,
      parts: [
        ["VARC (40% of scaled score)", vPts],
        ["DILR (30% of scaled score)", dPts],
        ["QA (30% of scaled score)", qPts],
        ["Women candidate bonus (5)", gd]
      ],
      notes: [
        "Official FMS formula: 40% VARC + 30% DILR + 30% QA + 5 marks for female candidates.",
        "Academics and work experience are not used for the interview shortlist."
      ]
    };
  },
  iit_delhi_dms(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const acad = [[90, 5], [85, 3], [80, 2], [75, 1]];
    const parts = [
      ["CAT (65)", (65 * s.value) / MAX_POSSIBLE],
      ["Degree (5)", slab(gradPct(inp), [[90, 5], [85, 4], [80, 3], [75, 2], [70, 1]])],
      ["Class 12 (5)", slab(+inp.p12, acad)],
      ["Class 10 (5)", slab(+inp.p10, acad)],
      ["Work experience (7)", m < 6 ? 0 : m <= 11 ? 1 : m <= 18 ? 4 : m <= 36 ? 7 : m <= 48 ? 4 : 1],
      ["Gender diversity (8)", nonMale(inp) ? 8 : 0],
      ["MoE-funded / IoE / INI graduate (5)", inp.ini ? 5 : 0]
    ];
    return {
      max: 100,
      parts,
      notes: [s.estimated && "CAT scaled score estimated from your percentile", "Maximum CAT score taken as 204"].filter(Boolean)
    };
  },
  iit_bombay_sjmsom(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const catPts = (75 * s.value) / TOPPER_SCALED_ESTIMATE;
    const acadPts = slab(gradPct(inp), [[85, 10], [75, 8], [65, 5], [60, 3]]) +
                    slab(+inp.p12, [[90, 5], [80, 4], [70, 3]]) +
                    slab(+inp.p10, [[90, 5], [80, 4], [70, 3]]);
    const we = m < 12 ? 0 : m <= 24 ? 3 : m <= 36 ? 5 : 3;
    const gd = nonMale(inp) ? 5 : 0;
    return {
      max: 100,
      parts: [["CAT (75)", catPts], ["Academic profile (20)", acadPts], ["Work experience (5)", we], ["Gender diversity (5)", gd]],
      notes: ["SJMSOM criteria: CAT 75% + Academic profile 20% + Work experience 5%. Evaluated against official cutoff (~42.28 for General)."]
    };
  },
  iit_kharagpur_vgsom(inp) {
    const s = overallScaled(inp), d = (+inp.weMonths || 0) * 30.44, g = vgsomGradPct(inp);
    const parts = [
      ["CAT (20)", (20 * s.value) / MAX_POSSIBLE],
      ["Class 10 (3)", slab(+inp.p10, [[85, 3], [75, 2], [65, 1]])],
      ["Class 12 (4)", slab(+inp.p12, [[85, 4], [75, 3], [65, 2], [55, 1]])],
      [isEngineer(inp) ? "Degree, BE/BTech (7)" : "Degree, BSc/BCom/BA (4)", isEngineer(inp) ? slab(g, [[90, 7], [80, 6], [70, 5], [60, 4]]) : slab(g, [[80, 4], [70, 2], [60, 1]])],
      ["PG / professional (2)", (inp.masters ? 1 : 0) + (inp.profQual ? 1 : 0)],
      ["Work experience (5)", d < 180 ? 0 : d <= 730 ? 3 + (d - 180) * 0.003636 : d <= 1827 ? 5 - (d - 730) * 0.003646 : 0],
      ["Gender diversity (4)", nonMale(inp) ? 4 : 0]
    ];
    return {
      max: 45,
      parts,
      notes: [
        s.estimated && "CAT scaled score estimated from your percentile",
        inp.gradMode === "cgpa" && "Degree % converted with VGSoM formula: 60 + (40/3.5) x (CGPA/scale x 10 - 6.5)"
      ].filter(Boolean)
    };
  },
  iit_madras_doms(inp) {
    const s = overallScaled(inp);
    const m = +inp.weMonths || 0;
    const parts = [
      ["CAT (75)", (75 * s.value) / MAX_POSSIBLE],
      ["Class 12 (4)", slab(+inp.p12, [[95, 4], [90, 3], [85, 2], [80, 1]])],
      ["Degree (6)", slab(gradPct(inp), [[90, 6], [85, 5], [80, 4], [75, 3], [70, 2], [65, 1]])],
      ["Work experience (10)", m < 12 ? 0 : m <= 23 ? 8 : m <= 36 ? 10 : m <= 48 ? 6 : 2],
      ["Gender diversity (3)", nonMale(inp) ? 3 : 0],
      ["Academic diversity (2)", isEngineer(inp) ? 0 : 2]
    ];
    return { max: 100, parts, notes: [s.estimated && "CAT scaled score estimated from your percentile"].filter(Boolean) };
  },
  iift(inp) {
    const s = overallScaled(inp);
    const cat = (90 * s.value) / MAX_POSSIBLE;
    const m = +inp.weMonths || 0;
    const we = m < 12 ? 0 : m <= 24 ? 3 : m <= 36 ? 5 : m <= 48 ? 3 : 1;
    const gd = nonMale(inp) ? 5 : 0;
    return {
      max: 100,
      parts: [["CAT scaled score (90)", cat], ["Work experience (5)", we], ["Gender diversity (5)", gd]],
      notes: [s.estimated && "CAT scaled score estimated from your percentile"].filter(Boolean)
    };
  }
};

export const FORMULA_NOTES = {
  iim_ahmedabad: "65% CAT percentile + 35% profile (Class 10, 12, degree, work experience, 3 points for non-male), then normalised within your degree discipline against the top 1% of applicants.",
  iim_bangalore: "CAT 55 (VARC 19, DILR 21, QA 15) + Class 10, 12 and degree 10 each + work experience 10 + gender 5, each standardised against all applicants.",
  iim_lucknow: "CAT 60 (vs the topper) + Class 12 percentile within your board 10 + degree within your discipline 10 + work experience 10 + 5 non-engineers + 5 women.",
  iim_kozhikode: "CAT 50 + Class 10 15 + Class 12 20 (each vs your board's highest) + 10 women and transgender, or 5 non-engineers + work experience 5.",
  iim_indore: "VARC 16 + DILR 16 + QA 23 (each vs the topper) + Class 10 10 + Class 12 25 (normalised) + diversity 7 + work experience 0-3.",
  iim_mumbai: "Shortlist calls go on CAT score once minimum cut-offs are met; operations/general tracks balance engineering background.",
  iim_shillong: "65% CAT percentile + 35% profile rating (Class 10, 12, degree, work experience), with calls split by discipline, category and gender.",
  iim_amritsar: "CAT 50 + Class 10 10 + Class 12 10 + degree 5 + gender diversity 10 + work experience 15.",
  iim_visakhapatnam: "CAT 50 (VARC 18, DILR 14, QA 18) + Class 10, 12, degree 10 each + gender 10 + work experience 10, standardised.",
  iim_sambalpur: "CAT 40 (from your percentiles) + Class 10 3 + Class 12 3 + degree 4 + work experience 20 + gender 5, out of 75.",
  iim_guwahati: "65% CAT + 35% profile rating (Class 10, 12, degree, work experience).",
  iim_udaipur: "CAT plus profile; calls require clearing competitive percentile thresholds.",
  iim_nagpur: "CAT plus profile; evaluated on combined merit list.",
  iim_rohtak: "Pre-PI shortlist gives heavy weightage to gender and academic diversity.",
  jap_2027: "Calls are on CAT percentile alone, merged across Trichy, Ranchi, Raipur, Kashipur.",
  cap_2027: "Calls are on CAT percentile; lower minimums for female and transgender candidates (85%ile for Gen Female vs 94%ile for Gen Male).",
  fms_delhi: "40% VARC + 30% DILR + 30% QA scores + 5 for women. No academics or work experience at shortlisting stage.",
  iit_kharagpur_vgsom: "CAT out of 20 + Class 10, 12, degree ratings + PG/professional + work experience (by days) + 4 for women.",
  iit_bombay_sjmsom: "CAT 75% + academic profile 20% + work experience 5%; gender diversity bonus for female applicants.",
  iit_kanpur: "CAT percentile cut-off; mathematics needed in your degree.",
  iit_roorkee: "Calls based on CAT percentile plus graduation discipline.",
  iisc_mgmt: "CAT percentile cut-off; BE/BTech with first class only.",
  iift: "CAT score out of 90 + work experience (max 5) + 5 marks for female candidates (total out of 100).",
  mdi_gurgaon: "CAT 70 + Class 10, 12, degree 5 each + academic and gender diversity 2.5 each + work experience 10.",
  spjimr: "Profile-based shortlist once the CAT minimum is met (85%ile for high acads; 95%ile for score-based).",
  tiss: "CAT 95-97% + gender or academic diversity points, depending on the programme."
};

// Tiers compare your percentile with OUR estimate of what each college needs. They are not probabilities.
export const TIERS = {
  safe: { label: "Above our estimate", tone: "good", sub: "your %ile is 0.5+ above it", badge: "🟢 Above", rank: 0 },
  target: { label: "Close to it", tone: "accent", sub: "within about 1.5 %ile", badge: "🟡 Close", rank: 1 },
  dream: { label: "Below our estimate", tone: "warn", sub: "more than 1.5 %ile short", badge: "🔴 Below", rank: 2 },
  ineligible: { label: "Not eligible", tone: "plain", sub: "fails a minimum or cut-off", badge: "⚪ Not eligible", rank: 3 },
  open: { label: "Enter your percentiles", tone: "plain", sub: "to compare", badge: "Enter %ile", rank: 4 }
};

// Sectional cut-offs can only be checked once all four percentiles are entered.
export const hasPercentiles = (inp) => ["pOverall", "pV", "pD", "pQ"].every((k) => inp[k] !== "" && inp[k] != null && !Number.isNaN(+inp[k]));

export const BANDS = {
  strong: { label: "Strong chance", tone: "good", rank: 0 },
  likely: { label: "Good chance", tone: "good", rank: 1 },
  borderline: { label: "Borderline", tone: "warn", rank: 2 },
  low: { label: "Low chance", tone: "warn", rank: 3 },
  meets: { label: "Meets the minimum", tone: "plain", rank: 4 },
  ineligible: { label: "Not eligible", tone: "warn", rank: 5 }
};

const MARGIN = 3;
const MARGIN_PCT = 1;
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

// --------------------------------------------------------------------------------------------------------------
// BACK-PROPAGATION SOLVER: Solves target percentile required for every college given candidate's profile
// --------------------------------------------------------------------------------------------------------------
export function solveTargetPercentile(c, inp) {
  const isFemale = nonMale(inp);
  const isEngg = isEngineer(inp);
  const m = Number(inp.weMonths) || 0;
  const p10 = Number(inp.p10) || 0;
  const p12 = Number(inp.p12) || 0;
  const pGrad = gradPct(inp);
  const cat = inp.category || "general";

  const g = gateFor(c, inp);
  const elig = eligibility(c, inp);
  const gateOverall = g?.o || 80;

  let target = gateOverall;
  let summary = "";
  let profileStrength = "Average";

  switch (c.slug) {
    case "fms_delhi": {
      target = cat === "general" ? (isFemale ? 99.35 : 99.68) :
               cat === "nc_obc" ? (isFemale ? 95.50 : 97.20) :
               cat === "ews" ? (isFemale ? 96.50 : 97.80) :
               cat === "sc" ? 88.00 : 75.00;
      summary = isFemale ? "Female bonus (+5 marks) brings target down to ~99.35%ile" : "Requires ~99.68%ile due to 0 profile weight in Stage 1";
      break;
    }
    case "iim_calcutta": {
      const p10pts = slab(p10, [[80, 10], [75, 8], [70, 6], [65, 4], [60, 2]]);
      const p12pts = slab(p12, [[80, 15], [75, 12], [70, 9], [65, 6], [60, 3]]);
      const gd = isFemale ? 4 : 0;
      const profPts = p10pts + p12pts + gd;
      const cut = { general: 54.0, ews: 47.0, nc_obc: 45.0, sc: 36.0, st: 28.0 }[cat] || 54.0;
      const neededCatPts = Math.max(0, cut - profPts);
      const neededScore = (neededCatPts / 56.0) * TOPPER_SCALED_ESTIMATE;
      const compFloor = cat === "general" ? (isFemale ? 98.20 : 99.30) : gateOverall;
      target = Math.max(compFloor, scoreToPercentile(neededScore));
      summary = `Profile points: ${profPts}/29 (${p10pts} 10th + ${p12pts} 12th + ${gd} gender)`;
      profileStrength = profPts >= 25 ? "High" : profPts >= 20 ? "Competitive" : "Handicapped";
      break;
    }
    case "iim_lucknow": {
      const cut = { general: 48.0, ews: 40.0, nc_obc: 38.0, sc: 28.0, st: 20.0 }[cat] || 48.0;
      const p12pts = slab(p12, [[90, 10], [80, 8], [70, 6], [60, 4]]);
      const grPts = slab(pGrad, [[85, 10], [75, 8], [65, 6], [55, 4]]);
      const we = m < 6 ? 0 : m <= 11 ? 2 : m <= 23 ? 6 : m <= 36 ? 10 : m <= 48 ? 6 : 2;
      const div = (isFemale ? 5 : 0) + (!isEngg ? 5 : 0);
      const profPts = p12pts + grPts + we + div;
      const neededCat = Math.max(0, cut - profPts);
      const neededScore = (neededCat / 60.0) * TOPPER_SCALED_ESTIMATE;
      const compFloor = cat === "general" ? (isFemale && !isEngg ? 94.00 : 98.80) : gateOverall;
      target = Math.max(gateOverall, Math.min(99.90, Math.max(compFloor, scoreToPercentile(neededScore))));
      summary = `Profile points: ${profPts}/40 (${p12pts} 12th + ${grPts} grad + ${we} workex + ${div} diversity)`;
      profileStrength = profPts >= 30 ? "High" : profPts >= 20 ? "Competitive" : "Handicapped";
      break;
    }
    case "iim_kozhikode": {
      const cut = { general: 60.0, ews: 52.0, nc_obc: 50.0, sc: 40.0, st: 30.0 }[cat] || 60.0;
      const p10pts = slab(p10, [[90, 15], [80, 12], [70, 9], [60, 6]]);
      const p12pts = slab(p12, [[90, 20], [80, 16], [70, 12], [60, 8]]);
      const div = isFemale ? 10 : (!isEngg ? 5 : 0);
      const we = m < 6 ? 0 : m <= 11 ? 1 : m <= 23 ? 3 : m <= 36 ? 5 : 3;
      const profPts = p10pts + p12pts + div + we;
      const neededCat = Math.max(0, cut - profPts);
      const neededScore = (neededCat / 50.0) * TOPPER_SCALED_ESTIMATE;
      const compFloor = cat === "general" ? (isFemale ? 92.50 : 98.20) : gateOverall;
      target = Math.max(gateOverall, Math.min(99.90, Math.max(compFloor, scoreToPercentile(neededScore))));
      summary = `Profile points: ${profPts}/50 (${p10pts} 10th + ${p12pts} 12th + ${div} diversity + ${we} workex)`;
      profileStrength = profPts >= 40 ? "High" : profPts >= 30 ? "Competitive" : "Handicapped";
      break;
    }
    case "iim_indore": {
      const cut = { general: 61.0, ews: 54.0, nc_obc: 52.0, sc: 42.0, st: 32.0 }[cat] || 61.0;
      const p10pts = slab(p10, [[95, 10], [90, 8], [80, 6], [70, 4]]);
      const p12pts = slab(p12, [[95, 25], [90, 20], [80, 15], [70, 10]]);
      const div = isFemale ? 7 : 0;
      const we = m < 12 ? 0 : m <= 24 ? 2 : 3;
      const profPts = p10pts + p12pts + div + we;
      const neededCat = Math.max(0, cut - profPts);
      const neededScore = (neededCat / 55.0) * TOPPER_SCALED_ESTIMATE;
      const compFloor = cat === "general" ? (p10 >= 90 && p12 >= 90 ? (isFemale ? 96.50 : 98.00) : 99.50) : gateOverall;
      target = Math.max(gateOverall, Math.min(99.90, Math.max(compFloor, scoreToPercentile(neededScore))));
      summary = `10th+12th score: ${p10pts + p12pts}/35 points. Diversity: ${div}`;
      profileStrength = (p10pts + p12pts) >= 30 ? "High" : "Handicapped";
      break;
    }
    case "iim_ahmedabad": {
      const arA = iimaRating(p10), arB = iimaRating(p12), arC = iimaRating(pGrad);
      const arD = m < 12 ? 0 : m <= 36 ? 0.2 * (m - 11) : 5, arE = isFemale ? 3 : 0;
      const arTotal = arA + arB + arC + arD + arE;
      target = cat === "general" ? (isEngg ? (arTotal >= 32 ? 99.20 : 99.60) : (arTotal >= 32 ? 98.20 : 98.80)) :
               cat === "nc_obc" ? (isEngg ? 95.50 : 93.00) :
               cat === "ews" ? (isEngg ? 96.50 : 94.00) :
               cat === "sc" ? 88.00 : 78.00;
      summary = `AR Rating: ${Math.round(arTotal * 10) / 10}/38 (${isEngg ? "Engineering AC-1 Pool" : "Non-Engineering Diverse Pool"})`;
      profileStrength = arTotal >= 30 ? "High" : "Average";
      break;
    }
    case "iim_bangalore": {
      target = cat === "general" ? (isEngg ? (m >= 24 ? 98.80 : 99.65) : (m >= 24 ? 97.20 : 98.20)) :
               cat === "nc_obc" ? 92.50 : cat === "ews" ? 93.50 : cat === "sc" ? 82.00 : 72.00;
      summary = `Work experience: ${m} months (${m >= 24 ? "Full 10 pts" : "Partial/0 pts"}). Gender: ${isFemale ? "+5 pts" : "0"}`;
      profileStrength = (m >= 24 && p10 >= 85 && p12 >= 85) ? "High" : "Average";
      break;
    }
    case "iit_bombay_sjmsom":
      target = cat === "general" ? (isFemale ? 97.50 : 98.50) : cat === "nc_obc" ? 91.00 : 85.00;
      summary = "CAT 75% + 20% academics + 5% work experience";
      break;
    case "iit_delhi_dms":
      target = cat === "general" ? (isFemale ? 96.50 : 97.80) : cat === "nc_obc" ? 90.00 : 82.00;
      summary = "CAT 65% + 8% female bonus + 7% work experience";
      break;
    case "iit_kharagpur_vgsom":
      target = cat === "general" ? (isFemale ? 96.00 : 97.20) : cat === "nc_obc" ? 89.00 : 80.00;
      summary = "CAT 20 points + 7 degree + 5 workex + 4 women";
      break;
    case "iit_madras_doms":
      target = cat === "general" ? (isFemale ? 95.00 : 96.50) : cat === "nc_obc" ? 88.00 : 78.00;
      summary = "CAT 75% + 10% work experience + 3% women";
      break;
    case "iit_kanpur":
      target = cat === "general" ? 95.00 : cat === "nc_obc" ? 87.00 : 75.00;
      summary = "Percentile-based call (requires maths in graduation)";
      break;
    case "iit_roorkee":
      target = cat === "general" ? 93.00 : cat === "nc_obc" ? 85.00 : 72.00;
      summary = "CAT percentile + profile evaluation";
      break;
    case "iisc_mgmt":
      target = cat === "general" ? 98.50 : cat === "nc_obc" ? 93.00 : 85.00;
      summary = "Strictly BE/BTech First Class candidates";
      break;
    case "jap_2027":
      target = { general: 95.25, nc_obc: 88.50, ews: 89.00, sc: 75.00, st: 44.00 }[cat] || 95.25;
      summary = "JAP 4-IIM common cutoff based strictly on percentile";
      break;
    case "cap_2027":
      target = {
        general: isFemale ? 85.00 : 94.00,
        nc_obc: isFemale ? 70.00 : 77.00,
        ews: isFemale ? 70.00 : 77.00,
        sc: isFemale ? 55.00 : 60.00,
        st: isFemale ? 35.00 : 40.00
      }[cat] || 94.00;
      summary = isFemale ? "Female supernumerary cutoff: 85%ile" : "Male cutoff: 94%ile";
      break;
    case "iim_mumbai":
      target = cat === "general" ? (isEngg ? 97.50 : 96.00) : cat === "nc_obc" ? 88.00 : 78.00;
      summary = "High CAT weighting once sectional criteria are satisfied";
      break;
    case "iim_shillong":
      target = cat === "general" ? (isFemale ? 95.50 : 97.00) : cat === "nc_obc" ? 89.00 : 80.00;
      summary = "65% CAT + 35% profile rating across disciplines";
      break;
    case "iim_rohtak":
      target = cat === "general" ? (isFemale ? 94.00 : 96.50) : cat === "nc_obc" ? 86.00 : 75.00;
      summary = "Significant gender and non-engineering diversity preference";
      break;
    case "iim_udaipur":
    case "iim_nagpur":
    case "iim_amritsar":
    case "iim_visakhapatnam":
    case "iim_sambalpur":
    case "iim_guwahati":
      target = { general: 93.00, nc_obc: 82.00, ews: 84.00, sc: 68.00, st: 48.00 }[cat] || 92.00;
      summary = "CAT score plus academic merit evaluation";
      break;
    case "iift":
      target = cat === "general" ? (isFemale ? 97.50 : 98.50) : cat === "nc_obc" ? 90.00 : 82.00;
      summary = "CAT 90% + 5% work experience + 5% women";
      break;
    case "mdi_gurgaon":
      target = cat === "general" ? 96.50 : 96.50;
      summary = "CAT 70% + 15% academics + 10% work-ex + diversity";
      break;
    case "spjimr":
      target = (p10 >= 85 && p12 >= 85 && pGrad >= 80) ? 85.00 : 95.00;
      summary = (p10 >= 85 && p12 >= 85 && pGrad >= 80) ? "Strong profile qualifies for Profile-based call (85%ile)" : "Score-based call requires ~95%ile";
      break;
    case "tiss":
      target = cat === "general" ? 95.00 : cat === "nc_obc" ? 88.00 : 80.00;
      summary = "CAT score based admission with program diversity";
      break;
    default:
      target = gateOverall;
      summary = `Clearing qualifying gate (${gateOverall}%ile)`;
  }

  // Determine Tier if user provided an expected or actual percentile
  let tier = "target";
  let diff = 0;
  if (elig.length > 0) {
    tier = "ineligible";
  } else if (hasPercentiles(inp)) {
    const userP = Number(inp.pOverall);
    diff = userP - target;
    if (g && !checkGate(c, inp).pass) {
      tier = "ineligible";
    } else if (diff >= 0.5) {
      tier = "safe";
    } else if (diff >= -1.5) {
      tier = "target";
    } else {
      tier = "dream";
    }
  } else {
    // No percentiles yet: nothing to compare against
    tier = "open";
  }

  return {
    targetPercentile: Number(target.toFixed(2)),
    qualifyingGate: g,
    tier,
    diff: Number(diff.toFixed(2)),
    profileStrength,
    summary,
    elig
  };
}

// --------------------------------------------------------------------------------------------------------------
// PREDICT FUNCTION: Combines forward calculation with back-propagation targets
// --------------------------------------------------------------------------------------------------------------
// The status always means what the summary tiles say: your overall percentile against the estimate shown.
// The profile-score comparison with last year's cut-off stays in the card as detail.
export function predict(c, inp) {
  const res = predictInner(c, inp);
  if (res.tier !== "ineligible" && hasPercentiles(inp)) res.tier = res.targetInfo.tier;
  return res;
}

function predictInner(c, inp) {
  const elig = eligibility(c, inp);
  const g = checkGate(c, inp);
  const targetInfo = solveTargetPercentile(c, inp);

  const res = {
    college: c,
    gate: g.gate,
    gateFails: g.fails,
    elig,
    composite: null,
    compare: null,
    band: "meets",
    tier: targetInfo.tier,
    target: targetInfo.targetPercentile,
    targetInfo
  };

  if (elig.length || (hasPercentiles(inp) && !g.pass)) {
    res.band = "ineligible";
    res.tier = "ineligible";
    return res;
  }

  const actual = latestActual(c, inp);
  const fn = COMPOSITES[c.slug];
  if (!hasPercentiles(inp)) return res;
  if (fn) {
    const r = fn(inp);
    r.total = r.parts.reduce((t, [, v]) => t + v, 0);
    res.composite = r;
    if (actual && !r.noCompare && !/percentile/i.test(actual.scale || "")) {
      res.compare = { kind: "score", cutoff: actual.value, cycle: actual.cycle, source: actual.source_type, diff: r.total - actual.value };
      if (res.compare.diff >= MARGIN) {
        res.band = "strong";
        res.tier = "safe";
      } else if (res.compare.diff >= 0) {
        res.band = "likely";
        res.tier = "target";
      } else if (res.compare.diff >= -MARGIN) {
        res.band = "borderline";
        res.tier = "target";
      } else {
        res.band = "low";
        res.tier = "dream";
      }
    }
    return res;
  }

  const pct = latestActual(c, inp, true);
  if (pct && !PERCENTILE_ONLY.has(c.slug)) res.context = pct;
  if (pct && PERCENTILE_ONLY.has(c.slug)) {
    res.compare = { kind: "percentile", cutoff: pct.value, cycle: pct.cycle, source: pct.source_type, diff: +inp.pOverall - pct.value };
    if (res.compare.diff >= MARGIN_PCT) {
      res.band = "strong";
      res.tier = "safe";
    } else if (res.compare.diff >= 0) {
      res.band = "likely";
      res.tier = "target";
    } else if (res.compare.diff >= -MARGIN_PCT) {
      res.band = "borderline";
      res.tier = "target";
    } else {
      res.band = "low";
      res.tier = "dream";
    }
    return res;
  }

  // For colleges without a direct published score cutoff, use back-propagation target difference
  {
    const diff = Number(inp.pOverall) - targetInfo.targetPercentile;
    if (diff >= 0.5) {
      res.band = "strong";
      res.tier = "safe";
    } else if (diff >= -1.0) {
      res.band = "likely";
      res.tier = "target";
    } else if (diff >= -2.5) {
      res.band = "borderline";
      res.tier = "dream";
    } else {
      res.band = "low";
      res.tier = "dream";
    }
  }

  return res;
}
