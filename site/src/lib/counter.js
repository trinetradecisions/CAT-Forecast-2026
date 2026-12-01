import { createElement, useCallback, useEffect, useRef, useState } from "react";

// Site-wide counters kept by Abacus (abacus.jasoncameron.dev), a free counter service: every visitor sees the same
// number. Only "add 1" is sent, no visitor data. Starting values were set from the site's own usage figures.
const API = "https://abacus.jasoncameron.dev";
const NS = "cat-forecast-2026";

export function useCounter(key) {
  const [value, setValue] = useState(null);
  useEffect(() => {
    let live = true;
    fetch(`${API}/get/${NS}/${key}`).then((r) => r.json()).then((d) => live && typeof d.value === "number" && setValue(d.value)).catch(() => {});
    return () => { live = false; };
  }, [key]);
  const hit = useCallback(() => {
    setValue((v) => (v == null ? v : v + 1)); // show the click straight away
    fetch(`${API}/hit/${NS}/${key}`, { keepalive: true }).then((r) => r.json())
      .then((d) => typeof d.value === "number" && setValue(d.value)).catch(() => {});
  }, [key]);
  return [value, hit];
}

export const fmtCount = (v) => `${v.toLocaleString("en-IN")}+`;

// Rolls up to the value over ~0.9s the first time, then pops briefly each time it goes up.
export function CountUp({ value, className = "" }) {
  const [shown, setShown] = useState(Math.max(0, value - 40));
  const [bump, setBump] = useState(0);
  const prev = useRef(null);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prev.current != null) { if (value > prev.current) setBump((b) => b + 1); setShown(value); prev.current = value; return; }
    prev.current = value;
    if (reduce || document.hidden) { setShown(value); return; } // background tabs pause animation frames
    const from = Math.max(0, value - 40), t0 = performance.now();
    let id;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(from + (value - from) * e));
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    const done = setTimeout(() => setShown(value), 1100); // always land on the real number
    return () => { cancelAnimationFrame(id); clearTimeout(done); };
  }, [value]);
  return createElement("strong", { key: bump, className: `${className} ${bump ? "anim-pop" : ""}` }, fmtCount(shown));
}
