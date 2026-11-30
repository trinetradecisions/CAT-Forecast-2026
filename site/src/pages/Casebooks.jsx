import { track } from "@vercel/analytics";
import { CONTACT_EMAIL, PageHeader } from "../components/ui.jsx";

// Books whose notices allow no restriction we could find are hosted here (public/casebooks/). Books whose notice says
// they may not be reproduced without the club's permission are NOT hosted: we send readers to the club itself.
const HOSTED = [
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

const FROM_CLUB = [
  {
    institute: "IIM Ahmedabad", club: "Consult Club, IIM Ahmedabad", kind: "Casebook", title: "IIM Ahmedabad Consult Prep Book 2025-26", pages: 389,
    text: "How case interviews run, the main frameworks, solved cases, industry reports, and a consulting primer and toolkit.",
    url: "https://iima.ac.in/student-life/student-clubs-and-committees", email: "consultclub@iima.ac.in",
  },
  {
    institute: "IIM Bangalore", club: "ICON, Consulting Club, IIM Bangalore", kind: "Casebook", title: "IIM Bangalore Casebook and Industry Reports 2025-26", pages: 292,
    text: "Cases ordered by difficulty, with number-heavy ones flagged, and industry reports at the end.",
    email: "icon@iimb.ac.in",
  },
  {
    institute: "IIM Calcutta", club: "Consult Club, IIM Calcutta", kind: "Casebook", title: "IIM Calcutta Case Book 2025-26", pages: 457,
    text: "Over 100 cases, the case interview process step by step, frameworks, and overviews of 14 industries.",
    url: "https://www.iimcal.ac.in/consulting-club",
  },
  {
    institute: "ISB", club: "ISB Consulting Club", kind: "Casebook", title: "ISB Consulting Prep Casebook 2025", pages: 183,
    text: "Consulting 101, frameworks from profitability to M&A and PE/VC, solved cases, guesstimates and industry primers.",
    url: "https://www.isb.edu/en/study-isb/post-graduate-programmes/pgp-management/student-life/student-clubs/Professional-Clubs/consulting-club.html",
  },
  {
    institute: "BITSoM", club: "BITSoM Consulting Club", kind: "Casebook", title: "BITSoM Consulting Casebook 2023-24", pages: 143,
    text: "The BITS School of Management consulting club's collection of practice cases.",
    url: "https://www.bitsom.edu.in/",
  },
  {
    institute: "IIT Guwahati", club: "Consulting & Analytics Club, IIT Guwahati", kind: "Casebook", title: "Krack the Case: Casebook 2026", pages: 535,
    text: "The club's casebook of solved case interviews.",
    url: "https://www.iitg.ac.in/sa/caciitg/ktc/", email: "cac@iitg.ac.in",
  },
  {
    institute: "IIT Guwahati", club: "Consulting & Analytics Club, IIT Guwahati", kind: "Concepts guide", title: "Business Concepts Guide 2026", pages: 446,
    text: "A primer on the business and consulting concepts that come up in case interviews.",
    url: "https://www.iitg.ac.in/sa/caciitg/ktc/", email: "cac@iitg.ac.in",
  },
  {
    institute: "IIT Guwahati", club: "Consulting & Analytics Club, IIT Guwahati", kind: "Guesstimates", title: "Guess-It-Matters: Guesstimates", pages: 30,
    text: "How to approach guesstimates, supply-side vs demand-side, common assumptions, and solved examples.",
    url: "https://www.iitg.ac.in/sa/caciitg/ktc/", email: "cac@iitg.ac.in",
  },
];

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
  const log = (action, b) => track("casebook", { action, book: b.title });
  return (
    <div>
      <PageHeader title="Consulting casebooks">
        Casebooks, case guides and guesstimate books from the consulting clubs of IIMs, ISB, IITs and SRCC. Free, no sign-up.
      </PageHeader>

      <dl className="mb-10 grid max-w-xl grid-cols-3 gap-3">
        {[[HOSTED.length + FROM_CLUB.length, "books"], [HOSTED.length, "to download here"], [FROM_CLUB.length, "from the clubs"]].map(([n, l]) => (
          <div key={l} className="rounded-[5px] border border-rule bg-card px-4 py-3">
            <dd className="font-serif text-[28px] font-bold text-ink tnum">{n}</dd>
            <dt className="text-[13px] text-muted">{l}</dt>
          </div>
        ))}
      </dl>

      <section aria-labelledby="dl-h">
        <h2 id="dl-h" className="text-[24px] text-ink">Download free</h2>
        <p className="mt-1 text-[14.5px] text-ink-soft">None of these books has a notice limiting sharing.</p>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {HOSTED.map((b) => (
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

      <section aria-labelledby="club-h" className="mt-12">
        <h2 id="club-h" className="text-[24px] text-ink">Get them from the clubs</h2>
        <p className="mt-1 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft">
          These clubs ask that their books aren't copied or re-shared without permission, so we don't host them. Get them from the club's own page or write to the club.
        </p>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {FROM_CLUB.map((b) => (
            <li key={b.title} className="flex flex-col rounded-[5px] border border-rule bg-card p-5">
              <Tags b={b} extra={`${b.pages} pages`} />
              <p className="mt-2 font-serif text-[18px] font-semibold text-ink">{b.title}</p>
              <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-soft">{b.text}</p>
              <p className="mt-2 text-[12.5px] text-muted">By {b.club}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {b.url && <a href={b.url} target="_blank" rel="noopener noreferrer" onClick={() => log("club page", b)} className={btn}>Club's page ↗</a>}
                {b.email && <a href={`mailto:${b.email}`} onClick={() => log("email", b)} className={b.url ? btn2 : btn}>Email the club</a>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 max-w-2xl text-[13.5px] leading-relaxed text-muted">
        All books belong to the clubs that wrote them. If you run one of these clubs and want a book added, changed or removed, <a href={`mailto:${CONTACT_EMAIL}?subject=Casebooks`}>write to us</a>.
      </p>
    </div>
  );
}
