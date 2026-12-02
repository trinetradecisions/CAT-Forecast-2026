import { track } from "@vercel/analytics";
import { CONTACT_EMAIL, PageHeader } from "../components/ui.jsx";
import { CountUp, useCounter } from "../lib/counter.js";
import { Scene } from "../components/Tara.jsx";

const CB_CHAT = [
  { who: "tara", mood: "happy", text: "My late-night prep pile." },
  { who: "kit", mood: "wink", text: "All 13, free. One guesstimate a night adds up." },
];

// All books are hosted in public/casebooks/. The clubs have shared them publicly (LinkedIn); each card credits its club.
const OTHER_BOOKS = [
  {
    file: "SRCC_Case_Interview_Guide_5.0_2026.pdf", institute: "SRCC", club: "180 Degrees Consulting, SRCC", kind: "Case guide",
    title: "SRCC Case Interview Guide 5.0 (2026)", pages: 218, mb: 30.6,
    text: "Cases asked by BCG, Bain, Kearney, Accenture, Indus Insights and others, grouped by type (profitability onwards) with a difficulty level for each.",
  },
  {
    file: "SRCC_Case_Interview_Guide_2024-25.pdf", institute: "SRCC", club: "180 Degrees Consulting, SRCC", kind: "Case guide",
    title: "SRCC Case Interview Guide (2024-25)", pages: 305, mb: 12.7,
    text: "Interview transcripts from Bain Capability Network, McKinsey, Accenture and Indus Insights, sorted by case type and difficulty.",
  },
  {
    file: "IIM_Lucknow_Casebook_2025.pdf", institute: "IIM Lucknow", club: "Consulting & Strategy Club, IIM Lucknow", kind: "Casebook",
    title: "IIM Lucknow Casebook 2025", pages: 218, mb: 5.2,
    text: "Core frameworks (profitability, 4P, value chain, market sizing), recent case interview experiences, and sector primers from banking to telecom.",
  },
  {
    file: "SRCC_Guesstimate_Book_Vol_2_2026.pdf", institute: "SRCC", club: "180 Degrees Consulting, SRCC", kind: "Guesstimates",
    title: "SRCC Guesstimate Book, Volume 2 (2026)", pages: 63, mb: 17.3,
    text: "A theory section and cheatsheet, then market-sizing questions asked at BCG, Kearney, Accenture, Kepler Cannon and Meesho, with solutions.",
  },
  {
    file: "SRCC_Guesstimates_Book_Vol_1-6.pdf", institute: "SRCC", club: "180 Degrees Consulting, SRCC", kind: "Guesstimates",
    title: "SRCC Guesstimate Book, Volumes 1-6", pages: 61, mb: 5.0,
    text: "Guesstimates asked by Accenture, Bain Capability Network, BCG and more, from cab counts in Delhi NCR to the market size of fantasy sports.",
  },
];

const CLUB_BOOKS = [
  {
    institute: "IIM Ahmedabad", club: "Consult Club, IIM Ahmedabad", kind: "Casebook", file: "IIM_Ahmedabad_Consult_Prep_Book_2025-26.pdf", mb: 15.7, title: "IIM Ahmedabad Consult Prep Book 2025-26", pages: 389,
    text: "How case interviews run, the main frameworks, solved cases, industry reports, and a consulting primer and toolkit.",
  },
  {
    institute: "IIM Bangalore", club: "ICON, Consulting Club, IIM Bangalore", kind: "Casebook", file: "IIM_Bangalore_Casebook_2025.pdf", mb: 11.4, title: "IIM Bangalore Casebook and Industry Reports 2025-26", pages: 292,
    text: "Cases ordered by difficulty, with number-heavy ones flagged, and industry reports at the end.",
  },
  {
    institute: "IIM Calcutta", club: "Consult Club, IIM Calcutta", kind: "Casebook", file: "IIM_Calcutta_Casebook_2025-26.pdf", mb: 7.1, title: "IIM Calcutta Case Book 2025-26", pages: 457,
    text: "Over 100 cases, the case interview process step by step, frameworks, and overviews of 14 industries.",
  },
  {
    institute: "ISB", club: "ISB Consulting Club", kind: "Casebook", file: "ISB_Casebook_2025.pdf", mb: 4.4, title: "ISB Consulting Prep Casebook 2025", pages: 183,
    text: "Consulting 101, frameworks from profitability to M&A and PE/VC, solved cases, guesstimates and industry primers.",
  },
  {
    institute: "BITSoM", club: "BITSoM Consulting Club", kind: "Casebook", file: "BITSoM_Casebook_2023-24.pdf", mb: 4.0, title: "BITSoM Consulting Casebook 2023-24", pages: 143,
    text: "The BITS School of Management consulting club's collection of practice cases.",
  },
  {
    institute: "IIT Guwahati", club: "Consulting & Analytics Club, IIT Guwahati", kind: "Casebook", file: "IIT_Guwahati_KTC_Casebook_2026.pdf", mb: 18.3, title: "Krack the Case: Casebook 2026", pages: 535,
    text: "The club's casebook of solved case interviews.",
  },
  {
    institute: "IIT Guwahati", club: "Consulting & Analytics Club, IIT Guwahati", kind: "Concepts guide", file: "IIT_Guwahati_Business_Concepts_Guide_2026.pdf", mb: 23.7, title: "Business Concepts Guide 2026", pages: 446,
    text: "A primer on the business and consulting concepts that come up in case interviews.",
  },
  {
    institute: "IIT Guwahati", club: "Consulting & Analytics Club, IIT Guwahati", kind: "Guesstimates", file: "IIT_Guwahati_Guess_It_Matters_Guesstimates.pdf", mb: 8.4, title: "Guess-It-Matters: Guesstimates", pages: 30,
    text: "How to approach guesstimates, supply-side vs demand-side, common assumptions, and solved examples.",
  },
];

// Top colleges first; books from the same college keep their order.
const RANK = ["IIM Ahmedabad", "IIM Bangalore", "IIM Calcutta", "IIM Lucknow", "ISB", "BITSoM", "IIT Guwahati", "SRCC"];
const BOOKS = [...CLUB_BOOKS, ...OTHER_BOOKS].sort((x, y) => RANK.indexOf(x.institute) - RANK.indexOf(y.institute));

const btn = "rounded-md bg-accent px-3.5 py-1.5 text-[13.5px] font-medium text-paper no-underline hover:bg-accent-strong";
const btn2 = "rounded-md border border-rule px-3.5 py-1.5 text-[13.5px] text-ink-soft no-underline hover:border-accent hover:text-ink";

function Tags({ b, extra }) {
  return (
    <p className="text-[12.5px] font-bold uppercase tracking-wide text-muted">
      <span className="text-accent-strong">{b.institute}</span> · {b.kind} · {extra}
    </p>
  );
}

export default function Casebooks() {
  const base = import.meta.env.BASE_URL;
  const [count, hit] = useCounter("casebooks");
  const log = (action, b) => { track("casebook", { action, book: b.title }); hit(); };
  return (
    <div>
      <PageHeader title="Consulting casebooks"
                  aside={<Scene lines={CB_CHAT} outfit="hoodie" height={240} className="hidden w-[300px] lg:flex" />}>
        Casebooks, case guides and guesstimate books from the consulting clubs of IIMs, ISB, IITs and SRCC, in one place. Free, no sign-up. All rights belong to the clubs that made them.
      </PageHeader>
      {count != null && (
        <p className="anim-fade -mt-4 mb-10 text-[16px] text-ink-soft"><CountUp value={count} className="font-serif text-[22px] text-ink tnum" /> have downloaded so far</p>
      )}

      <section aria-labelledby="dl-h">
        <h2 id="dl-h" className="text-[24px] text-ink">Download free</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {BOOKS.map((b) => (
            <li key={b.file} className="flex flex-col rounded-[5px] border border-rule bg-card p-5">
              <Tags b={b} extra={`PDF · ${b.mb} MB · ${b.pages} pages`} />
              <p className="mt-2 font-serif text-[18px] font-semibold text-ink">{b.title}</p>
              <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-soft">{b.text}</p>
              <p className="mt-2 text-[12.5px] text-muted">By {b.club}</p>
              <div className="mt-4 flex gap-2">
                <a href={`${base}casebooks/${b.file}`} target="_blank" rel="noopener" onClick={() => log("view", b)} className={btn2}>View</a>
                <a href={`${base}casebooks/${b.file}`} download onClick={() => log("download", b)} className={btn}>Download free</a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside aria-label="Copyright" className="mt-10 max-w-3xl rounded-[5px] border border-rule bg-card px-5 py-4 text-[14px] leading-relaxed text-ink-soft">
        <p className="font-bold text-ink">All rights belong to the clubs and committees</p>
        <p className="mt-1">
          Every book here is the work of the consulting club or committee named on its card, and all rights are theirs. We don't own,
          edit or sell any of them. We only keep the books the clubs have shared publicly in one place, so they're easier to find.
        </p>
        <p className="mt-2">
          If you run one of these clubs and want a book changed or taken down, <a href={`mailto:${CONTACT_EMAIL}?subject=Casebooks`}>write to us</a> and
          we'll do it promptly.
        </p>
      </aside>
    </div>
  );
}
