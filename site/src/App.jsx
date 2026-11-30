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

const ROUTES = [
  { path: "/", label: "Home", Component: Home, prefetch: ["interviews", "colleges"] },
  { path: "/call-predictor", label: "Call Predictor", Component: Shortlist, prefetch: ["shortlist"], load: () => import("./pages/Shortlist.jsx") },
  { path: "/interviews", label: "Interviews", Component: Interviews, prefetch: ["interviews"], load: () => import("./pages/Interviews.jsx") },
  { path: "/mba-roi", label: "MBA Calculator", Component: Roi, prefetch: ["colleges"], load: () => import("./pages/Roi.jsx") },
  { path: "/predicted-paper", label: "2026 Forecast", Component: Paper, prefetch: ["questions", "blueprint"], load: () => import("./pages/Paper.jsx") },
  { path: "/previous-papers", label: "Past Papers", Component: Archive, prefetch: ["papers"], load: () => import("./pages/Archive.jsx") },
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
  useEffect(() => {
    const TITLES = {
      "/": "From CAT score to IIM offer: free admission tools | CAT Forecast",
      "/interviews": "IIM and B-school interview experiences | CAT Forecast",
      "/call-predictor": "CAT 2026 call predictor: IIM and B-school shortlists | CAT Forecast",
      "/mba-roi": "Is an MBA worth it for you? Free MBA calculator | CAT Forecast",
      "/predicted-paper": "CAT 2026 forecast and practice questions | CAT Forecast",
      "/previous-papers": "CAT past papers, 1991 to 2025 | CAT Forecast",
    };
    document.title = TITLES[route.path] || `${route.label} | CAT Forecast`;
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
            <span className="font-serif text-[19px] font-bold tracking-tight text-ink">CAT Forecast</span>
            <span className="hidden text-sm text-muted sm:inline">From CAT score to IIM offer</span>
          </a>
          <button
            className="rounded-md border border-rule bg-card px-3 py-1.5 text-sm text-ink md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
          <nav aria-label="Main" className="hidden md:block">
            <NavLinks route={route} />
          </nav>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" aria-label="Main mobile" className="border-t border-rule bg-paper px-5 pb-4 md:hidden">
            <NavLinks route={route} vertical />
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
                <Suspense fallback={<Loading />}>
          <route.Component path={path} />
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

function NavLinks({ route, vertical = false }) {
  return (
    <ul className={vertical ? "mt-2 divide-y divide-rule-soft" : "flex items-center gap-1"}>
      {ROUTES.map((r) => {
        const active = r.path === route.path;
        return (
          <li key={r.path}>
            <a
              href={`#${r.path}`}
              onMouseEnter={() => prefetch(r)}
              onFocus={() => prefetch(r)}
              aria-current={active ? "page" : undefined}
              className={`block no-underline transition-colors ${
                vertical ? "py-3 text-base" : "rounded-md px-3 py-1.5 text-[14.5px]"
              } ${active ? "font-medium text-ink " + (vertical ? "" : "bg-accent-soft") : "text-ink-soft hover:text-ink"}`}
            >
              {r.label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
