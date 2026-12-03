import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { useData } from "../lib/data.js";
import { CountUp, useCounter } from "../lib/counter.js";
import { SignupForm } from "./Signup.jsx";
import { Kit, TaraAvatar } from "./Tara.jsx";

// The Daily Brief (not launched yet): an interest check with a live count, and a phone showing the email itself.
// The email's content comes from public/data/brief.json; the interest count is a shared Abacus counter.
const day = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const SEEN = "brief-interest";

export default function DailyBrief({ className = "" }) {
  return (
    <div className={`flex flex-col items-center gap-5 ${className}`}>
      <InterestCheck />
      <Phone />
    </div>
  );
}

// "Would you read it?" One click per browser adds 1; then an optional email for issue #1.
function InterestCheck() {
  const [count, hit] = useCounter("daily-brief");
  const [said, setSaid] = useState(() => { try { return !!localStorage.getItem(SEEN); } catch { return false; } });
  const yes = () => {
    if (said) return;
    try { localStorage.setItem(SEEN, "1"); } catch { /* private mode */ }
    setSaid(true); hit(); track("brief_interest");
  };
  // Links ending in #daily-brief (from emails and posts) land on this card
  useEffect(() => {
    if (window.location.hash !== "#daily-brief") return;
    const t = setTimeout(() => document.getElementById("daily-brief")?.scrollIntoView({ behavior: "smooth", block: "center" }), 500);
    return () => clearTimeout(t);
  }, []);
  return (
    <section id="daily-brief" aria-labelledby="interest-h" className="scroll-mt-24 w-full max-w-[22rem] rounded-2xl border border-accent/40 bg-card px-4 py-4">
      <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent">Coming soon · The Daily Brief</p>
      <h2 id="interest-h" className="mt-1 font-serif text-[20px] font-bold leading-tight text-ink">Want this every morning?</h2>
      <p className="mt-1 text-[14px] leading-snug text-ink-soft">
        One MBA concept, the news that matters for IIM interviews, and a real panel question. 5 minutes. Free.
        If enough of you want it, we start.
      </p>
      {!said ? (
        <button type="button" onClick={yes} className="mt-3 w-full rounded-md bg-accent px-4 py-2.5 text-[15px] font-bold text-paper hover:bg-accent-strong">
          Yes, I'm interested
        </button>
      ) : (
        <div className="mt-3">
          <p role="status" className="text-[14px] font-semibold text-ink">Thanks, you're counted. Want issue #1 in your inbox?</p>
          <SignupForm page="home-brief" product="Daily Brief" button="Notify me" stacked
                      doneText="You're on the list for issue #1." />
        </div>
      )}
      {count != null && count >= 0 && (
        <p className="mt-2.5 text-[13.5px] text-ink-soft">
          <CountUp value={count} className="font-serif text-[18px] text-ink tnum" /> interested so far
        </p>
      )}
    </section>
  );
}

// A phone with the mail app open on today's brief. The email scrolls inside the screen.
function Phone() {
  const { data } = useData("brief");
  const b = data?.[0]?.[0]; // brief.json holds a list; the first entry is today's issue
  return (
    <figure aria-label="Preview of The Daily Brief email on a phone" className="relative w-[300px] shrink-0 rounded-[46px] border border-white/10 bg-[#0a0e1a] p-[10px] shadow-[0_30px_70px_-25px_rgba(0,0,0,0.75)]">
      <div className="relative overflow-hidden rounded-[37px] bg-paper">
        {/* status bar and camera */}
        <div className="relative flex items-center justify-between px-6 pb-1 pt-3 text-[12px] font-semibold text-ink">
          <span>7:00</span>
          <span aria-hidden className="absolute left-1/2 top-2.5 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#0a0e1a]" />
          <span aria-hidden className="tracking-tight">▂▄▆ ◖▮</span>
        </div>
        {/* mail app bar */}
        <div className="flex items-center justify-between border-b border-rule px-4 py-2 text-[13px] text-accent">
          <span>‹ Inbox</span>
          <span aria-hidden className="text-muted">⌫ ⋯</span>
        </div>

        <div className="phone-scroll h-[540px] overflow-y-auto">
          {/* sender and subject */}
          <div className="border-b border-rule-soft px-4 pb-3 pt-3">
            <h2 id="brief-h" className="font-serif text-[17px] font-bold leading-snug text-ink">{b ? b.subject : "Today's brief"}</h2>
            <div className="mt-2 flex items-center gap-2.5">
              <img src="/favicon.svg" alt="" width="30" height="30" className="rounded-full" />
              <div className="min-w-0 flex-1 text-[12px] leading-tight">
                <p className="font-bold text-ink">Beyond CAT <span className="font-normal text-muted">· The Daily Brief</span></p>
                <p className="text-muted">to me</p>
              </div>
              {b && <time dateTime={b.date} className="text-[11.5px] text-muted">{day(b.date)}</time>}
            </div>
          </div>

          {b ? (
            <div className="divide-y divide-rule-soft">
              <div className="px-4 py-3">
                <p className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-wide text-accent-strong">
                  <Kit size={20} mood="happy" /> MBA concept of the day
                </p>
                <p className="mt-1 font-serif text-[17px] font-bold leading-tight text-ink">{b.concept.title}</p>
                <p className="mt-1 text-[13px] leading-snug text-ink-soft">{b.concept.plain}</p>
                <p className="mt-2 rounded-md border-l-2 border-accent bg-accent-soft px-2.5 py-1.5 text-[12.5px] leading-snug text-ink">{b.concept.example}</p>
                <p className="mt-1.5 text-[11.5px] text-muted">Asked before · {b.concept.asked}</p>
              </div>

              <div className="px-4 py-3">
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-accent-strong">Important news</p>
                <ol className="mt-1.5 space-y-2.5">
                  {b.news.map((n) => (
                    <li key={n.headline}>
                      <p className="text-[13px] font-bold leading-snug text-ink">
                        <span className="mr-1 rounded bg-card px-1 py-0.5 align-[1px] text-[9.5px] font-bold uppercase tracking-wide text-muted">{n.tag}</span>
                        {n.headline}
                      </p>
                      <p className="mt-0.5 text-[12px] leading-snug text-ink-soft">{n.why}</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-ink-soft">
                        <span className="font-semibold text-accent">Panel might ask:</span> {n.ask}{" "}
                        <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-muted">{n.source} ↗</a>
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex items-start gap-2 px-4 py-3">
                <TaraAvatar mood="thinking" size={26} />
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-wide text-accent-strong">Today's panel question</p>
                  <p className="mt-0.5 text-[13px] font-semibold leading-snug text-ink">“{b.question.q}”</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">Asked at {b.question.college}</p>
                </div>
              </div>

              <p className="px-4 py-3 text-center text-[10.5px] leading-snug text-muted">
                Beyond CAT · every step after the exam<br />Sample issue. Sources are linked in each story.
              </p>
            </div>
          ) : (
            <div className="h-64 animate-pulse bg-card/40" aria-busy="true" />
          )}
        </div>
        <span aria-hidden className="absolute bottom-1.5 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-ink/40" />
      </div>
    </figure>
  );
}
