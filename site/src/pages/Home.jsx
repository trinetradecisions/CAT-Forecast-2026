import { useData } from "../lib/data.js";
import { Disclaimer, Loading } from "../components/ui.jsx";
import { CountUp, useCounter } from "../lib/counter.js";
import { Chat, Kit, Scene, TARA_STATS, TaraAvatar } from "../components/Tara.jsx";

// Tara asks; Kit answers with what the rules say. Her face follows the conversation.
const HERO_CHAT = [
  { who: "tara", mood: "worried", text: "Okay. CAT's done. Now what?" },
  { who: "kit", mood: "calm", text: "Now we check your calls. Real rules, not forum guesses." },
  { who: "tara", mood: "happy", text: "Okay. Show me." },
];
import { FeatureRequest } from "../components/Signup.jsx";

// After CAT 2026 (exam on 29 Nov 2026) the site leads with what aspirants need next, in the order they need it:
// calls (results, January) -> interviews (Feb-Apr) -> choosing a college (Apr-May). The forecast moves down as practice.
// Headline words rise in one after another out of a soft blur; screen readers get the h1's aria-label instead.
function Words({ text, start, accent = false }) {
  return text.split(" ").map((w, i) => (
    <span key={i} aria-hidden="true">
      {i > 0 && " "}
      <span className={`word ${accent ? "text-accent" : ""}`} style={{ "--d": `${120 + (start + i) * 110}ms` }}>{w}</span>
    </span>
  ));
}

export default function Home() {
  const { data, error } = useData("summary");
  const [checks] = useCounter("call-predictor"); // read only: Home never adds to the counts
  const [downloads] = useCounter("casebooks");
  const extra = useData("interviews", "colleges"); // counts only; the page doesn't wait for these larger files
  if (!data) return <Loading error={error} />;
  const [s] = data;
  const nInterviews = extra.data ? extra.data[0].experiences.length : 107;
  const nColleges = extra.data ? extra.data[1].colleges.length : 43;

  return (
    <div>
      <section data-no-reveal className="mb-12 grid items-end gap-8 border-b border-rule pb-14 pt-6 sm:pb-16 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
        <p className="mb-6 text-[15px] text-muted">CAT 2026 was held on 29 November. Results are expected in early January.</p>
        <h1 aria-label="CAT is done. Here's what comes next." className="max-w-[14ch] text-[46px] text-heading sm:text-[72px] lg:text-[88px]">
          <Words text="CAT is done." start={0} />{" "}
          <Words text="Here's" start={3} />{" "}
          <span className="sweep" style={{ "--d": "1100ms" }}><Words text="what comes next." start={4} accent /></span>
        </h1>
        <p className="mt-8 max-w-[60ch] text-[18px] leading-relaxed text-ink-soft sm:text-[19px]">
          <strong className="text-ink">Every step after CAT, made clear. Free.</strong> Calls, interviews and college choice, built on
          each college's own rules and last year's real cut-offs, with every estimate labelled.
        </p>
        <div className="anim-in mt-8 flex flex-wrap items-center gap-x-5 gap-y-3" style={{ animationDelay: "900ms" }}>
          <a href="/call-predictor?mode=call" className="rounded-md bg-accent px-6 py-3 text-[16px] font-bold text-paper no-underline hover:bg-accent-strong">
            Check my calls →
          </a>
          <a href="/call-predictor?mode=need" className="text-[15.5px] font-medium">Or the percentile I'd need</a>
          <a href="/how-it-works" className="text-[15.5px] font-medium">How we get our numbers</a>
        </div>
        <ul aria-label="At a glance" className="anim-in mt-10 grid max-w-3xl grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-6 sm:grid-cols-4" style={{ animationDelay: "1100ms" }}>
          <Proof n={checks != null ? <CountUp value={checks} className="tnum" /> : "—"} label="calls checked" />
          <Proof n={nInterviews} label="real interviews" />
          <Proof n="29" label="colleges' official rules" />
          <Proof n={downloads != null ? <CountUp value={downloads} className="tnum" /> : "—"} label="casebook downloads" />
        </ul>
        <Journey />
        <Chat lines={HERO_CHAT} className="mt-10 max-w-md lg:hidden" />
        </div>
        <div className="hero-frame anim-in hidden self-start overflow-hidden rounded-2xl border border-rule bg-card/60 px-4 pt-5 lg:block" style={{ maxHeight: 600 }}>
          <Scene lines={HERO_CHAT} outfit="office" height={400} />
        </div>
      </section>

      <MeetTara />

      <section aria-labelledby="next-h">
        <h2 id="next-h" className="sr-only">Your next three steps</h2>
        <ol className="grid gap-5 lg:grid-cols-3">
          <Step n="1" when="Now, and again when results are out" title="Will you get calls?" asks="Will I even get a call?">
            <p>
              Check your CAT 2026 percentiles against the official shortlisting rules of 29 IIMs, IIT B-schools and others, by category,
              with last year's actual call cut-offs where they exist. Use your expected percentiles now and your scorecard in January.
            </p>
            <a href="/call-predictor" className="mt-5 inline-block rounded-md bg-accent px-5 py-2.5 text-[15px] font-bold text-paper no-underline hover:bg-accent-strong">
              Check your calls
            </a>
          </Step>
          <Step n="2" when="February to April" title="Prepare for the interview" asks="One year at a job. What if they ask why I'd leave?">
            <p>
              Read {nInterviews} real interviews from IIMs, IIT B-schools, FMS and more: who was on the panel, every question they asked,
              and how it went. Filter by college, or by freshers and work experience.
            </p>
            <a href="/interviews" className="mt-5 inline-block rounded-md border border-rule px-5 py-2.5 text-[15px] font-bold text-ink no-underline hover:border-accent">
              Read interview experiences
            </a>
          </Step>
          <Step n="3" when="April and May, when offers come in" title="Pick the college that pays off" asks="Is an MBA even worth leaving my job for?" mood="thinking">
            <p>
              Compare {nColleges} colleges on the money: fees, the salary you give up, and pay after the MBA, after tax and against your
              current career path.
            </p>
            <a href="/mba-roi" className="mt-5 inline-block rounded-md border border-rule px-5 py-2.5 text-[15px] font-bold text-ink no-underline hover:border-accent">
              Is an MBA worth it for you?
            </a>
          </Step>
        </ol>
      </section>

      <section aria-labelledby="forecast-h" className="mt-16 grid gap-8 border-t border-rule pt-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 id="forecast-h" className="text-[30px] text-ink">Practising for CAT 2027?</h2>
          <p className="mt-3 max-w-[58ch] text-[16px] leading-relaxed text-ink-soft">
            Before the exam we forecast the CAT 2026 paper from {s.historical_papers} past papers and wrote {s.total_questions} original
            questions with worked solutions. They're still here, along with every past paper we used, free to download.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/predicted-paper" className="rounded-md border border-rule px-5 py-2.5 text-[15px] font-bold text-ink no-underline hover:border-accent">
              Practise the {s.total_questions} questions
            </a>
            <a href="/previous-papers" className="rounded-md border border-rule px-5 py-2.5 text-[15px] font-bold text-ink no-underline hover:border-accent">
              Download {s.historical_papers} past papers
            </a>
          </div>
        </div>
        <Disclaimer compact />
      </section>

      <div className="mt-16 max-w-xl">
        <FeatureRequest page="home" />
      </div>
    </div>
  );
}

// The admission journey from CAT to an IIM offer. The first stop is done; the rest map to the three steps below.
const STOPS = [
  { label: "CAT score", when: "29 November", done: true },
  { label: "Calls", when: "January", href: "/call-predictor" },
  { label: "Interviews", when: "February to April", href: "/interviews" },
  { label: "IIM offer", when: "April and May", href: "/mba-roi" },
];

function Journey() {
  return (
    <ol aria-label="From CAT to an IIM offer" className="mt-10 grid max-w-3xl grid-cols-4">
      {STOPS.map((s, i) => (
        <li key={s.label} className="relative pr-2">
          {i < STOPS.length - 1 && (
            <span aria-hidden className={`absolute left-3 right-0 top-[11px] h-[2px] ${s.done ? "bg-accent" : "bg-rule"}`} />
          )}
          <span aria-hidden className="relative z-10 block h-6 w-6">
            {i === 1 && <span className="pulse-ring absolute inset-0 rounded-full border-2 border-accent" />}
            <span className={`relative block h-6 w-6 rounded-full border-2 ${s.done ? "border-accent bg-accent" : i === 1 ? "border-accent bg-paper" : "border-rule bg-paper"}`} />
          </span>
          {s.href
            ? <a href={s.href} className="mt-3 block font-serif text-[15px] font-bold leading-tight text-ink no-underline hover:text-accent sm:text-[20px]">{s.label}</a>
            : <span className="mt-3 block font-serif text-[15px] font-bold leading-tight text-ink sm:text-[20px]">{s.label}</span>}
          <span className="block text-[12px] leading-snug text-muted sm:text-[13px]">{s.done ? "Done" : s.when}</span>
        </li>
      ))}
    </ol>
  );
}

// Tara's profile card: she is the visitor's mirror, and her numbers are the example profile in every tool.
function MeetTara() {
  return (
    <section aria-labelledby="tara-h" className="mb-14 grid gap-6 rounded-[5px] border border-rule bg-card p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
      <div className="flex items-end gap-1">
        <TaraAvatar mood="calm" size={104} className="ring-4" />
        <Kit mood="happy" size={52} className="kit-hover -ml-3" />
      </div>
      <div>
        <p className="text-[13px] font-bold uppercase tracking-wide text-accent">Meet Tara · CAT 2026</p>
        <h2 id="tara-h" className="mt-1 text-[28px] text-ink sm:text-[32px]">Working, self-prepared, and not sure an MBA is right for her.</h2>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {TARA_STATS.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12px] font-bold uppercase tracking-wide text-muted">{k}</dt>
              <dd className="font-serif text-[17px] font-bold leading-tight text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">
          Most people who write CAT look a lot like Tara. Her big question, whether an MBA is worth leaving her job for, runs through
          everything here. Tara is a fictional character: her profile is the example we use in each tool, so you can see how it works
          before you try yours. Kit, her small orange robot, knows the data and keeps her honest.
        </p>
        <a href="/call-predictor?example=tara" className="mt-5 inline-block rounded-md border border-accent px-5 py-2.5 text-[15px] font-bold text-accent-strong no-underline hover:bg-accent hover:text-paper">
          See Tara's calls (example) →
        </a>
      </div>
    </section>
  );
}

function Proof({ n, label }) {
  return (
    <li>
      <span className="block font-serif text-[26px] font-bold leading-none text-ink sm:text-[30px]">{n}</span>
      <span className="mt-1 block text-[13.5px] text-muted">{label}</span>
    </li>
  );
}

function Step({ n, when, title, asks, mood = "worried", children }) {
  return (
    <li className="flex flex-col rounded-[5px] border border-rule bg-card p-6">
      {asks && (
        <p className="mb-4 flex items-center gap-2.5 text-[14.5px] italic text-ink-soft">
          <TaraAvatar mood={mood} size={30} />
          <span><span className="sr-only">Tara asks: </span>“{asks}”</span>
        </p>
      )}
      <p className="flex items-baseline gap-3">
        <span className="font-serif text-[34px] font-extrabold leading-none text-accent tnum" aria-hidden>{n}</span>
        <span className="text-[14px] text-muted">{when}</span>
      </p>
      <h3 className="mt-4 text-[24px] text-ink">{title}</h3>
      <div className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-soft">{children}</div>
    </li>
  );
}
