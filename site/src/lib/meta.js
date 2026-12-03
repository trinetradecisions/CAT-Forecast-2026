// One place for each page's search and share text. Used by the app (browser tab title) and by
// scripts/prerender.mjs, which writes a real HTML file per page so search engines and link previews read it.
export const SITE = "Beyond CAT";
export const ORIGIN = "https://beyondcat.vercel.app";

export const PAGES = {
  "/": {
    title: "From CAT score to IIM offer: free admission tools | Beyond CAT",
    description: "Every step after CAT, made clear. Free. Check your calls at 29 IIMs and B-schools, read 107 real interview experiences, compare 43 colleges on fees and salary, and download 13 consulting casebooks.",
    h1: "CAT is done. Here's what comes next.",
    og: "home",
  },
  "/call-predictor": {
    title: "CAT 2026 call predictor for 29 IIMs and B-schools | Beyond CAT",
    description: "See the percentile you need, or your chance of an interview call, at 29 IIMs, IIT B-schools, FMS, IIFT and more. Uses each college's own formula and last year's cut-offs, by category. Free.",
    h1: "CAT 2026 call predictor",
    og: "call-predictor",
  },
  "/interviews": {
    title: "107 real IIM and B-school interview experiences | Beyond CAT",
    description: "Read 107 real PI experiences from IIMs, IIT B-schools, FMS and more: who was on the panel, every question asked and how it went. Filter by college, freshers or work experience.",
    h1: "IIM and B-school interview experiences",
    og: "interviews",
  },
  "/mba-roi": {
    title: "Is an MBA worth it? Compare 43 colleges on money | Beyond CAT",
    description: "Compare fees, the salary you give up and pay after the MBA for 43 colleges, after tax and against your current career. A free MBA ROI calculator.",
    h1: "Is an MBA worth it for you?",
    og: "mba-roi",
  },
  "/scholarships": {
    title: "MBA scholarships in India: IIMs, ISB, XLRI and more | Beyond CAT",
    description: "Every scholarship, fee waiver and government scheme for MBA students at top Indian B-schools: corporate awards, central and state schemes, and each college's own need-based aid, with amounts, income limits and when to apply.",
    h1: "Scholarships for MBA students",
    og: "scholarships",
  },
  "/casebooks": {
    title: "Free consulting casebooks: IIM A, B, C, L, ISB and more | Beyond CAT",
    description: "Download 13 consulting casebooks, case guides and guesstimate books from IIM Ahmedabad, Bangalore, Calcutta, Lucknow, ISB, BITSoM, IIT Guwahati and SRCC. Free, no sign-up.",
    h1: "Consulting casebooks",
    og: "casebooks",
  },
  "/previous-papers": {
    title: "CAT previous year papers, 1991 to 2025, free PDF | Beyond CAT",
    description: "Download 42 CAT past papers, year-wise and slot-wise, from 1991 to 2025. Free, no sign-up.",
    h1: "CAT past papers, free to download",
    og: "previous-papers",
  },
  "/predicted-paper": {
    title: "CAT practice: 68 questions with worked solutions | Beyond CAT",
    description: "68 original CAT-style questions with worked solutions, from our forecast of the CAT 2026 paper built on 42 past papers. Free practice for CAT 2027.",
    h1: "CAT practice questions with worked solutions",
    og: "predicted-paper",
  },
  "/privacy": {
    title: "Privacy | Beyond CAT",
    description: "What Beyond CAT stores, where and why: no account, your marks stay in your browser, cookie-free visit counts, and your email only if you choose to give it.",
    h1: "Privacy",
    og: "how-it-works",
  },
  "/how-it-works": {
    title: "How we get our numbers | Beyond CAT",
    description: "Where every cut-off, formula and figure on Beyond CAT comes from: official admission policies, RTI replies, and what we label unverified. What we know, and what we don't.",
    h1: "How we get our numbers",
    og: "how-it-works",
  },
};
