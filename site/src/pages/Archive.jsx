import { useData } from "../lib/data.js";
import Signup from "../components/Signup.jsx";
import { Loading, PageHeader } from "../components/ui.jsx";

export default function Archive() {
  const { data, error } = useData("papers");
  if (!data) return <Loading error={error} />;
  const [{ papers, missing_years, note }] = data;
  const years = [...new Set(papers.map((p) => p.year))];
  const base = import.meta.env.BASE_URL;
  const jump = (y) => document.getElementById(`y-${y}`)?.scrollIntoView();

  return (
    <div>
      <PageHeader kicker="Previous year papers" title="CAT question paper library">
        {papers.length} papers from {years.length} exam years ({Math.min(...years)}–{Math.max(...years)}), year-wise and slot-wise. These are the exact files
        analysed for the forecast.
      </PageHeader>

      <div className="mb-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-accent/20 bg-accent-soft px-5 py-4 text-[14.5px] leading-relaxed">
          <p className="font-semibold text-accent-strong">Answer keys &amp; solutions</p>
          <p className="mt-1 text-ink">{note} Each paper is therefore marked “Not available”; none have been made up.</p>
        </div>
        <div className="rounded-xl border border-rule bg-card px-5 py-4 text-[14.5px] leading-relaxed">
          <p className="font-semibold">Not in the collection</p>
          <p className="mt-1 text-ink-soft">{missing_years.join(", ")}</p>
        </div>
      </div>

      <nav aria-label="Years" className="mb-10">
        <ul className="flex flex-wrap gap-2">
          {years.map((y) => (
            <li key={y}>
              <button type="button" onClick={() => jump(y)}
                      className="rounded-md border border-rule bg-card px-3 py-1 text-[13.5px] text-ink-soft tnum hover:border-accent hover:text-ink">
                {y}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="divide-y divide-rule border-y border-rule">
        {years.map((y) => (
          <section key={y} id={`y-${y}`} className="grid gap-4 py-8 sm:grid-cols-[7rem_1fr]" aria-labelledby={`yh-${y}`}>
            <h2 id={`yh-${y}`} className="text-[28px] text-ink tnum">{y}</h2>
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {papers.filter((p) => p.year === y).map((p) => (
                <li key={p.file} className="flex flex-col rounded-xl border border-rule bg-card p-5">
                  <p className="font-serif text-[18px] font-semibold">{p.label}</p>
                  <p className="mt-1 text-[13.5px] text-ink-soft">
                    {p.questions ? `${p.questions} questions` : ""} · {p.pages} pages · {p.size_mb} MB
                  </p>
                  {p.sections && (
                    <p className="mt-1 text-[13px] text-muted tnum">VARC {p.sections.VARC} · DILR {p.sections.DILR} · QA {p.sections.QA}</p>
                  )}
                  <p className="mt-3 text-[13px] text-muted">Answer key: Not available · Solutions: Not available</p>
                  <div className="mt-4 flex gap-2">
                    <a href={`${base}${p.file}`} target="_blank" rel="noopener"
                       className="rounded-md bg-accent px-3.5 py-1.5 text-[13.5px] font-medium text-paper no-underline hover:bg-accent-strong">
                      View PDF
                    </a>
                    <a href={`${base}${p.file}`} download
                       className="rounded-md border border-rule px-3.5 py-1.5 text-[13.5px] text-ink-soft no-underline hover:border-accent hover:text-ink">
                      Download
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-6 text-[13.5px] leading-relaxed text-muted">
        Question counts for papers before 2017 come from our parser and may differ slightly from the printed papers, which mixed formats such as data sufficiency.
      </p>
      <Signup page="previous-papers" className="mt-12" />
    </div>
  );
}
