import { useMemo, useState } from "react";
import { useData } from "../lib/data.js";
import { Loading, PageHeader } from "../components/ui.jsx";
import { Chat } from "../components/Tara.jsx";

// Scholarships, fee waivers and government schemes for MBA students at top Indian B-schools.
// Content: public/data/scholarships.json (from the owner's research, December 2026). Cells keep light markdown.
const CHAT = [
  { who: "tara", mood: "worried", text: "IIM fees are over ₹25 lakh. How do people even pay for this?" },
  { who: "kit", mood: "calm", text: "Many don't pay all of it. Here's every scholarship, waiver and scheme, and who can get each one." },
];

// **bold**, *italic*, [text](url) and <br> -> React. Everything else stays plain text.
function Md({ text }) {
  if (!text) return null;
  const lines = String(text).split(/<br\s*\/?>/);
  return lines.map((line, li) => (
    <span key={li}>
      {li > 0 && <br />}
      {line.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\)|\*[^*]+\*)/g).map((p, i) => {
        if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i} className="font-bold text-ink">{p.slice(2, -2)}</strong>;
        const m = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
        if (m) return <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer">{m[1].replace("↗", "").trim()} ↗</a>;
        if (/^\*[^*]+\*$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
        return p;
      })}
    </span>
  ));
}

const Links = ({ links }) => links?.length > 0 && (
  <span className="flex flex-wrap gap-x-3 gap-y-1">
    {links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold">{l.label === "Read more" ? "Official page" : l.label} ↗</a>)}
  </span>
);

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-[11.5px] font-bold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-[14px] leading-relaxed text-ink-soft">{children}</dd>
    </div>
  );
}

function Card({ title, links, children }) {
  return (
    <li className="flex flex-col rounded-[5px] border border-rule bg-card p-5">
      <p className="font-serif text-[18px] font-bold leading-snug text-ink">{title}</p>
      <dl className="mt-3 grid flex-1 gap-2.5">{children}</dl>
      {links?.length > 0 && <div className="mt-3 border-t border-rule-soft pt-3"><Links links={links} /></div>}
    </li>
  );
}

const SECTIONS = [["colleges", "By college"], ["private", "Corporate and foundation"], ["central", "Central government"], ["states", "State government"], ["calendar", "When to apply"], ["checklist", "Documents and rules"]];

export default function Scholarships() {
  const { data, error } = useData("scholarships");
  const [q, setQ] = useState("");
  const d = data?.[0]?.[0];
  const needle = q.trim().toLowerCase();
  const colleges = useMemo(() => (d ? d.colleges.map((g) => ({ ...g, items: g.items.filter((c) => !needle || c.name.toLowerCase().includes(needle)) })) : []), [d, needle]);
  if (!d) return <Loading error={error} />;
  const nColleges = d.colleges.reduce((t, g) => t + g.items.length, 0);

  return (
    <div>
      <PageHeader title="Scholarships for MBA students">
        Every scholarship, fee waiver and government scheme for top Indian B-schools: {d.private.length} corporate and foundation awards,
        {" "}{d.central.length} central schemes, {d.states.length} state schemes and the college's own aid at {nColleges} institutes.
      </PageHeader>

      <Chat lines={CHAT} reserve className="-mt-4 mb-8 max-w-xl" />

      <aside className="mb-8 max-w-3xl rounded-[5px] border border-accent/40 bg-accent-soft px-5 py-4 text-[15px] leading-relaxed text-ink">
        <strong>Most of these are applied for after you join.</strong> {d.key_point.replace(/^Most B-school scholarships and need-based waivers are post-admission: you apply after you get an offer and join, not when you register for CAT, XAT or GMAT\. /, "")}
      </aside>

      <nav aria-label="Sections" className="sticky top-16 z-30 -mx-5 mb-10 border-b border-rule bg-paper/95 px-5 backdrop-blur sm:-mx-8 sm:px-8">
        <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {SECTIONS.map(([id, label]) => (
            <li key={id}><a href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); }}
                            className="block whitespace-nowrap px-3 py-3 text-[14.5px] text-ink-soft no-underline hover:text-ink">{label}</a></li>
          ))}
        </ul>
      </nav>

      {/* By college */}
      <section id="colleges" aria-labelledby="colleges-h" className="scroll-mt-32">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="colleges-h" className="text-[28px] text-ink">The college's own aid</h2>
            <p className="mt-1 text-[15px] text-ink-soft">Need-based aid, merit scholarships and fee waivers, college by college.</p>
          </div>
          <label className="block w-full sm:w-72">
            <span className="sr-only">Find a college</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a college, e.g. IIM Indore"
                   className="w-full rounded-md border border-rule bg-card px-3 py-2 text-[15px] text-ink placeholder:text-muted focus:border-accent focus:outline-none" />
          </label>
        </div>
        {colleges.map((g) => g.items.length > 0 && (
          <div key={g.group} className="mt-8">
            <h3 className="text-[20px] text-ink">{g.group}</h3>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {g.items.map((c) => (
                <Card key={c.name} title={c.name} links={c.links}>
                  <Field label="What's available"><ul className="list-disc space-y-1 pl-4">{c.aid.map((a) => <li key={a}><Md text={a} /></li>)}</ul></Field>
                  <Field label="Amount and who qualifies"><ul className="list-disc space-y-1 pl-4">{c.detail.map((a) => <li key={a}><Md text={a} /></li>)}</ul></Field>
                  <Field label="When"><Md text={c.when} /></Field>
                </Card>
              ))}
            </ul>
          </div>
        ))}
        {colleges.every((g) => g.items.length === 0) && <p className="mt-6 text-ink-soft">No college matches "{q}".</p>}
      </section>

      {/* Private */}
      <section id="private" aria-labelledby="private-h" className="mt-16 scroll-mt-32">
        <h2 id="private-h" className="text-[28px] text-ink">Corporate and foundation scholarships</h2>
        <p className="mt-1 max-w-3xl text-[15px] text-ink-soft">Funded by companies, banks and trusts. Some you apply for online; the most prestigious need your college to nominate you.</p>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {d.private.map((s) => (
            <Card key={s.name} title={s.name} links={s.links}>
              <Field label="Amount"><Md text={s.amount} /></Field>
              <Field label="Colleges"><Md text={s.schools} /></Field>
              <Field label="Who qualifies"><Md text={s.eligibility} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="When"><Md text={s.timeline} /></Field>
                <Field label="How to apply"><Md text={s.apply} /></Field>
              </div>
            </Card>
          ))}
        </ul>
        <div className="mt-6 max-w-3xl rounded-[5px] border border-rule bg-card px-5 py-4 text-[14.5px] leading-relaxed text-ink-soft">
          <p className="font-bold text-ink">Often mentioned, but not for MBAs in India</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">{d.private_not_for_mba.map((t) => <li key={t}><Md text={t} /></li>)}</ul>
        </div>
      </section>

      {/* Central */}
      <section id="central" aria-labelledby="central-h" className="mt-16 scroll-mt-32">
        <h2 id="central-h" className="text-[28px] text-ink">Central government schemes</h2>
        <p className="mt-1 text-[15px] text-ink-soft">Most go through the <a href="https://scholarships.gov.in" target="_blank" rel="noopener noreferrer">National Scholarship Portal ↗</a>.</p>
        <div className="mt-5 max-w-3xl rounded-[5px] border border-rule bg-card px-5 py-4 text-[14.5px] leading-relaxed text-ink-soft">
          <p className="font-bold text-ink">Do these first on the National Scholarship Portal</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">{d.central_prereqs.map((t) => <li key={t}><Md text={t} /></li>)}</ol>
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {d.central.map((s) => (
            <Card key={s.name} title={s.name} links={s.links}>
              <Field label="Run by"><Md text={s.by} /></Field>
              <Field label="Who qualifies"><Md text={s.eligible} /></Field>
              <Field label="What you get"><Md text={s.benefits} /></Field>
              <Field label="Key rules"><Md text={s.rules} /></Field>
            </Card>
          ))}
        </ul>
      </section>

      {/* States */}
      <section id="states" aria-labelledby="states-h" className="mt-16 scroll-mt-32">
        <h2 id="states-h" className="text-[28px] text-ink">State government schemes</h2>
        <p className="mt-1 max-w-3xl text-[15px] text-ink-soft">{d.states_note}</p>
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {d.states.map((s) => (
            <Card key={s.name} title={s.name} links={s.links}>
              <Field label="Schemes"><Md text={s.schemes} /></Field>
              <Field label="Who qualifies"><Md text={s.eligible} /></Field>
              <Field label="What you get"><Md text={s.benefits} /></Field>
            </Card>
          ))}
        </ul>
      </section>

      {/* Calendar */}
      <section id="calendar" aria-labelledby="calendar-h" className="mt-16 scroll-mt-32">
        <h2 id="calendar-h" className="text-[28px] text-ink">When to apply</h2>
        <p className="mt-1 text-[15px] text-ink-soft">A typical two-year MBA cycle.</p>
        <ol className="mt-6 max-w-3xl border-l-2 border-accent/50 pl-6">
          {d.timeline.map((t) => (
            <li key={t.when} className="relative mb-6">
              <span aria-hidden className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-accent bg-paper" />
              <p className="font-serif text-[17px] font-bold text-ink">{t.when}</p>
              <ul className="mt-1 space-y-0.5 text-[14.5px] text-ink-soft">{t.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </li>
          ))}
        </ol>
      </section>

      {/* Documents and rules */}
      <section id="checklist" aria-labelledby="checklist-h" className="mt-16 scroll-mt-32">
        <h2 id="checklist-h" className="text-[28px] text-ink">Documents to keep ready, and rules that catch people out</h2>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-[5px] border border-rule bg-card px-5 py-4">
            <p className="font-bold text-ink">Keep these ready before you join</p>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-[14.5px] leading-relaxed text-ink-soft">{d.documents.map((t) => <li key={t}><Md text={t} /></li>)}</ol>
          </div>
          <div className="rounded-[5px] border border-rule bg-card px-5 py-4">
            <p className="font-bold text-ink">Four rules to know</p>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-[14.5px] leading-relaxed text-ink-soft">{d.rules.map((t) => <li key={t}><Md text={t} /></li>)}</ol>
          </div>
        </div>
      </section>

      <p className="mt-12 max-w-3xl text-[13.5px] leading-relaxed text-muted">
        Compiled from each scheme's and college's own pages, December 2026. Amounts, income limits and dates change every year, so
        confirm on the official page before you apply. Spotted something out of date? Tell us and we'll fix it.
      </p>
    </div>
  );
}
