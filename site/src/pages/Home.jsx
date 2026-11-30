import { useData } from "../lib/data.js";
import Signup from "../components/Signup.jsx";
import { Bar, CONTACT_EMAIL, Disclaimer, Loading, SectionTitle } from "../components/ui.jsx";

// Short, factual descriptions of each DILR set type (from the project's DILR taxonomy).
const DILR_NOTES = {
  TABLE_DI: "A data table, often with missing cells to fill in before answering.",
  CASELET_DI: "A paragraph of numerical facts with no chart; you build the table yourself.",
  CHART_DI: "Bar, line, scatter or radar charts, sometimes with extra conditions.",
  DISTRIBUTION: "Matching people to items, roles or groups under conditions.",
  LOGICAL_DEDUCTION: "Rule-based puzzles: selections, conditions, what must be true.",
  NUMBER_PUZZLE: "Grids and number placements with sums or ordering rules.",
  ROUTES_NETWORK: "Maps and networks: shortest paths, connections, travel.",
  SCHEDULING: "Timelines and slots: who does what, and when.",
  GAMES_TOURN: "Tournaments and games: points tables, rounds, results.",
  VENN_SETS: "Overlapping groups, solved with set diagrams.",
  ARRANGE: "Seating or ordering in a line, circle or grid.",
};

// Group questions of the predicted paper by a key, keeping first-seen order.
function countBy(qs, keyFn) {
  const m = new Map();
  qs.forEach((q) => {
    const k = keyFn(q);
    const e = m.get(k) || { ...q, n: 0 };
    e.n += 1;
    m.set(k, e);
  });
  return [...m.values()];
}

export default function Home() {
  const { data, error } = useData("summary", "questions");
  if (!data) return <Loading error={error} />;
  const [s, questions] = data;

  const passages = countBy(questions.filter((q) => q.topic === "Reading Comprehension"), (q) => q.set_id);
  // DILR: one entry per set (each set shares one setting and one set type), in paper order.
  const sets = countBy(questions.filter((q) => q.section === "DILR"), (q) => q.set_id);
  // QA: topics with their subtopics, largest first.
  const qaQs = questions.filter((q) => q.section === "QA");
  const qa = countBy(qaQs, (q) => q.topic)
    .map((t) => ({ ...t, subs: [...new Set(qaQs.filter((q) => q.topic === t.topic).map((q) => q.subtopic))] }))
    .sort((x, y) => y.n - x.n);
  const sum = (a) => a.reduce((t, x) => t + x.n, 0);

  return (
    <div>
      <section className="board-grid -mx-5 mb-10 border-y border-rule px-5 py-14 sm:-mx-8 sm:px-8 sm:py-20 lg:mx-0 lg:rounded-[5px] lg:border lg:px-14">
        <p className="mb-6 text-[15px] text-muted">Independent forecast, updated {s.generated}</p>
        <h1 className="max-w-[15ch] text-[46px] text-heading sm:text-[72px] lg:text-[88px]">
          The CAT 2026 paper, predicted from {s.historical_papers} past papers.
        </h1>
        <p className="mt-8 max-w-[60ch] text-[18px] leading-relaxed text-ink-soft">
          We analysed {s.historical_papers} CAT papers ({s.year_range[0]}–{s.year_range[1]}), tested forecasting models against past exams, and wrote{" "}
          {s.total_questions} original questions that follow the predicted topic mix, each with a worked solution.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a href="#/predicted-paper" className="rounded-md bg-accent px-6 py-3 text-[16px] font-bold text-paper no-underline hover:bg-accent-strong">
            Open the predicted paper
          </a>
          <a href="#/previous-papers" className="rounded-md border border-rule bg-paper/60 px-6 py-3 text-[16px] font-bold text-ink no-underline hover:border-accent">
            Download past papers
          </a>
        </div>
      </section>

      <Signup page="home" className="mb-10" />

      <Disclaimer />

      <section aria-labelledby="expect-h" className="mt-16">
        <SectionTitle id="expect-h">What's in the predicted paper</SectionTitle>
        <p className="-mt-2 mb-8 max-w-3xl text-[15px] leading-relaxed text-ink-soft">
          The reading passages, DILR sets and QA topics in the predicted paper, chosen from the forecast.
        </p>

        <div className="grid gap-5 lg:grid-cols-3">
          <Panel kicker="VARC" title="Reading passages" note={`${passages.length} passages, ${sum(passages)} questions`}>
            <ul className="space-y-3">
              {passages.map((p, i) => (
                <li key={p.set_id}>
                  <a href="#/predicted-paper/VARC"
                     className="flex items-center justify-between gap-3 rounded-lg border border-rule px-4 py-3 no-underline transition-colors hover:border-accent">
                    <span>
                      <span className="block text-[12px] text-muted">Passage {i + 1}</span>
                      <span className="block text-[15px] font-medium text-ink">{p.subtopic.replace("RC - ", "")}</span>
                    </span>
                    <span className="shrink-0 text-[13px] text-muted tnum">{p.n} q</span>
                  </a>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel kicker="DILR" title="DILR sets" note={`${sets.length} sets, ${sum(sets)} questions; each set shares one setting`}>
            <ul className="space-y-3">
              {sets.map((t, i) => (
                <li key={t.set_id}>
                  <a href="#/predicted-paper/DILR"
                     className="block rounded-lg border border-rule px-4 py-3 no-underline transition-colors hover:border-accent">
                    <span className="flex items-center justify-between gap-3">
                      <span>
                        <span className="block text-[12px] text-muted">Set {i + 1} ({t.topic === "Data Interpretation" ? "DI" : "LR"})</span>
                        <span className="block text-[15px] font-medium text-ink">{t.subtopic.replace(/^(DI|LR) - /, "")}</span>
                      </span>
                      <span className="shrink-0 text-[13px] text-muted tnum">{t.n} q</span>
                    </span>
                    <span className="mt-1 block text-[12.5px] leading-snug text-muted">{DILR_NOTES[t.code]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel kicker="QA" title="Quantitative Ability" note={`${sum(qa)} questions across ${qa.length} areas`}>
            <ul className="space-y-4">
              {qa.map((t) => (
                <li key={t.topic} className="text-[14px]">
                  <div className="mb-1 flex justify-between gap-3">
                    <span className="text-ink">{t.topic}</span>
                    <span className="shrink-0 font-medium text-ink tnum">{t.n} q</span>
                  </div>
                  <Bar value={t.n} max={qa[0].n} label={`${t.topic}: ${t.n} questions`} />
                  <p className="mt-1 text-[12.5px] leading-snug text-muted">{t.subs.join(", ")}</p>
                </li>
              ))}
            </ul>
            <a href="#/predicted-paper/QA" className="mt-5 inline-block text-[14px] font-medium">Open the QA questions</a>
          </Panel>
        </div>
      </section>

      <section className="mt-16 grid gap-5 md:grid-cols-2">
        <LinkCard href="#/previous-papers" title="Previous papers" text={`Year- and slot-wise library of all ${s.historical_papers} papers used in the study.`} />
        <LinkCard href={`mailto:${CONTACT_EMAIL}?subject=CAT%202026%20Predicted%20Paper%20-%20Suggestion`} title="Suggestions & feedback"
                  text={`Spotted an error or have an idea? Write to ${CONTACT_EMAIL}.`} />
      </section>
    </div>
  );
}

function Panel({ kicker, title, note, children }) {
  return (
    <div className="flex flex-col rounded-[5px] border border-rule bg-card p-6">
      <p className="text-[12px] font-semibold text-accent">{kicker}</p>
      <h3 className="mt-1 text-xl text-ink">{title}</h3>
      <p className="mt-1 mb-5 text-[13px] text-muted">{note}</p>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function LinkCard({ href, title, text }) {
  return (
    <a href={href} className="group block rounded-[5px] border border-rule bg-card p-6 no-underline transition-colors hover:border-accent">
      <h3 className="text-lg text-ink">
        {title}
      </h3>
      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{text}</p>
    </a>
  );
}
