import { useEffect, useMemo, useState } from "react";
import { useData, SECTION_NAMES } from "../lib/data.js";
import { Bar, DifficultyPill, Disclaimer, Loading, PageHeader, Pill, RichText } from "../components/ui.jsx";

const ORDER = ["VARC", "DILR", "QA"];
const DIFF = ["All", "Easy", "Medium", "Hard"];
const FMT = ["All", "MCQ", "TITA"];

export default function Paper({ path }) {
  const { data, error } = useData("questions", "blueprint");
  const requested = (path.split("/")[2] || "VARC").toUpperCase();
  const section = ORDER.includes(requested) ? requested : "VARC";
  const [difficulty, setDifficulty] = useState("All");
  const [format, setFormat] = useState("All");
  const [expand, setExpand] = useState({ open: false, v: 0 }); // broadcast expand/collapse-all

  useEffect(() => setExpand({ open: false, v: 0 }), [section]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data[0].filter(
      (q) => q.section === section && (difficulty === "All" || q.difficulty === difficulty) && (format === "All" || q.format === format),
    );
  }, [data, section, difficulty, format]);

  if (!data) return <Loading error={error} />;
  const [questions, bp] = data;
  const secBp = bp.sections.find((s) => s.section === section);
  const fmt = bp.format.find((f) => f.Section === section);
  const numbering = Object.fromEntries(questions.filter((q) => q.section === section).map((q, i) => [q.id, i + 1]));
  const ctx = { expand, numbering };

  return (
    <div>
      <PageHeader title="CAT 2026 forecast: 68 practice questions">
        We wrote these before CAT 2026, following the topic mix our model predicted from 42 past papers. The exam is over, so use them as
        practice for CAT 2027: open a question, try it, then reveal the answer and the worked solution.
      </PageHeader>
      <Disclaimer compact />

      <nav aria-label="Sections" className="sticky top-16 z-30 -mx-5 mt-10 border-b border-rule bg-paper/95 px-5 backdrop-blur sm:-mx-8 sm:px-8">
        <ul className="flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
          {ORDER.map((s) => {
            const n = questions.filter((q) => q.section === s).length;
            const active = s === section;
            return (
              <li key={s}>
                <a
                  href={`#/predicted-paper/${s}`}
                  aria-current={active ? "page" : undefined}
                  className={`-mb-px block whitespace-nowrap border-b-2 px-4 py-3 text-[15px] no-underline ${
                    active ? "border-accent font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink"
                  }`}
                >
                  {s} <span className="font-normal text-muted tnum">{n}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-10 grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-12">
        {/* Sidebar: summary, jump links, filters */}
        <aside className="space-y-6 lg:sticky lg:top-36 lg:space-y-8 lg:self-start">
          <div>
            <h2 className="text-[22px]">{section}</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{SECTION_NAMES[section]}</p>
            <p className="mt-3 text-[14px] text-muted">
              {secBp.total} questions
              {(() => { const qs = questions.filter((q) => q.section === section); const t = qs.filter((q) => q.format === "TITA").length; return <>, {qs.length - t} MCQ and {t} TITA</>; })()}
            </p>
          </div>

          <nav aria-label="Topics in this section">
            <p className="mb-2 text-[12px] font-semibold text-muted">Jump to</p>
            <ul className="flex flex-wrap gap-2 lg:block lg:space-y-1">
              {secBp.topics.map((t) => (
                <li key={t.code}>
                  <a href={`#/predicted-paper/${section}`} onClick={(e) => { e.preventDefault(); document.getElementById(`t-${t.code}`)?.scrollIntoView(); }}
                     className="flex justify-between gap-2 rounded-md border border-rule bg-card px-2.5 py-1 text-[13.5px] text-ink-soft no-underline hover:bg-accent-soft hover:text-ink lg:border-0 lg:bg-transparent lg:px-2 lg:text-[14px]">
                    <span>{t.topic}</span>
                    <span className="text-muted tnum">{t.predicted}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end lg:block lg:space-y-4">
            <Segmented label="Difficulty" options={DIFF} value={difficulty} onChange={setDifficulty} />
            <Segmented label="Format" options={FMT} value={format} onChange={setFormat} />
            <div className="flex gap-2 lg:mt-0">
              <button type="button" onClick={() => setExpand((e) => ({ open: true, v: e.v + 1 }))}
                      className="flex-1 rounded-md border border-rule bg-card px-3 py-1.5 text-[13px] text-ink-soft hover:border-accent hover:text-ink">
                Expand all
              </button>
              <button type="button" onClick={() => setExpand((e) => ({ open: false, v: e.v + 1 }))}
                      className="flex-1 rounded-md border border-rule bg-card px-3 py-1.5 text-[13px] text-ink-soft hover:border-accent hover:text-ink">
                Collapse all
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <CountTable secBp={secBp} />
          {filtered.length === 0 ? (
            <p className="mt-10 text-ink-soft">No questions match these filters.</p>
          ) : section === "VARC" ? (
            <VarcView secBp={secBp} qs={filtered} ctx={ctx} />
          ) : section === "DILR" ? (
            <DilrView secBp={secBp} qs={filtered} ctx={ctx} />
          ) : (
            <TopicView secBp={secBp} qs={filtered} ctx={ctx} />
          )}
        </div>
      </div>
    </div>
  );
}

function Segmented({ label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[12px] font-semibold text-muted">{label}</legend>
      <div className="flex rounded-md border border-rule bg-card p-0.5">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={value === o}
            onClick={() => onChange(o)}
            className={`flex-1 rounded px-2 py-1 text-[13px] ${value === o ? "bg-accent text-paper" : "text-ink-soft hover:text-ink"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function CountTable({ secBp }) {
  const max = Math.max(...secBp.topics.flatMap((t) => t.subtopics.map((s) => s.expected)), 1);
  return (
    <details className="group mb-12 rounded-[5px] border border-rule bg-card">
      <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-[15px] font-medium text-ink">
        Predicted question counts by topic
        <span aria-hidden className="text-accent transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="overflow-x-auto border-t border-rule">
        <table className="min-w-full text-[14px]">
          <thead className="text-left text-[12px]r text-muted">
            <tr>
              <th className="px-5 py-2.5 font-medium">Topic</th>
              <th className="px-3 py-2.5 text-right font-medium">Predicted</th>
              <th className="hidden w-40 px-3 py-2.5 font-medium sm:table-cell">Expected</th>
              <th className="px-3 py-2.5 text-right font-medium">Chance / slot</th>
              <th className="px-5 py-2.5 font-medium">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {secBp.topics.map((t) => (
              <TopicRows key={t.code} t={t} max={max} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-rule px-5 py-3 text-[12.5px] leading-relaxed text-muted">
        “Expected” is the model's average forecast; “Predicted” is the whole-number allocation used for this paper. A subtopic with 0 predicted questions can
        still appear: see its chance per slot.
      </p>
    </details>
  );
}

function TopicRows({ t, max }) {
  return (
    <>
      <tr className="border-t border-rule bg-paper/70 font-medium">
        <td className="px-5 py-2.5">{t.topic}</td>
        <td className="px-3 py-2.5 text-right tnum">{t.predicted}</td>
        <td className="hidden px-3 py-2.5 sm:table-cell"><span className="text-muted tnum">{t.expected}</span></td>
        <td className="px-3 py-2.5 text-right tnum">{Math.round(t.p_appear * 100)}%</td>
        <td className="px-5 py-2.5">{t.confidence}</td>
      </tr>
      {t.subtopics.map((s) => (
        <tr key={s.code} className="border-t border-rule-soft text-ink-soft">
          <td className="py-2 pl-9 pr-3">{s.subtopic}</td>
          <td className="px-3 py-2 text-right tnum">{s.predicted}</td>
          <td className="hidden px-3 py-2 sm:table-cell">
            <div className="flex items-center gap-2">
              <span className="w-9 text-right text-[12.5px] text-muted tnum">{s.expected}</span>
              <Bar value={s.expected} max={max} label={`${s.subtopic}: expected ${s.expected}`} />
            </div>
          </td>
          <td className="px-3 py-2 text-right tnum">{Math.round(s.p_appear * 100)}%</td>
          <td className="px-5 py-2">{s.confidence}</td>
        </tr>
      ))}
    </>
  );
}

function TopicView({ secBp, qs, ctx }) {
  const byCode = {};
  qs.forEach((q) => (byCode[q.code] ||= []).push(q));
  return (
    <div className="space-y-16">
      {secBp.topics.map((t) => {
        const subs = t.subtopics.filter((s) => (byCode[s.code] || []).length);
        if (!subs.length) return null;
        return (
          <section key={t.code} aria-labelledby={`t-${t.code}`}>
            <TopicHeading id={`t-${t.code}`} title={t.topic} count={t.predicted} />
            <div className="space-y-10">
              {subs.map((s) => (
                <div key={s.code}>
                  <h4 className="mb-3 flex items-baseline gap-2 font-sans text-[14px] font-semibold text-ink">
                    {s.subtopic}
                    <span className="font-normal text-muted">({s.predicted} predicted, {Math.round(s.p_appear * 100)}% chance)</span>
                  </h4>
                  <div className="space-y-3">
                    {byCode[s.code].map((q) => <QuestionCard key={q.id} q={q} ctx={ctx} />)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function VarcView({ secBp, qs, ctx }) {
  const rc = secBp.topics.find((t) => t.code === "RC");
  const va = secBp.topics.find((t) => t.code === "VA");
  const passages = [];
  qs.filter((q) => q.topic === "Reading Comprehension").forEach((q) => {
    let p = passages.find((x) => x.set_id === q.set_id);
    if (!p) passages.push((p = { set_id: q.set_id, subtopic: q.subtopic, text: q.set_context, qs: [] }));
    p.qs.push(q);
  });
  const vaQs = qs.filter((q) => q.topic === "Verbal Ability");
  return (
    <div className="space-y-16">
      {passages.length > 0 && (
        <section aria-labelledby="t-RC">
          <TopicHeading id="t-RC" title="Reading Comprehension" count={rc.predicted} />
          <div className="space-y-12">
            {passages.map((p) => (
              <div key={p.set_id}>
                <h4 className="mb-3 font-sans text-[14px] font-semibold text-ink">
                  Passage {p.set_id.replace("RC", "")} <span className="font-normal text-muted">: {p.subtopic.replace("RC - ", "")}</span>
                </h4>
                <details className="group mb-4 rounded-[5px] border border-rule bg-card">
                  <summary className="flex cursor-pointer items-center justify-between px-5 py-3.5 text-[15px] font-medium text-accent">
                    Read the passage
                    <span aria-hidden className="transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <div className="border-t border-rule px-5 py-6 sm:px-8">
                    <RichText text={p.text} className="mx-auto max-w-[65ch] font-serif text-[17.5px] leading-[1.75] text-ink" />
                  </div>
                </details>
                <div className="space-y-3">
                  {p.qs.map((q) => <QuestionCard key={q.id} q={q} ctx={ctx} hideContext />)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {vaQs.length > 0 && <TopicView secBp={{ topics: [va] }} qs={vaQs} ctx={ctx} />}
    </div>
  );
}

// Short names for the set types a DILR set combines (from set_architecture, e.g. "CHART_DI+CASELET_DI").
const SET_TYPE = {
  TABLE_DI: "Table", CHART_DI: "Chart", CASELET_DI: "Caselet", DISTRIBUTION: "Distribution / matching",
  SCHEDULING: "Scheduling", ARRANGE: "Arrangement", NUMBER_PUZZLE: "Number grid", LOGICAL_DEDUCTION: "Logical deduction",
  GAMES_TOURN: "Tournament", ROUTES_NETWORK: "Routes", VENN_SETS: "Venn / sets",
};

// As in the exam: each DILR set gives one shared setting, followed by its 3-6 questions.
function DilrView({ secBp, qs, ctx }) {
  const sets = [];
  qs.forEach((q) => {
    let s = sets.find((x) => x.set_id === q.set_id);
    if (!s) sets.push((s = { set_id: q.set_id, topic: q.topic, arch: q.set_architecture || q.code, text: q.set_context, qs: [] }));
    s.qs.push(q);
  });
  return (
    <div className="space-y-16">
      {secBp.topics.map((t) => {
        const mine = sets.filter((s) => s.topic === t.topic);
        if (!mine.length) return null;
        return (
          <section key={t.code} aria-labelledby={`t-${t.code}`}>
            <TopicHeading id={`t-${t.code}`} title={t.topic} count={t.predicted} />
            <div className="space-y-12">
              {mine.map((s) => {
                const nums = s.qs.map((q) => ctx.numbering[q.id]);
                const type = s.arch.split("+").map((c) => SET_TYPE[c] || c).join(" + ");
                return (
                  <div key={s.set_id}>
                    <h4 className="mb-3 font-sans text-[14px] font-semibold text-ink">
                      Set {s.set_id.replace("S", "")} <span className="font-normal text-muted">: {type}, questions {Math.min(...nums)}–{Math.max(...nums)}</span>
                    </h4>
                    <details className="group mb-4 rounded-[5px] border border-rule bg-card" open>
                      <summary className="flex cursor-pointer items-center justify-between px-5 py-3.5 text-[15px] font-medium text-accent">
                        Read the set: common information for the next {s.qs.length} questions
                        <span aria-hidden className="transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <div className="border-t border-rule px-5 py-6 text-[15.5px] leading-relaxed text-ink sm:px-8">
                        <RichText text={s.text} />
                      </div>
                    </details>
                    <div className="space-y-3">
                      {s.qs.map((q) => <QuestionCard key={q.id} q={q} ctx={ctx} hideContext />)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function TopicHeading({ id, title, count }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-rule pb-3">
      <h3 id={id} className="text-[24px]">{title}</h3>
      <span className="shrink-0 text-sm text-muted tnum">{count} predicted</span>
    </div>
  );
}

function answerIndex(q) {
  if (q.format !== "MCQ") return null;
  const m = /^(\d)\s*\(/.exec(q.answer);
  return m ? Number(m[1]) - 1 : null;
}

function QuestionCard({ q, ctx, hideContext = false }) {
  const [open, setOpen] = useState(false);
  const [reveal, setReveal] = useState(false);
  useEffect(() => { if (ctx.expand.v) setOpen(ctx.expand.open); }, [ctx.expand]);
  const ai = answerIndex(q);
  const firstLine = q.question.split("\n")[0];
  const preview = firstLine.length > 150 ? firstLine.slice(0, 147) + "…" : firstLine;
  const n = ctx.numbering[q.id];

  return (
    <article className={`rounded-[5px] border bg-card transition-colors ${open ? "border-accent/40" : "border-rule hover:border-accent/40"}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
              className="flex w-full items-start gap-4 px-5 py-4 text-left">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent tnum">
          {n}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[15.5px] leading-relaxed text-ink ${open ? "" : "line-clamp-2"}`}>{preview}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <Pill>{q.format}</Pill>
            <DifficultyPill level={q.difficulty} />
            <span className="font-mono text-[11.5px] text-muted">{q.id}</span>
          </span>
        </span>
        <span aria-hidden className={`mt-1 shrink-0 text-lg leading-none text-accent transition-transform ${open ? "rotate-45" : ""}`}>+</span>
      </button>

      {open && (
        <div className="border-t border-rule px-5 pb-6 pt-5 sm:pl-16">
          {!hideContext && q.set_context && (
            <details className="group mb-5 rounded-lg border border-rule bg-paper" open>
              <summary className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-[14px] font-medium text-accent">
                Set information ({q.set_id})
                <span aria-hidden className="transition-transform group-open:rotate-45">+</span>
              </summary>
              <div className="border-t border-rule px-4 py-4 text-[15px] leading-relaxed">
                <RichText text={q.set_context} />
              </div>
            </details>
          )}

          <RichText text={q.question} className="text-[16px] leading-relaxed text-ink" />

          {q.options?.length > 0 ? (
            <ol className="mt-5 space-y-2">
              {q.options.map((o, i) => {
                const correct = reveal && i === ai;
                return (
                  <li key={i} className={`flex gap-3 rounded-lg border px-4 py-2.5 text-[15px] ${correct ? "border-good/50 bg-good-soft" : "border-rule"}`}>
                    <span className="font-medium text-muted tnum">{i + 1}.</span>
                    <span className="flex-1">{o}</span>
                    {correct && <span className="text-[13px] font-semibold text-good">✓ Correct</span>}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-5 rounded-lg border border-dashed border-rule px-4 py-3 text-[14px] text-muted">
              Type-in-the-answer (TITA): no options, and no negative marking.
            </p>
          )}

          <button type="button" onClick={() => setReveal((r) => !r)} aria-expanded={reveal}
                  className={`mt-5 rounded-md px-4 py-2 text-[14px] font-medium ${reveal ? "border border-rule bg-card text-ink-soft" : "bg-accent text-paper hover:bg-accent-strong"}`}>
            {reveal ? "Hide answer" : "Reveal answer & solution"}
          </button>

          {reveal && (
            <div className="mt-5 space-y-5 rounded-lg bg-paper p-5">
              <p className="text-[15px]">
                <span className="text-[12px] font-semibold text-muted">Answer</span>
                <br />
                <strong className="font-serif text-[20px] font-semibold text-ink">{q.answer}</strong>
              </p>
              <div>
                <p className="mb-1 text-[12px] font-semibold text-muted">Solution</p>
                <RichText text={q.solution} className="text-[15px] leading-relaxed text-ink" />
              </div>
              <dl className="grid gap-3 border-t border-rule pt-4 text-[13.5px] text-ink-soft sm:grid-cols-2">
                <div><dt className="text-muted">Question pattern</dt><dd>{q.archetype}</dd></div>
                <div><dt className="text-muted">Prediction confidence</dt><dd>{q.prediction_confidence}</dd></div>
                <div className="sm:col-span-2"><dt className="text-muted">Why this topic</dt><dd>{q.prediction_rationale}</dd></div>
              </dl>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
