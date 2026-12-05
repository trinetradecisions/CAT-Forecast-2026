import { CONTACT_EMAIL, PageHeader } from "../components/ui.jsx";
import { Chat } from "../components/Tara.jsx";

const TRUST_CHAT = [
  { who: "tara", mood: "thinking", text: "I didn't want to guess my chances from forum posts." },
  { who: "kit", mood: "calm", text: "Neither did we. Here's where every number on this site comes from." },
];

// The trust page: where every number comes from, how the tools use it, and what we don't know.
const LABELS = [
  ["Official", "From the institute's own admission policy, results notice or prospectus. No label is shown for these."],
  ["Reported", "From an RTI (Right to Information) reply the institute sent to an applicant, as published by a coaching site. Real data, but second-hand."],
  ["Unverified", "From a third-party compilation or an aggregator site that we couldn't check against an institute document. We use these only to fill gaps, and an official figure always wins."],
];

const SOURCES = [
  ["Minimum cut-offs and eligibility", "Each institute's admission policy for the 2027-29 batch where it is out, otherwise 2026-28. Category, PwD and gender relaxations exactly as printed."],
  ["Shortlisting formulas", "The institute's own document. Where a college scores marks against other applicants, the topper or your board and doesn't publish how, we approximate it and say so on that college."],
  ["Last year's cut-offs", "Official results notices, then RTI replies. We say which on every college."],
  ["Score to percentile", "CAT doesn't publish a table, so we use the CAT 2025 score-to-percentile table reported by coaching sites. Enter your real scaled score once results are out and we use that instead."],
  ["Interview experiences", "Written by the candidates themselves, summarised by us. We don't publish their names."],
  ["Fees and salaries (MBA calculator)", "Each college's fee notice and placement report, plus NIRF data."],
  ["Casebooks", "Shared publicly by the consulting clubs that wrote them. All rights are theirs."],
];

const UNKNOWN = [
  "This year's cut-offs. They move every year with CAT difficulty and applicant numbers, so we show last year's and you should read them as a guide.",
  "How some IIMs (Bangalore, Lucknow, Indore and others) rank your marks against other applicants. We approximate it.",
  "Colleges that never publish a cut-off, such as IIM Shillong. We show their minimums and say the rest isn't disclosed.",
  "Anything after the shortlist: interview, written test and final offer depend on much more than numbers.",
];

export default function HowItWorks() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="How we get our numbers">
        An admissions decision is worth lakhs and two years of your life. It deserves real numbers, not forum rumours. This is where
        ours come from, how the tools use them, and what we don't know.
      </PageHeader>

      <Chat lines={TRUST_CHAT} className="mb-10 max-w-xl" />

      <section aria-labelledby="labels-h">
        <h2 id="labels-h" className="text-[26px] text-ink">Every figure carries a label</h2>
        <dl className="mt-5 grid gap-3">
          {LABELS.map(([t, d]) => (
            <div key={t} className="rounded-[5px] border border-rule bg-card px-5 py-4">
              <dt className="font-bold text-ink">{t}</dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-ink-soft">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="src-h" className="mt-12">
        <h2 id="src-h" className="text-[26px] text-ink">Where each number comes from</h2>
        <ul className="mt-5 divide-y divide-rule-soft border-y border-rule-soft">
          {SOURCES.map(([t, d]) => (
            <li key={t} className="py-4">
              <p className="font-bold text-ink">{t}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-h" className="mt-12">
        <h2 id="how-h" className="text-[26px] text-ink">How the call predictor works it out</h2>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-[15.5px] leading-relaxed text-ink-soft">
          <li>We check the college's minimum percentiles and degree rules for your category. Miss one and it's "Not eligible".</li>
          <li>We score your profile (Class 10, 12, degree, work experience, gender, background) with that college's formula.</li>
          <li>For "What percentile do I need?", we take your profile points off last year's cut-off and turn the CAT points left into a percentile.</li>
          <li>For "Will I get the call?", we put your score next to last year's cut-off on the same scale. Within 3% of the scale either side is "Borderline".</li>
          <li>Click any college in the results to see every step of the working and the source.</li>
        </ol>
      </section>

      <section aria-labelledby="unk-h" className="mt-12">
        <h2 id="unk-h" className="text-[26px] text-ink">What we don't know</h2>
        <ul className="mt-5 list-disc space-y-2 pl-5 text-[15.5px] leading-relaxed text-ink-soft">
          {UNKNOWN.map((u) => <li key={u}>{u}</li>)}
        </ul>
      </section>

      <section aria-labelledby="who-h" className="mt-12 rounded-[5px] border border-rule bg-card px-5 py-5">
        <h2 id="who-h" className="text-[22px] text-ink">Who we are</h2>
        <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">
          Beyond CAT is an independent project. We're not affiliated with the IIMs, the CAT administration or any coaching institute,
          we don't sell courses, and every tool is free with no sign-up. The counters on the site ("have checked their calls", "times used",
          "have downloaded so far") count real clicks.
        </p>
        <p className="mt-3 text-[15.5px] leading-relaxed text-ink-soft">
          Tara is a fictional character. Her profile (General, female, engineer, 12 months' work experience, 90 / 80 / 80) is the
          example we use in our tools and videos, and she never claims real results.
        </p>
        <p className="mt-3 text-[15.5px] leading-relaxed text-ink-soft">
          Found a wrong or outdated number? <a href={`mailto:${CONTACT_EMAIL}?subject=Correction`}>Tell us</a> with the source and
          we'll fix it.
        </p>
      </section>
    </div>
  );
}
