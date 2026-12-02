// After `vite build`: write one HTML file per page (dist/<page>/index.html) with that page's title, description,
// canonical link and share image, plus a plain-HTML heading and intro inside #root. Search engines and link
// previews (WhatsApp, LinkedIn) read these without running JavaScript; the app then replaces #root as usual.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ORIGIN, PAGES, SITE } from "../src/lib/meta.js";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const shell = readFileSync(join(dist, "index.html"), "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const setMeta = (html, attr, key, value) =>
  html.replace(new RegExp(`<meta ${attr}="${key}" content="[^"]*"\\s*/?>`), `<meta ${attr}="${key}" content="${esc(value)}" />`);

const nav = Object.entries(PAGES).filter(([p]) => p !== "/")
  .map(([p, m]) => `<li><a href="${p}">${esc(m.h1)}</a></li>`).join("");

for (const [path, m] of Object.entries(PAGES)) {
  const url = ORIGIN + (path === "/" ? "/" : path);
  const img = `${ORIGIN}/og/${m.og}.png`;
  let html = shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`);
  html = setMeta(html, "name", "description", m.description);
  html = setMeta(html, "property", "og:url", url);
  html = setMeta(html, "property", "og:title", m.title.replace(` | ${SITE}`, ""));
  html = setMeta(html, "property", "og:description", m.description);
  html = setMeta(html, "name", "twitter:card", "summary_large_image");
  html = setMeta(html, "name", "twitter:title", m.title.replace(` | ${SITE}`, ""));
  html = setMeta(html, "name", "twitter:description", m.description);
  html = html.replace("</head>",
    `    <meta property="og:image" content="${img}" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta name="twitter:image" content="${img}" />\n  </head>`);
  html = html.replace('<div id="root"></div>',
    `<div id="root"><main style="max-width:60rem;margin:0 auto;padding:3rem 1.25rem"><h1>${esc(m.h1)}</h1><p>${esc(m.description)}</p><ul>${nav}</ul></main></div>`);
  if (path !== "/") html = html.replace(/\s*<link rel="preload" href="\/data\/summary.json"[^>]*>/, ""); // only Home uses it
  const out = path === "/" ? join(dist, "index.html") : join(dist, path.slice(1), "index.html");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}
// Vercel serves 404.html (with a real 404 status) for any address that isn't a page or a file.
const notFound = shell
  .replace(/<title>[^<]*<\/title>/, `<title>Page not found | ${SITE}</title>`)
  .replace("</head>", '    <meta name="robots" content="noindex" />\n  </head>')
  .replace(/\s*<link rel="preload" href="\/data\/summary.json"[^>]*>/, "")
  .replace(/<link rel="canonical"[^>]*>/, "");
writeFileSync(join(dist, "404.html"), notFound);
console.log(`prerendered ${Object.keys(PAGES).length} pages + 404`);
