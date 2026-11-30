import { useCallback, useEffect, useState } from "react";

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
