import { useMemo, useState } from "react";
import { Chat } from "../components/Tara.jsx";
import { useData } from "../lib/data.js";
import { Loading, Pill } from "../components/ui.jsx";

const IV_CHAT = [
  { who: "tara", mood: "worried", text: "One year at a job. What if they ask why I'd leave?" },
  { who: "kit", mood: "calm", text: "They often do. Here are 107 real interviews, with every question the panel asked." },
];

const AREA = {
  academics: "Academics", "work-ex": "Work experience", "why-mba": "Why MBA", "career-goals": "Career goals",
  "hometown-state": "Hometown", "hobbies-extracurricular": "Hobbies", "current-affairs": "Current affairs",
  "general-awareness": "General awareness", "situational-ethics": "Situational / ethics", stress: "Stress",
  technical: "Technical", "about-college": "About the college", other: "Other",
};
const TONE = { friendly: ["Friendly panel", "good"], neutral: ["Neutral panel", "plain"], stress: ["Stress interview", "warn"] };
const PROFILES = [["all", "Everyone"], ["fresher", "Freshers"], ["workex", "With work experience"]];

export default function Interviews({ path }) {
  const { data, error } = useData("interviews");
  const fromHash = decodeURIComponent((path || "").split("/")[2] || "");
  const [college, setCollege] = useState(fromHash || null);
  const [who, setWho] = useState("all");
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    return data[0].experiences.filter((x) =>
      (!college || x.college === college) &&
      (who === "all" || (who === "fresher" ? x.fresher : x.work_ex)) &&
      (!needle || [x.profile, x.summary, x.wat_or_gd_topic, ...x.questions.map((y) => y.q)].join(" ").toLowerCase().includes(needle)));
  }, [data, college, who, q]);

  if (!data) return <Loading error={error} />;
  const { groups, experiences } = data[0];
  const count = (c) => experiences.filter((x) => x.college === c).length;
  const pick = (c) => {
    setCollege(c);
    window.history.replaceState(null, "", c ? `/interviews/${encodeURIComponent(c)}` : "/interviews");
    document.getElementById("iv-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      <header className="mb-8 max-w-3xl">
        <h1 className="text-[34px] text-ink sm:text-[44px]">Interview experiences</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
          {experiences.length} real personal-interview experiences from IIMs, IIT B-schools, FMS and more, sorted by college.
          See who was on the panel, every question they asked, and how it went.
        </p>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          Compiled from accounts candidates shared publicly, rewritten in our own words, with names and personal details removed.
          Questions are paraphrased and may be shortened.
        </p>
      </header>
      <Chat lines={IV_CHAT} className="mb-8 max-w-xl" />

      <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:items-start">
        <nav aria-label="Colleges" className="hidden rounded-[5px] border border-rule bg-card p-4 lg:block lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <button type="button" onClick={() => pick(null)} aria-pressed={!college}
                  className={`mb-3 flex w-full justify-between rounded-md px-2.5 py-1.5 text-left text-[14px] ${!college ? "bg-accent-soft font-medium text-ink" : "text-ink-soft hover:text-ink"}`}>
            <span>All colleges</span><span className="tnum text-muted">{experiences.length}</span>
          </button>
          {groups.map((g) => (
            <div key={g.group} className="mb-3">
              <p className="mb-1 px-2.5 text-[11.5px] font-semibold text-muted">{g.group}</p>
              <ul>
                {g.colleges.map((c) => (
                  <li key={c}>
                    <button type="button" onClick={() => pick(c)} aria-pressed={college === c}
                            className={`flex w-full justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[14px] ${college === c ? "bg-accent-soft font-medium text-ink" : "text-ink-soft hover:text-ink"}`}>
                      <span>{c}</span><span className="tnum text-muted">{count(c)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <section id="iv-list" aria-label="Experiences" className="min-w-0 scroll-mt-20">
          <label htmlFor="college-pick" className="mb-3 block lg:hidden">
            <span className="block text-[13px] font-bold text-ink">College</span>
            <select id="college-pick" name="college" value={college || ""} onChange={(e) => pick(e.target.value || null)}
                    className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2.5 text-[15px] text-ink focus:border-accent focus:outline-none">
              <option value="">All colleges ({experiences.length})</option>
              {groups.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.colleges.map((c) => <option key={c} value={c}>{c} ({count(c)})</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="mr-auto text-[24px] text-ink">{college || "All colleges"} <span className="text-[15px] font-normal text-muted tnum">({list.length})</span></h2>
            <div className="flex rounded-md border border-rule p-0.5">
              {PROFILES.map(([k, l]) => (
                <button key={k} type="button" onClick={() => setWho(k)} aria-pressed={who === k}
                        className={`rounded px-2.5 py-1 text-[13px] ${who === k ? "bg-accent-soft font-medium text-ink" : "text-ink-soft hover:text-ink"}`}>{l}</button>
              ))}
            </div>
            <input id="iv-search" name="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions, e.g. mechanical, RBI"
                   aria-label="Search questions"
                   className="w-full rounded-md border border-rule bg-paper px-3 py-1.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none sm:w-64" />
          </div>
          <ul className="space-y-3">
            {list.map((x) => <Experience key={x.id} x={x} showCollege={!college} />)}
          </ul>
          {!list.length && <p className="py-10 text-center text-muted">No experiences match.</p>}
        </section>
      </div>
    </div>
  );
}

function Experience({ x, showCollege }) {
  const [open, setOpen] = useState(false);
  const [tone, toneKind] = TONE[x.tone] || [];
  const meta = [x.season ? `${x.season}${x.season_estimated ? " (approx.)" : ""}` : "Year not stated",
                x.rounds?.length ? x.rounds.join(" + ") : null, x.panel, x.duration_min ? `about ${x.duration_min} min` : null].filter(Boolean);
  return (
    <li className={`rounded-[5px] border bg-card ${open ? "border-accent/50" : "border-rule"}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full px-5 py-4 text-left">
        <span className="flex flex-wrap items-center gap-2">
          {showCollege && <span className="text-[13px] font-semibold text-accent">{x.college}</span>}
          {tone && <Pill tone={toneKind}>{tone}</Pill>}
          {x.outcome && <Pill tone={x.outcome === "converted" ? "good" : "plain"}>{x.outcome === "converted" ? "Converted" : x.outcome === "waitlisted" ? "Waitlisted" : "Not converted"}</Pill>}
          <span className="ml-auto text-[12.5px] text-muted">{x.questions.length} questions {open ? "▲" : "▼"}</span>
        </span>
        <span className="mt-1.5 block text-[15.5px] font-medium text-ink">{x.profile}</span>
        <span className="mt-0.5 block text-[12.5px] text-muted">{meta.join(", ")}</span>
        {!open && <span className="mt-2 block text-[14px] leading-relaxed text-ink-soft">{x.summary}</span>}
      </button>
      {open && (
        <div className="border-t border-rule px-5 pb-5 pt-4">
          <p className="text-[14.5px] leading-relaxed text-ink-soft"><span className="font-semibold text-ink">How it went: </span>{x.summary}</p>
          {x.wat_or_gd_topic && <p className="mt-2 text-[14px] text-ink-soft"><span className="font-semibold text-ink">WAT / GD topic: </span>{x.wat_or_gd_topic}</p>}
          <h3 className="mb-2 mt-4 text-[12px] font-semibold text-muted">The interview</h3>
          <ol className="space-y-2">
            {x.questions.map((y, i) => (
              <li key={i} className="grid grid-cols-[auto_1fr] gap-3 rounded-md bg-paper/60 px-3 py-2">
                <span className="pt-0.5 text-[12px] font-semibold text-accent tnum">P{i + 1}</span>
                <span>
                  <span className="block text-[14.5px] text-ink">{y.q}</span>
                  <span className="text-[11.5px] text-muted">{AREA[y.area] || "Other"}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[12px] text-muted">P = panel question, in the order the candidate reported. Prepare your own answer before reading anyone else's.</p>
        </div>
      )}
    </li>
  );
}
