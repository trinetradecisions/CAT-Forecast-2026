import { useData } from "../lib/data.js";
import { SignupForm } from "./Signup.jsx";
import { Kit, TaraAvatar } from "./Tara.jsx";

// The Daily Brief, shown as the email itself: MBA concept of the day, important news (each with what a panel might
// ask) and a real panel question. Content comes from public/data/brief.json, replaced each day.
const day = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export default function DailyBrief({ className = "" }) {
  const { data } = useData("brief");
  const b = data?.[0]?.[0]; // brief.json holds a list; the first entry is today's issue
  return (
    <section aria-labelledby="brief-h" className={`overflow-hidden rounded-2xl border border-rule bg-card shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)] ${className}`}>
      {/* email header */}
      <div className="border-b border-rule bg-paper/60 px-4 py-3">
        <div className="flex items-center justify-between gap-3 text-[12px] text-muted">
          <span className="flex items-center gap-2 font-bold uppercase tracking-wide text-accent">
            <span aria-hidden className="grid h-5 w-5 place-items-center rounded bg-accent text-[11px] text-paper">✉</span>
            The Daily Brief
          </span>
          {b && <time dateTime={b.date}>{day(b.date)}</time>}
        </div>
        <h2 id="brief-h" className="mt-1.5 font-serif text-[17px] font-bold leading-snug text-ink">
          {b ? b.subject : "Today's brief"}
        </h2>
        <p className="mt-0.5 text-[12px] text-muted">To you, every morning · 5-minute read for IIM interviews</p>
      </div>

      {b ? (
        <div className="divide-y divide-rule-soft">
          {/* concept of the day */}
          <div className="px-4 py-3.5">
            <p className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-wide text-accent-strong">
              <Kit size={22} mood="happy" /> MBA concept of the day
            </p>
            <p className="mt-1.5 font-serif text-[18px] font-bold leading-tight text-ink">{b.concept.title}</p>
            <p className="mt-1 text-[14px] leading-snug text-ink-soft">{b.concept.plain}</p>
            <p className="mt-2 rounded-md border-l-2 border-accent bg-accent-soft px-3 py-2 text-[13.5px] leading-snug text-ink">{b.concept.example}</p>
            <p className="mt-1.5 text-[12.5px] text-muted">Asked before · {b.concept.asked}</p>
          </div>

          {/* important news */}
          <div className="px-4 py-3.5">
            <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent-strong">Important news</p>
            <ol className="mt-2 space-y-3">
              {b.news.map((n) => (
                <li key={n.headline}>
                  <p className="text-[14px] font-bold leading-snug text-ink">
                    <span className="mr-1.5 rounded bg-paper px-1.5 py-0.5 align-[1px] text-[10.5px] font-bold uppercase tracking-wide text-muted">{n.tag}</span>
                    {n.headline}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug text-ink-soft">{n.why}</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-ink-soft">
                    <span className="font-semibold text-accent">Panel might ask:</span> {n.ask}{" "}
                    <a href={n.url} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-[12px] text-muted">Source: {n.source} ↗</a>
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* real panel question */}
          <div className="flex items-start gap-2.5 px-4 py-3.5">
            <TaraAvatar mood="thinking" size={30} />
            <div>
              <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent-strong">Today's panel question</p>
              <p className="mt-1 text-[14px] font-semibold leading-snug text-ink">“{b.question.q}”</p>
              <p className="mt-0.5 text-[12.5px] text-muted">Asked at {b.question.college} · from our <a href="/interviews">107 real interviews</a></p>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-64 animate-pulse bg-paper/40" aria-busy="true" />
      )}

      {/* sign up */}
      <div className="border-t border-rule bg-paper/60 px-4 pb-3 pt-3">
        <p className="text-[14px] font-bold text-ink">Get this in your inbox every morning. Free.</p>
        <SignupForm page="home-brief" product="Daily Brief" button="Send it daily" stacked
                    doneText="You're on the list. The brief comes to your inbox every morning." />
      </div>
    </section>
  );
}
