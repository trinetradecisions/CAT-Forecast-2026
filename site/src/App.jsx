import { lazy, Suspense, useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { loadJSON } from "./lib/data.js";
import { Loading, CONTACT_EMAIL } from "./components/ui.jsx";
import Signup from "./components/Signup.jsx";

// Pages are code-split: each one downloads only when first visited.
import Home from "./pages/Home.jsx"; // the landing page ships in the main bundle so it paints without a second request
const Paper = lazy(() => import("./pages/Paper.jsx"));
const Archive = lazy(() => import("./pages/Archive.jsx"));
const Roi = lazy(() => import("./pages/Roi.jsx"));
const Interviews = lazy(() => import("./pages/Interviews.jsx"));
const Shortlist = lazy(() => import("./pages/Shortlist.jsx"));
const Casebooks = lazy(() => import("./pages/Casebooks.jsx"));

const ROUTES = [
  { path: "/", label: "Home", Component: Home, prefetch: ["interviews", "colleges"] },
  { path: "/call-predictor", label: "Call Predictor", Component: Shortlist, prefetch: ["shortlist"], load: () => import("./pages/Shortlist.jsx") },
  { path: "/interviews", label: "Interviews", Component: Interviews, prefetch: ["interviews"], load: () => import("./pages/Interviews.jsx") },
  { path: "/mba-roi", label: "MBA Calculator", Component: Roi, prefetch: ["colleges"], load: () => import("./pages/Roi.jsx") },
  { path: "/casebooks", label: "Casebooks", Component: Casebooks, load: () => import("./pages/Casebooks.jsx") },
  { path: "/previous-papers", label: "Past Papers", Component: Archive, prefetch: ["papers"], load: () => import("./pages/Archive.jsx") },
  { path: "/predicted-paper", label: "2026 Forecast", Component: Paper, prefetch: ["questions", "blueprint"], load: () => import("./pages/Paper.jsx") },
];

const currentPath = () => (window.location.hash.replace(/^#/, "") || "/").split("?")[0];

// Warm the next page's code and data when the user hovers or focuses its link.
function prefetch(route) {
  route.load?.();
  route.prefetch?.forEach((n) => loadJSON(n).catch(() => {}));
}

export default function App() {
  const [path, setPath] = useState(currentPath());
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      const next = currentPath();
      setPath((prev) => {
        if (prev.split("/")[1] !== next.split("/")[1]) window.scrollTo(0, 0);
        return next;
      });
      setMenuOpen(false);
    };
    window.addEventListener("hashchange", onHash);
    // idle-time prefetch of the most visited page
    const id = (window.requestIdleCallback || setTimeout)(() => prefetch(ROUTES[1]));
    return () => {
      window.removeEventListener("hashchange", onHash);
      (window.cancelIdleCallback || clearTimeout)(id);
    };
  }, []);

  const base = "/" + (path.split("/")[1] || "");
  const route = ROUTES.find((r) => r.path === base) || ROUTES[0];
  useReveal(route.path);
  useEffect(() => {
    const TITLES = {
      "/": "From CAT score to IIM offer: free admission tools | Beyond CAT",
      "/interviews": "IIM and B-school interview experiences | Beyond CAT",
      "/call-predictor": "CAT 2026 call predictor: IIM and B-school shortlists | Beyond CAT",
      "/mba-roi": "Is an MBA worth it for you? Free MBA calculator | Beyond CAT",
      "/predicted-paper": "CAT 2026 forecast and practice questions | Beyond CAT",
      "/previous-papers": "CAT past papers, 1991 to 2025 | Beyond CAT",
      "/casebooks": "Free consulting casebooks from IIMs, ISB, IITs and SRCC | Beyond CAT",
    };
    document.title = TITLES[route.path] || `${route.label} | Beyond CAT`;
  }, [route]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Vercel Web Analytics. The site uses hash routes, so pass the page explicitly
          to count each page separately. */}
      <Analytics route={route.path} path={path} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-card focus:p-3">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 print:hidden border-b border-rule bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <a href="#/" className="flex items-baseline gap-2 no-underline">
            <span className="whitespace-nowrap font-serif text-[19px] font-bold tracking-tight text-ink">Beyond CAT</span>
            <span className="hidden text-sm text-muted xl:inline">From CAT score to IIM offer</span>
          </a>
          <div className="flex items-center gap-2 lg:order-last">
          <ThemeToggle />
          <button
            className="rounded-md border border-rule bg-card px-3 py-1.5 text-sm text-ink lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
          </div>
          <nav aria-label="Main" className="hidden lg:ml-auto lg:mr-3 lg:block">
            <NavLinks route={route} />
          </nav>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" aria-label="Main mobile" className="border-t border-rule bg-paper px-5 pb-4 lg:hidden">
            <NavLinks route={route} vertical />
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
                <Suspense fallback={<Loading />}>
          <div key={route.path} className="anim-page">
            <route.Component path={path} />
          </div>
        </Suspense>
        {/* Shortlist-predictor sign-up after the page's own content (Home and the calculator have their own). */}
        {route.path !== "/mba-roi" && route.path !== "/" && route.path !== "/call-predictor" && <Signup page={route.path.slice(1)} className="mt-16" />}
      </main>

      <footer className="border-t border-rule print:hidden">
        <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted sm:px-8">
          <p className="mb-4 text-[15px] text-ink-soft">
            Suggestions, corrections or feedback?{" "}
            <a href={`mailto:${CONTACT_EMAIL}?subject=CAT%202026%20Predicted%20Paper%20-%20Suggestion`} className="font-medium">
              {CONTACT_EMAIL}
            </a>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <p>Independent research project. Not affiliated with the IIMs or the CAT administration.</p>
            <p>A forecast, not the actual CAT 2026 paper.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Cards and sections fade up as they scroll into view, a few at a time. Content added later (lazy pages, results)
// is picked up too. With reduced motion on, the CSS makes this instant.
const REVEAL = "main li[class*='bg-card'], main section, main article, main [data-reveal]";
function useReveal(page) {
  useEffect(() => {
    const main = document.getElementById("main");
    // Skip when the tab is in the background (observers and frames are paused there), so nothing stays hidden.
    if (!main || !("IntersectionObserver" in window) || document.hidden) return;
    const timers = [];
    const show = (el, i) => {
      el.style.setProperty("--d", `${Math.min(i * 60, 300)}ms`);
      el.classList.add("is-in");
      timers.push(setTimeout(() => { el.classList.remove("reveal", "is-in"); el.style.removeProperty("--d"); }, 900 + i * 60));
    };
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => { io.unobserve(e.target); show(e.target, i); });
    }, { rootMargin: "0px 0px -8% 0px" });
    const scan = () => {
      let i = 0;
      main.querySelectorAll(REVEAL).forEach((el) => {
        if (el.dataset.revealed || el.closest("table, form, header, [data-no-reveal]")) return;
        el.dataset.revealed = "1";
        el.classList.add("reveal");
        // Already on screen: show it now (staggered); further down: show it when scrolled to.
        if (el.getBoundingClientRect().top < window.innerHeight * 0.95) { const k = i++; requestAnimationFrame(() => requestAnimationFrame(() => show(el, k))); timers.push(setTimeout(() => show(el, k), 120)); }
        else io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(main, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); timers.forEach(clearTimeout); };
  }, [page]);
}

function NavLinks({ route, vertical = false }) {
  return (
    <ul className={vertical ? "mt-2 divide-y divide-rule-soft" : "flex items-center gap-0.5"}>
      {/* The logo already links home, so the desktop bar leaves "Home" out; the call predictor is the main action. */}
      {ROUTES.filter((r) => vertical || r.path !== "/").map((r) => {
        const active = r.path === route.path;
        const main = !vertical && r.path === "/call-predictor";
        return (
          <li key={r.path}>
            <a
              href={`#${r.path}`}
              onMouseEnter={() => prefetch(r)}
              onFocus={() => prefetch(r)}
              aria-current={active ? "page" : undefined}
              className={`block no-underline transition-colors ${
                vertical ? "py-3 text-base" : "whitespace-nowrap rounded-md px-2.5 py-1.5 text-[14.5px] xl:px-3"
              } ${main ? `mr-1.5 border border-accent font-medium ${active ? "bg-accent text-paper" : "text-accent-strong hover:bg-accent hover:text-paper"}`
                : active ? "font-medium text-ink " + (vertical ? "" : "bg-accent-soft") : "text-ink-soft hover:text-ink"}`}
            >
              {r.label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

// Light / dark switch. Dark is the default; the choice is saved and applied before first paint by a script in index.html.
function ThemeToggle() {
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === "light");
  const flip = () => {
    const next = !light;
    setLight(next);
    if (next) document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next ? "#faf7f0" : "#131a30");
    try { localStorage.setItem("theme", next ? "light" : "dark"); } catch { /* private mode */ }
  };
  return (
    <button type="button" onClick={flip} aria-pressed={light} aria-label="Light mode"
            title={light ? "Switch to dark mode" : "Switch to light mode"}
            className="rounded-md border border-rule bg-card px-2.5 py-1.5 text-sm text-ink hover:border-accent">
      <span aria-hidden>{light ? "☾" : "☀"}</span>
      <span className="ml-1.5 hidden lg:inline">{light ? "Dark" : "Light"}</span>
    </button>
  );
}
