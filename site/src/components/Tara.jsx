import { useEffect, useId, useRef, useState } from "react";

// Tara and Kit, the faces of Beyond CAT (see the Beyond CAT Brand Story Bible).
// Tara is the visitor's mirror, not an expert: 23, an engineer from Meerut, one year into her first job, self-prepared
// for CAT 2026 and unsure an MBA is right for her. Kit is her small orange robot sidekick who knows the data: deadpan,
// kind, never smug. Tara asks; Kit answers with what the rules and numbers say. Tara is fictional and never claims real
// results; her profile is the example profile used across the tools.
export const TARA_PROFILE = {
  category: "general", gender: "female", pwd: false, p10: "90", p12: "80", gradMode: "pct", pGrad: "80",
  discipline: "Engineering & Technology", maths: true, weMonths: "12", masters: false, profQual: false, ini: false,
};
export const TARA_STATS = [
  ["Age", "23 · Meerut"], ["Work", "BTech engineer, 1 year, still working"], ["10th · 12th · Degree", "90 · 80 · 80"],
  ["Category", "General"], ["Coaching", "None. Nights and weekends"], ["Special skill", "Overthinking"],
];

const BLINKS = new Set(["calm", "happy", "thinking"]); // moods that have a closed-eye frame
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Tara's face in one of five moods: calm, happy, worried, surprised, thinking. Blinks every few seconds.
export function TaraAvatar({ mood = "calm", size = 44, className = "" }) {
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden rounded-full ring-2 ring-accent/40 ${className}`} style={{ width: size, height: size }}>
      <img src={`/tara/tara-avatar-${mood}.webp`} alt="" width={size} height={size} className="absolute inset-0 h-full w-full" />
      {BLINKS.has(mood) && <img src={`/tara/tara-avatar-${mood}-blink.webp`} alt="" width={size} height={size} className="tara-blink absolute inset-0 h-full w-full" />}
    </span>
  );
}

// Full figure. Outfits follow the bible: office wear on workdays, hoodie for late-night prep.
export function TaraFigure({ outfit = "office", mood = "calm", height = 420, className = "" }) {
  const m = outfit === "hoodie" && !["calm", "happy"].includes(mood) ? "calm" : mood;
  const src = (blink) => `/tara/tara-${outfit}-${m}${blink ? "-blink" : ""}.webp`;
  return (
    <span className={`relative inline-block ${className}`} style={{ height }}>
      <img src={src(false)} alt="Tara" width={Math.round(height * 0.32)} height={height} style={{ height, width: "auto" }}
           className="drop-shadow-[0_18px_24px_rgba(0,0,0,0.35)]" decoding="async" />
      {BLINKS.has(m) && <img src={src(true)} alt="" aria-hidden style={{ height, width: "auto" }} className="tara-blink absolute inset-0" decoding="async" />}
    </span>
  );
}

// Kit: an original small orange robot. Moods: calm, happy, wink, thinking. Blinks; antenna light pulses.
export function Kit({ mood = "calm", size = 56, className = "" }) {
  const eye = "#9fe3c3";
  const u = useId().replace(/[^a-zA-Z0-9]/g, ""); // own gradient ids: a hidden copy of Kit must not take the others' colours with it
  const eyes = {
    calm: <g className="kit-eyes"><rect x="42" y="53" width="11" height="19" rx="5.5" fill={eye} /><rect x="67" y="53" width="11" height="19" rx="5.5" fill={eye} /></g>,
    happy: <g fill="none" stroke={eye} strokeWidth="5" strokeLinecap="round"><path d="M41 66 q6 -10 12 0" /><path d="M66 66 q6 -10 12 0" /></g>,
    wink: <g><rect x="42" y="53" width="11" height="19" rx="5.5" fill={eye} className="kit-eyes" /><path d="M66 63 h12" stroke={eye} strokeWidth="5" strokeLinecap="round" /></g>,
    thinking: <g className="kit-eyes"><rect x="45" y="51" width="10" height="14" rx="5" fill={eye} /><rect x="69" y="51" width="10" height="14" rx="5" fill={eye} /><path d="M66 46 l12 -3" stroke={eye} strokeWidth="3.5" strokeLinecap="round" /></g>,
  }[mood] || null;
  return (
    <svg viewBox="0 0 120 140" width={size} height={size * 140 / 120} className={`kit shrink-0 overflow-visible ${className}`} role="img" aria-label="Kit, Tara's robot sidekick">
      <defs>
        <radialGradient id={`kit-body-${u}`} cx="35%" cy="25%" r="85%"><stop offset="0" stopColor="#ffc46b" /><stop offset=".55" stopColor="#f39a2e" /><stop offset="1" stopColor="#c9600f" /></radialGradient>
        <radialGradient id={`kit-belly-${u}`} cx="40%" cy="30%" r="80%"><stop offset="0" stopColor="#ffb655" /><stop offset="1" stopColor="#c9600f" /></radialGradient>
        <linearGradient id={`kit-visor-${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24305a" /><stop offset="1" stopColor="#0d1226" /></linearGradient>
        <radialGradient id={`kit-bulb-${u}`}><stop offset="0" stopColor="#fff3c4" /><stop offset="1" stopColor="#f5a524" /></radialGradient>
        <radialGradient id={`kit-ear-${u}`} cx="35%" cy="30%"><stop offset="0" stopColor="#f08a2a" /><stop offset="1" stopColor="#a84d0b" /></radialGradient>
        <filter id={`kit-glow-${u}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <ellipse cx="60" cy="134" rx="26" ry="4" fill="#000" opacity=".25" />
      <line x1="60" y1="24" x2="60" y2="9" stroke="#c95f14" strokeWidth="4" strokeLinecap="round" />
      <circle className="kit-bulb" cx="60" cy="8" r="6.5" fill={`url(#kit-bulb-${u})`} />
      <circle cx="8" cy="64" r="7.5" fill={`url(#kit-ear-${u})`} /><circle cx="112" cy="64" r="7.5" fill={`url(#kit-ear-${u})`} />
      <rect x="38" y="104" width="44" height="24" rx="12" fill={`url(#kit-belly-${u})`} />
      <rect x="10" y="24" width="100" height="80" rx="28" fill={`url(#kit-body-${u})`} />
      <rect x="10.5" y="24.5" width="99" height="79" rx="27.5" fill="none" stroke="#fff" strokeOpacity=".18" />
      <path d="M24 36 q14 -10 36 -10" stroke="#fff" strokeOpacity=".55" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <rect x="22" y="40" width="76" height="46" rx="19" fill={`url(#kit-visor-${u})`} />
      <path d="M30 47 q20 -6 44 -3" stroke="#fff" strokeOpacity=".14" strokeWidth="5" fill="none" strokeLinecap="round" />
      <g filter={`url(#kit-glow-${u})`} opacity=".7">{eyes}</g>
      {eyes}
      <circle cx="60" cy="116" r="4.5" fill="#fff3c4" /><circle cx="60" cy="116" r="7" fill="#fff3c4" opacity=".25" />
    </svg>
  );
}

// A short conversation. Lines appear one by one (with a typing pause) when it scrolls into view; Tara's face follows
// her line's mood. With reduced motion, everything shows at once. Each line: { who: "tara" | "kit", mood, text }.
export function Chat({ lines, className = "", onStep, reserve = false }) {
  const ref = useRef(null);
  const [n, setN] = useState(() => (reduced() ? lines.length : 0));
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (n >= lines.length) return;
    const el = ref.current;
    let timers = [];
    const run = () => {
      const next = (i) => {
        if (i >= lines.length) return;
        setTyping(true);
        timers.push(setTimeout(() => { setTyping(false); setN(i + 1); timers.push(setTimeout(() => next(i + 1), 700)); }, i === 0 ? 250 : 750));
      };
      next(n);
    };
    if (!el || !("IntersectionObserver" in window) || document.hidden) { setN(lines.length); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => { io.disconnect(); timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines]);
  useEffect(() => { onStep?.(n); }, [n, onStep]);
  const nextWho = lines[n]?.who;
  return (
    // reserve: keep the space the finished chat will take, so nothing below jumps as lines appear
    <ol ref={ref} aria-label="Tara and Kit" className={`grid content-start gap-2.5 ${className}`} style={reserve ? { minHeight: lines.length * 70 } : undefined}>
      {lines.slice(0, n).map((l, i) => <Line key={i} {...l} />)}
      {typing && nextWho && (
        <li aria-hidden className={`flex items-center gap-2.5 ${nextWho === "kit" ? "flex-row-reverse" : ""}`}>
          {nextWho === "kit" ? <Kit size={34} mood="thinking" /> : <TaraAvatar size={36} mood={lines[n].mood} />}
          <span className="chat-typing rounded-2xl border border-rule bg-card px-3.5 py-2.5"><i /><i /><i /></span>
        </li>
      )}
    </ol>
  );
}

function Line({ who, mood, text }) {
  const kit = who === "kit";
  return (
    <li className={`anim-in flex items-end gap-2.5 ${kit ? "flex-row-reverse" : ""}`}>
      {kit ? <Kit size={34} mood={mood || "calm"} /> : <TaraAvatar size={36} mood={mood || "calm"} />}
      <p className={`max-w-[34rem] rounded-2xl border px-3.5 py-2.5 text-[15px] leading-snug ${kit
        ? "rounded-br-sm border-accent/40 bg-accent-soft text-ink" : "rounded-bl-sm border-rule bg-card text-ink"}`}>
        <span className={`mb-0.5 block text-[11.5px] font-bold uppercase tracking-wide ${kit ? "text-accent-strong" : "text-accent"}`}>{kit ? "Kit" : "Tara"}</span>
        {text}
      </p>
    </li>
  );
}

// Hero scene: Tara's figure with Kit hovering by her shoulder, and their conversation above. Her face follows the chat.
export function Scene({ lines, outfit = "office", height = 420, className = "" }) {
  const [step, setStep] = useState(0);
  const lastTara = [...lines.slice(0, Math.max(step, 1))].reverse().find((l) => l.who === "tara");
  const mood = step >= lines.length && lines.at(-1)?.after ? lines.at(-1).after : lastTara?.mood || "calm";
  const kitMood = [...lines.slice(0, step)].reverse().find((l) => l.who === "kit")?.mood || "calm";
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <Chat lines={lines} onStep={setStep} reserve className="mb-4 w-full max-w-[20rem] text-left" />
      <div className="relative">
        <TaraFigure outfit={outfit} mood={mood} height={height} className="tara-float" />
        <Kit mood={kitMood} size={Math.round(height * 0.17)} className="kit-hover absolute -left-12 top-[18%]" />
        <span aria-hidden className="absolute -bottom-1 left-1/2 h-3 w-28 -translate-x-1/2 rounded-[50%] bg-black/25 blur-[3px]" />
      </div>
    </div>
  );
}
