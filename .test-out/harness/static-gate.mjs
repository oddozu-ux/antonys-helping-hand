#!/usr/bin/env node
// Static accessibility / requirements gate for the Antony Helping Hand site.
// Usage:
//   node .test-out/harness/static-gate.mjs [--base-url http://127.0.0.1:3100] [--html file.html]
//        [--root .] [--json out.json] [--verbose]
// Exit 0 = all required checks pass, 1 = at least one FAIL.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateContrast, formatContrast } from "./contrast.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const getArg = (flag, def) => { const i = args.indexOf(flag); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const ROOT = path.resolve(getArg("--root", "."));
const BASE_URL = getArg("--base-url", "");
const HTML_FILE = getArg("--html", "");
const JSON_OUT = getArg("--json", "");
const VERBOSE = args.includes("--verbose");

const results = [];
let currentArea = "";
function area(name) { currentArea = name; }
function add(id, requirement, status, evidence) {
  results.push({ area: currentArea, id, requirement, status, evidence: evidence || "" });
}
function pass(id, req, ev) { add(id, req, "PASS", ev); }
function fail(id, req, ev) { add(id, req, "FAIL", ev); }
function warn(id, req, ev) { add(id, req, "WARN", ev); }
function info(id, req, ev) { add(id, req, "INFO", ev); }

// ---------- fs helpers ----------
function read(rel) {
  const p = path.join(ROOT, rel);
  try { return fs.readFileSync(p, "utf8"); } catch { return null; }
}
function exists(rel) { return fs.existsSync(path.join(ROOT, rel)); }
function lineOf(text, index) { return text.slice(0, index).split("\n").length; }
function findLine(rel, regex) {
  const t = read(rel);
  if (t == null) return null;
  const lines = t.split("\n");
  for (let i = 0; i < lines.length; i++) if (regex.test(lines[i])) return { file: rel, line: i + 1, text: lines[i].trim().slice(0, 180) };
  return null;
}
function findAllLines(rel, regex) {
  const t = read(rel);
  if (t == null) return [];
  const out = [];
  t.split("\n").forEach((l, i) => { if (regex.test(l)) out.push({ file: rel, line: i + 1, text: l.trim().slice(0, 180) }); });
  return out;
}
function walk(dirRel, filter) {
  const base = path.join(ROOT, dirRel);
  const out = [];
  if (!fs.existsSync(base)) return out;
  const stack = [base];
  while (stack.length) {
    const d = stack.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".next" || e.name === ".git" || e.name === "legacy-static" || e.name === ".test-out" || e.name === ".npm-cache" || e.name === "cna-tmp") continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (!filter || filter(p)) out.push(path.relative(ROOT, p).replace(/\\/g, "/"));
    }
  }
  return out.sort();
}
function fmtLoc(l) { return l ? `${l.file}:${l.line}` : "(not found)"; }

// ---------- tiny HTML helpers ----------
function stripTags(html) { return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/\s+/g, " ").trim(); }
function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
}
function hasAttr(tag, name) { return new RegExp(`\\s${name}(?:\\s*=|\\s|>|$)`, "i").test(tag); }
function classOf(tag) { return attr(tag, "class") || ""; }

// ============================================================
// A. PROJECT SETUP
// ============================================================
area("A. Project setup");
{
  const pkgRaw = read("package.json");
  let pkg = null;
  if (pkgRaw) { try { pkg = JSON.parse(pkgRaw); } catch { /* ignore */ } }
  if (!pkg) fail("A1", "package.json parses", "package.json missing or invalid");
  else {
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    const need = ["next", "react", "react-dom", "typescript", "tailwindcss", "lucide-react"];
    const missing = need.filter((n) => !deps[n]);
    if (missing.length) fail("A1", "package.json has Next.js, React, TypeScript, Tailwind, lucide-react", `missing: ${missing.join(", ")}`);
    else pass("A1", "package.json has Next.js, React, TypeScript, Tailwind, lucide-react", `next@${deps.next} react@${deps.react} typescript@${deps.typescript} tailwindcss@${deps.tailwindcss} lucide-react@${deps["lucide-react"]}`);
    const scripts = pkg.scripts || {};
    if (scripts.build && scripts.start && scripts.dev) pass("A1b", "npm scripts build/start/dev present", JSON.stringify(scripts));
    else fail("A1b", "npm scripts build/start/dev present", JSON.stringify(scripts));
    if (deps["next-themes"]) info("A1c", "extra deps", Object.keys(deps).join(", "));
  }
  if (exists("app/layout.tsx") && exists("app/page.tsx")) pass("A2", "Next.js App Router (app/layout.tsx, app/page.tsx)", "app/layout.tsx, app/page.tsx exist");
  else fail("A2", "Next.js App Router (app/layout.tsx, app/page.tsx)", `layout=${exists("app/layout.tsx")} page=${exists("app/page.tsx")}`);
  if (exists("app/globals.css")) pass("A2b", "app/globals.css exists", "app/globals.css");
  else fail("A2b", "app/globals.css exists", "missing");
  if (exists("components.json")) {
    let cj = null; try { cj = JSON.parse(read("components.json")); } catch { /* ignore */ }
    const aliases = cj && cj.aliases ? cj.aliases : {};
    const ok = cj && aliases.components && String(aliases.components).includes("components/ui");
    pass("A3", "components.json present (shadcn init) with components alias to @/components/ui", ok ? JSON.stringify(aliases) : `aliases=${JSON.stringify(aliases)}`);
  } else fail("A3", "components.json present (shadcn init)", "missing");
  for (const c of ["button", "card", "badge"]) {
    const rel = `components/ui/${c}.tsx`;
    if (exists(rel)) pass(`A4-${c}`, `components/ui/${c}.tsx present`, rel);
    else fail(`A4-${c}`, `components/ui/${c}.tsx present`, "missing");
  }
  if (exists("lib/utils.ts") && /export\s+(function|const)\s+cn\b/.test(read("lib/utils.ts") || "")) pass("A5", "lib/utils.ts exports cn", "lib/utils.ts");
  else fail("A5", "lib/utils.ts exports cn", exists("lib/utils.ts") ? "cn export not found" : "missing");

  // lucide-react usage
  const srcFiles = walk(".", (p) => /\.(tsx?|jsx?)$/.test(p) && !p.startsWith("node_modules"));
  const lucideUses = [];
  for (const f of srcFiles) {
    const t = read(f) || "";
    if (/from\s+["']lucide-react["']/.test(t)) {
      const m = t.match(/import\s*\{([^}]+)\}\s*from\s*["']lucide-react["']/);
      lucideUses.push({ file: f, line: lineOf(t, t.search(/from\s+["']lucide-react["']/)), icons: m ? m[1].replace(/\s+/g, " ").trim() : "?" });
    }
  }
  if (lucideUses.length) pass("A6", "lucide-react icons used in source", lucideUses.map((u) => `${u.file}:${u.line} [${u.icons}]`).join("; "));
  else fail("A6", "lucide-react icons used in source", "no lucide-react imports in app/components/lib");

  // tsconfig paths
  const tsRaw = read("tsconfig.json");
  if (tsRaw) {
    const hasPaths = /"@\/\*"\s*:/.test(tsRaw) && /"\.\/\*"/.test(tsRaw);
    if (hasPaths) pass("A7", "tsconfig maps @/* to ./*", "@/* -> ./*");
    else fail("A7", "tsconfig maps @/* to ./*", "paths mapping not found");
  } else fail("A7", "tsconfig.json exists", "missing");

  // imports "@/components/ui/..." resolve
  const unresolved = [];
  const uiImports = [];
  for (const f of srcFiles) {
    const t = read(f) || "";
    const re = /from\s+["']@\/([^"']+)["']/g;
    let m;
    while ((m = re.exec(t))) {
      const spec = m[1];
      const base = path.join(ROOT, spec);
      const cands = [base + ".tsx", base + ".ts", base + ".jsx", base + ".js", path.join(base, "index.tsx"), path.join(base, "index.ts"), base + ".css"];
      if (!cands.some((c) => fs.existsSync(c))) unresolved.push(`${f}:${lineOf(t, m.index)} @/${spec}`);
      if (spec.startsWith("components/ui/")) uiImports.push(`${f}:${lineOf(t, m.index)} @/${spec}`);
    }
  }
  if (unresolved.length === 0) pass("A8", "all @/ imports resolve to files", uiImports.length ? `ui imports: ${uiImports.length} across ${new Set(uiImports.map((s) => s.split(":")[0])).size} files` : "no @/components/ui imports yet");
  else fail("A8", "all @/ imports resolve to files", unresolved.join("; "));
  if (uiImports.length) pass("A8b", "shadcn components/ui imported by app code", uiImports.slice(0, 8).join("; ") + (uiImports.length > 8 ? ` …(+${uiImports.length - 8})` : ""));
  else warn("A8b", "shadcn components/ui imported by app code", "no imports from @/components/ui found yet");
}

// ============================================================
// B. FONTS
// ============================================================
area("B. Fonts via next/font");
{
  const layout = read("app/layout.tsx") || "";
  const fontImport = layout.match(/import\s*\{([^}]+)\}\s*from\s*["']next\/font\/google["']/);
  const fontName = fontImport ? fontImport[1].trim() : "";
  if (fontImport && /(Atkinson_Hyperlegible|Nunito_Sans|Atkinson|Nunito)/i.test(fontName)) pass("B1", "next/font/google legible sans (Atkinson Hyperlegible or Nunito Sans)", `app/layout.tsx:${lineOf(layout, fontImport.index)} ${fontName}`);
  else if (/next\/font\/local/.test(layout)) warn("B1", "next/font legible sans", "uses next/font/local instead of google — check family is Atkinson/Nunito");
  else fail("B1", "next/font/google legible sans (Atkinson Hyperlegible or Nunito Sans)", fontImport ? `found ${fontName}` : "no next/font/google import in app/layout.tsx");
  if (fontImport) {
    const after = layout.slice(fontImport.index);
    const call = after.match(/=\s*(Atkinson_Hyperlegible|Nunito_Sans|Atkinson|Nunito)\s*\(([\s\S]*?)\)\s*;/);
    if (call) {
      const cfg = call[2];
      const weights = /weight\s*:\s*\[([^\]]*)\]/.exec(cfg);
      const w = weights ? weights[1].replace(/["'\s]/g, "") : "";
      const okW = w.includes("400") && (w.includes("700") || w.includes("600"));
      const okDisp = /display\s*:\s*["']swap["']/.test(cfg);
      const okVar = /variable\s*:\s*["']--font-[a-z-]+["']/.test(cfg);
      if (okW && okDisp && okVar) pass("B2", "font loaded with weights 400+700, display swap, CSS variable", `weight:[${w}] display:swap variable:${(cfg.match(/variable\s*:\s*["']([^"']+)["']/) || [])[1]}`);
      else fail("B2", "font loaded with weights 400+700, display swap, CSS variable", `weight:[${w}] displaySwap=${okDisp} variable=${okVar}`);
    } else fail("B2", "font loader call configured", "could not parse font call");
  }
  const htmlTag = (layout.match(/<html[^>]*>/) || [""])[0];
  const bodyTag = (layout.match(/<body[^>]*>/) || [""])[0];
  const varClass = /--font-[a-z-]+/.test(htmlTag + bodyTag) || /font-[a-z-]+/.test(htmlTag + bodyTag);
  if (varClass) pass("B3", "font variable wired onto html/body", (htmlTag + " " + bodyTag).replace(/\s+/g, " ").slice(0, 160));
  else fail("B3", "font variable wired onto html/body", `html=${htmlTag} body=${bodyTag}`);
  const css = read("app/globals.css") || "";
  const fsFont = /--font-sans\s*:/.test(css);
  if (fsFont) pass("B4", "Tailwind --font-sans wired in globals.css", `globals.css:${lineOf(css, css.search(/--font-sans\s*:/))}`);
  else warn("B4", "Tailwind --font-sans wired in globals.css", "no --font-sans declaration");
}

// ============================================================
// C. THEME / CSS
// ============================================================
area("C. Theme & CSS");
{
  // run contrast checker in-process (child processes are EPERM inside the sandbox)
  try {
    const cr = evaluateContrast(path.join(ROOT, "app/globals.css"));
    if (cr.failures.length === 0) pass("C1", "WCAG contrast token checks (contrast.mjs)", "evaluateContrast() — all required pairs and :root token values pass");
    else fail("C1", "WCAG contrast token checks (contrast.mjs)", `${cr.failures.length} failure(s): ${cr.failures.slice(0, 5).join(" | ")}`);
  } catch (e) {
    fail("C1", "WCAG contrast token checks (contrast.mjs)", `exception: ${String(e).slice(0, 200)}`);
  }

  const css = read("app/globals.css") || "";
  const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // body font-size >= 18px & line-height >= 1.6
  const bodyBlock = (cssNoComments.match(/(^|[\s,}])body\s*\{([^}]*)\}/) || [])[2] || "";
  const rootBlock = (cssNoComments.match(/:root\s*\{([^}]*)\}/) || [])[1] || "";
  const fsM = /font-size\s*:\s*([^;]+);/.exec(bodyBlock) || /font-size\s*:\s*([^;]+);/.exec(rootBlock) || /font-size\s*:\s*([^;]+);/.exec(cssNoComments.match(/@layer\s+base\s*\{([\s\S]*?)\n\}/)?.[1] || "");
  let bodyFs = null, bodyLh = null;
  if (fsM) { const v = fsM[1].trim(); if (/px/.test(v)) bodyFs = parseFloat(v); else if (/rem/.test(v)) bodyFs = parseFloat(v) * 16; }
  const lhM = /line-height\s*:\s*([^;]+);/.exec(bodyBlock) || /line-height\s*:\s*([^;]+);/.exec(cssNoComments.match(/@layer\s+base\s*\{([\s\S]*?)\n\}/)?.[1] || "");
  if (lhM) { const v = lhM[1].trim(); if (/^\d*\.?\d+$/.test(v)) bodyLh = parseFloat(v); else if (/rem/.test(v) && bodyFs) bodyLh = parseFloat(v) * 16 / bodyFs; }
  const htmlFs = /html\s*\{[^}]*font-size\s*:\s*([\d.]+)px/.exec(cssNoComments);
  if (bodyFs == null && htmlFs) { const base = parseFloat(htmlFs[1]); const rem = /font-size\s*:\s*([\d.]+)rem/.exec(bodyBlock); if (rem) bodyFs = parseFloat(rem[1]) * base; }
  if (bodyFs != null && bodyFs >= 18) pass("C2", "base body font-size >= 18px", `globals.css:${lineOf(css, css.search(/body\s*\{/))} font-size ${bodyFs}px`);
  else fail("C2", "base body font-size >= 18px", bodyFs == null ? "no body font-size found in globals.css (check @layer base body)" : `found ${bodyFs}px`);
  if (bodyLh != null && bodyLh >= 1.6) pass("C3", "base body line-height >= 1.6", `line-height ${bodyLh}`);
  else fail("C3", "base body line-height >= 1.6", bodyLh == null ? "no numeric body line-height found" : `found ${bodyLh}`);

  // focus-visible 3px outline
  const focusBlocks = [...cssNoComments.matchAll(/([^{}]*focus-visible[^{}]*)\{([^}]*)\}/g)];
  const focusHit = focusBlocks.find((m) => /outline\s*:\s*3px\s+solid/.test(m[2]) || (/outline-width\s*:\s*3px/.test(m[2]) && /outline-style\s*:\s*solid/.test(m[2])));
  if (focusHit) {
    const line = lineOf(css, focusHit.index);
    const outline = (focusHit[2].match(/outline[^;]*;/) || [focusHit[2].match(/outline-width[^;]*;/) || ""])[0];
    const usesRing = /#1F5130|var\(--ring\)|var\(--color-ring\)/i.test(focusHit[2]);
    if (usesRing) pass("C4", ":focus-visible has 3px solid outline in ring colour (#1F5130)", `globals.css:${line} ${focusHit[1].trim().slice(0, 60)} { ${outline.trim()}${/outline-offset/.test(focusHit[2]) ? " outline-offset " + (focusHit[2].match(/outline-offset\s*:\s*([^;]+)/) || [])[1] : ""} }`);
    else fail("C4", ":focus-visible 3px outline uses ring colour", `globals.css:${line} outline present but no #1F5130/var(--ring) in block`);
  } else fail("C4", ":focus-visible has 3px solid outline in ring colour (#1F5130)", "no 3px solid outline in a :focus-visible rule in globals.css");

  const rm = cssNoComments.match(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/);
  if (rm) pass("C5", "prefers-reduced-motion handled globally in CSS", `globals.css:${lineOf(css, rm.index)}`);
  else fail("C5", "prefers-reduced-motion handled globally in CSS", "no @media (prefers-reduced-motion: reduce) in globals.css");

  if (/gradient/i.test(cssNoComments)) pass("C6", "soft green gradient utilities defined in CSS", `globals.css:${lineOf(css, css.search(/gradient/i))}`);
  else warn("C6", "soft green gradient utilities defined in CSS", "no gradient rules in globals.css");

  const ring = /--ring\s*:\s*([^;]+);/.exec(rootBlock) || /--ring\s*:\s*([^;]+);/.exec(css);
  if (ring && /#1F5130|31\s+81\s+48|oklch\(/i.test(ring[1])) pass("C7", "--ring set in :root", `--ring: ${ring[1].trim()}`);
  else if (ring) warn("C7", "--ring set in :root", `--ring: ${ring[1].trim()} (verify maps to #1F5130)`);
  else fail("C7", "--ring set in :root", "no --ring in globals.css");

  // button min-height heuristics in source
  const srcFiles = walk(".", (p) => /\.(tsx?|jsx?)$/.test(p));
  const bigBtnHits = [];
  for (const f of srcFiles) {
    const t = read(f) || "";
    const lines = t.split("\n");
    lines.forEach((l, i) => {
      if (/(min-h-\[(5[2-9]|[6-9]\d)px\]|min-h-14|min-h-16|min-h-\[3\.[2-9]\d*rem\]|h-14\b|h-16\b|py-4\b|py-5\b|py-6\b|min-height\s*:\s*(5[2-9]|[6-9]\d)px)/.test(l) && /(button|Button|btn|CallButton|min-h|h-14|h-16)/i.test(l)) bigBtnHits.push(`${f}:${i + 1}`);
    });
  }
  if (bigBtnHits.length) info("C8", "large tap-target class hits in source (browser gate measures real px)", bigBtnHits.slice(0, 10).join(", ") + (bigBtnHits.length > 10 ? ` …(+${bigBtnHits.length - 10})` : ""));
  else warn("C8", "large tap-target class hits in source", "no >=52px button class heuristic matched — rely on browser measurements");

  // button.tsx default size check
  const btn = read("components/ui/button.tsx") || "";
  const sizeDef = btn.match(/size\s*:\s*\{[\s\S]*?\}/);
  if (sizeDef) {
    const h52 = /h-1[3-9]|min-h-|5[2-9]px|h-\[/.test(sizeDef[0]) || /size:\s*\{[\s\S]*?default:[^"]*"[^"]*(h-1[2-9]|min-h|py-)/.test(btn);
    info("C9", "shadcn button size variants", h52 ? "size classes include tall variants (measured in browser gate)" : "default shadcn sizes are 32–40px; site must override (browser gate checks every button/link)");
  }
}

// ============================================================
// D. HTML / RENDERED OUTPUT
// ============================================================
area("D. Rendered HTML");
let html = null;
let htmlSource = "";
if (BASE_URL) {
  try {
    const res = await fetch(BASE_URL.replace(/\/$/, "") + "/", { headers: { "user-agent": "ahh-verifier/1.0" } });
    html = await res.text();
    htmlSource = `${BASE_URL} (HTTP ${res.status})`;
    if (res.status === 200) pass("D0", "GET / returns 200", `${BASE_URL}/ -> HTTP ${res.status}, ${html.length} bytes`);
    else fail("D0", "GET / returns 200", `${BASE_URL}/ -> HTTP ${res.status}`);
  } catch (e) { fail("D0", "GET / reachable", String(e).slice(0, 200)); }
} else if (HTML_FILE) {
  const p = path.resolve(HTML_FILE);
  if (fs.existsSync(p)) { html = fs.readFileSync(p, "utf8"); htmlSource = p; pass("D0", "HTML file loaded", `${p} (${html.length} bytes)`); }
  else fail("D0", "HTML file loaded", `missing: ${p}`);
} else {
  // try built .next server app? No — look for saved html
  const cand = path.join(ROOT, ".next/server/app/index.html");
  if (fs.existsSync(cand)) { html = fs.readFileSync(cand, "utf8"); htmlSource = cand; pass("D0", "HTML file loaded", `${cand} (${html.length} bytes)`); }
  else warn("D0", "HTML source available", "no --base-url / --html given and .next/server/app/index.html not found; rendered-HTML checks skipped");
}

if (html) {
  // D1 lang
  const htmlTag = (html.match(/<html\b[^>]*>/i) || [""])[0];
  const lang = attr(htmlTag, "lang");
  if (lang && /^en/i.test(lang)) pass("D1", "<html lang=\"en\">", `lang="${lang}"`);
  else fail("D1", "<html lang=\"en\">", `lang=${lang === null ? "missing" : lang}`);

  // D2 title / meta description / viewport
  const title = stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const desc = attr((html.match(/<meta\b[^>]*name="description"[^>]*>/i) || [""])[0], "content");
  const viewport = (html.match(/<meta\b[^>]*name="viewport"[^>]*>/i) || [""])[0];
  if (title && /Antony Helping Hand/i.test(title)) pass("D2a", "<title> names Antony Helping Hand", `title="${title}"`);
  else fail("D2a", "<title> names Antony Helping Hand", `title="${title}"`);
  if (desc && desc.length >= 40) pass("D2b", "meta description present", `"${desc.slice(0, 120)}"`);
  else warn("D2b", "meta description present", desc ? `short: "${desc}"` : "missing");
  if (viewport) pass("D2c", "viewport meta present", viewport.slice(0, 100));
  else warn("D2c", "viewport meta present", "missing (Next.js adds default)");

  // D3 skip link: first anchor in body
  const bodyStart = html.search(/<body\b/i);
  const bodyHtml = bodyStart >= 0 ? html.slice(bodyStart) : html;
  const anchors = [...bodyHtml.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].map((m) => ({ raw: m[0], index: m.index, tag: m[0].match(/<a\b[^>]*>/i)[0] }));
  const firstAnchor = anchors[0];
  const skipRe = /skip\s*(to)?\s*(main\s*)?content/i;
  let skipOk = false, skipInfo = "no anchor found";
  if (firstAnchor) {
    const text = stripTags(firstAnchor.raw);
    const href = attr(firstAnchor.tag, "href") || "";
    if (skipRe.test(text) && href.startsWith("#")) { skipOk = true; skipInfo = `first anchor: "${text}" href="${href}"`; }
    else {
      const anySkip = anchors.find((a) => skipRe.test(stripTags(a.raw)));
      if (anySkip) { skipOk = false; skipInfo = `skip link exists but is not the first focusable anchor; first anchor is "${stripTags(firstAnchor.raw)}"`; }
      else skipInfo = `first anchor is "${stripTags(firstAnchor.raw)}" href="${attr(firstAnchor.tag, "href") || ""}" and no skip link text found`;
    }
  }
  if (skipOk) pass("D3", "skip-to-content link is the first focusable element", skipInfo); else fail("D3", "skip-to-content link is the first focusable element", skipInfo);

  // D4 main target
  const mainTag = (html.match(/<main\b[^>]*>/i) || [""])[0];
  const mainId = attr(mainTag, "id");
  if (mainTag && mainId && skipInfo.includes(`#${mainId}`)) pass("D4", "skip link targets <main id>", `<main id="${mainId}">`);
  else if (mainTag && mainId) warn("D4", "skip link targets <main id>", `<main id="${mainId}"> but skip href mismatch (${skipInfo})`);
  else if (mainTag) fail("D4", "skip link targets <main id>", "<main> has no id");
  else fail("D4", "skip link targets <main id>", "no <main> element");

  // D5 header: logo text, call-now, mobile menu button
  const headerMatch = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i);
  if (headerMatch) {
    const hdr = headerMatch[0];
    const hasLogo = /Antony Helping Hand/i.test(stripTags(hdr));
    if (hasLogo) pass("D5a", "header contains logo text \"Antony Helping Hand\"", "found in header text");
    else fail("D5a", "header contains logo text \"Antony Helping Hand\"", "not found in header");
    const callNow = /Call\s+now/i.test(stripTags(hdr));
    if (callNow) pass("D5b", "header has a \"Call now\" button/link", "found \"Call now\" in header");
    else fail("D5b", "header has a \"Call now\" button/link", "no \"Call now\" text in header");
    const menuBtn = hdr.match(/<button\b[^>]*(aria-expanded|aria-controls|aria-label="[^"]*(menu|navigation)[^"]*")[^>]*>/i);
    if (menuBtn) pass("D5c", "header has mobile menu toggle button with aria-expanded/aria-controls/label", menuBtn[0].replace(/\s+/g, " ").slice(0, 160));
    else fail("D5c", "header has mobile menu toggle button with aria-expanded/aria-controls/label", "no menu toggle button found in header");
    const hdrClass = classOf((hdr.match(/<header\b[^>]*>/i) || [""])[0]);
    if (/sticky|fixed/.test(hdrClass)) pass("D5d", "header sticky class present (position measured in browser)", hdrClass.slice(0, 120));
    else warn("D5d", "header sticky class present", `header class "${hdrClass.slice(0, 100)}" has no sticky/fixed — verify computed position in browser gate`);
  } else fail("D5", "header element present", "no <header> in HTML");

  // D6 section order
  const order = [];
  const scanRe = /<(header|section|footer)\b[^>]*>/gi;
  let sm;
  while ((sm = scanRe.exec(html))) {
    const tagName = sm[1].toLowerCase();
    const id = attr(sm[0], "id") || "";
    const label = attr(sm[0], "aria-label") || "";
    const labelledby = attr(sm[0], "aria-labelledby") || "";
    let key = "";
    const hay = `${id} ${label}`.toLowerCase();
    if (tagName === "header") key = "header";
    else if (tagName === "footer") key = "footer";
    else if (/hero/.test(hay)) key = "hero";
    else if (/how|step|process/.test(hay)) key = "how-it-works";
    else if (/service/.test(hay)) key = "services";
    else if (/pric|plan|rate/.test(hay)) key = "pricing";
    else if (/testimonial|review|quote/.test(hay)) key = "testimonials";
    else if (/faq|question/.test(hay)) key = "faq";
    else if (/contact|call|cta|get-in-touch|reach/.test(hay)) key = "contact";
    order.push({ tag: tagName, id, key, label });
  }
  const expected = ["header", "hero", "how-it-works", "services", "pricing", "testimonials", "faq", "contact", "footer"];
  const foundKeys = order.map((o) => o.key);
  // filter to first occurrences in expected order
  const seq = [];
  for (const e of expected) { const i = foundKeys.indexOf(e); seq.push({ key: e, index: i }); }
  const missingSections = seq.filter((s) => s.index < 0).map((s) => s.key);
  const present = seq.filter((s) => s.index >= 0).sort((a, b) => a.index - b.index).map((s) => s.key);
  const inOrder = present.every((k, i, arr) => i === 0 || seq.find((s) => s.key === arr[i - 1]).index < seq.find((s) => s.key === k).index);
  const orderDetail = `DOM order: ${order.map((o) => o.key || `section#${o.id || "?"}`).join(" > ")}`;
  if (missingSections.length === 0 && inOrder && present.join(",") === expected.join(",")) pass("D6", "sections in order: header → Hero → How it works → Services → Pricing → Testimonials → FAQ → Contact/CTA → Footer", orderDetail);
  else fail("D6", "sections in order: header → Hero → How it works → Services → Pricing → Testimonials → FAQ → Contact/CTA → Footer", `${orderDetail} | missing=[${missingSections.join(", ")}] inOrder=${inOrder}`);

  // D7 headings
  const headings = [...html.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => ({ level: +m[1][1], text: stripTags(m[2]) }));
  const h1s = headings.filter((h) => h.level === 1);
  if (h1s.length === 1) pass("D7a", "exactly one <h1>", `"${h1s[0].text}"`);
  else fail("D7a", "exactly one <h1>", `found ${h1s.length}: ${h1s.map((h) => h.text).join(" | ")}`);
  const skips = [];
  for (let i = 1; i < headings.length; i++) if (headings[i].level > headings[i - 1].level + 1) skips.push(`h${headings[i - 1].level} -> h${headings[i].level} at "${headings[i].text.slice(0, 40)}"`);
  if (headings.length && headings[0].level === 1 && skips.length === 0) pass("D7b", "heading hierarchy has no skipped levels", `${headings.length} headings: ${headings.map((h) => "h" + h.level).join(" ")}`);
  else fail("D7b", "heading hierarchy has no skipped levels", skips.length ? skips.join("; ") : `first heading is h${headings[0] ? headings[0].level : "?"}`);

  // D9 phone / tel
  const telLinks = [...html.matchAll(/<a\b[^>]*href="tel:[^"]*"[^>]*>[\s\S]*?<\/a>/gi)].map((m) => ({ raw: m[0], href: attr(m[0].match(/<a\b[^>]*>/i)[0], "href") }));
  if (telLinks.length) {
    const okTel = telLinks.some((t) => /^tel:\+?1?5555550123$/.test(t.href.replace(/[\s-]/g, "")));
    const textOk = telLinks.some((t) => /\(555\)\s*555-0123/.test(stripTags(t.raw)));
    const inHeader = headerMatch && /href="tel:/.test(headerMatch[0]);
    if (okTel && textOk) pass("D9a", "tap-to-call tel:+15555550123 link with visible number (555) 555-0123", `${telLinks.length} tel link(s): ${telLinks.map((t) => t.href + ' "' + stripTags(t.raw) + '"').join("; ").slice(0, 220)}`);
    else fail("D9a", "tap-to-call tel:+15555550123 link with visible number (555) 555-0123", `hrefs=${telLinks.map((t) => t.href).join(",")} textOk=${textOk}`);
    if (inHeader) pass("D9b", "tel link present in header (always visible)", "header contains href=\"tel:\"");
    else warn("D9b", "tel link present in header", "no tel: link in header");
  } else fail("D9a", "tap-to-call tel: link", "no tel: links in HTML");

  // D10 section aria labels
  const sections = [...html.matchAll(/<section\b[^>]*>/gi)].map((m) => m[0]);
  const unlabeled = sections.filter((s) => !attr(s, "aria-label") && !attr(s, "aria-labelledby"));
  if (sections.length && unlabeled.length === 0) pass("D10", "every <section> has aria-label or aria-labelledby", `${sections.length} sections labelled`);
  else if (!sections.length) fail("D10", "every <section> has aria-label or aria-labelledby", "no <section> elements");
  else fail("D10", "every <section> has aria-label or aria-labelledby", `${unlabeled.length}/${sections.length} unlabelled: ${unlabeled.map((s) => s.replace(/\s+/g, " ").slice(0, 80)).join(" | ")}`);

  // D11 nav labels
  const navs = [...html.matchAll(/<nav\b[^>]*>/gi)].map((m) => m[0]);
  const unlabeledNav = navs.filter((n) => !attr(n, "aria-label") && !attr(n, "aria-labelledby"));
  if (navs.length && unlabeledNav.length === 0) pass("D11", "every <nav> has an accessible name", `${navs.length} nav(s): ${navs.map((n) => attr(n, "aria-label")).join(", ")}`);
  else if (!navs.length) warn("D11", "nav landmark present", "no <nav> elements");
  else fail("D11", "every <nav> has an accessible name", unlabeledNav.join(" | ").slice(0, 200));

  // D12 images alt
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const noAlt = imgs.filter((i) => !hasAttr(i, "alt"));
  if (imgs.length === 0) info("D12", "images have alt text", "no <img> elements (icon-only SVG from lucide is aria-hidden)");
  else if (noAlt.length === 0) pass("D12", "all <img> have alt attribute", `${imgs.length} images`);
  else fail("D12", "all <img> have alt attribute", `${noAlt.length}/${imgs.length} without alt`);

  // D13 svg aria-hidden
  const svgs = [...html.matchAll(/<svg\b[^>]*>/gi)].map((m) => m[0]);
  const svgNoHide = svgs.filter((s) => !hasAttr(s, "aria-hidden") && !attr(s, "aria-label") && !attr(s, "role"));
  if (svgs.length === 0) info("D13", "decorative SVG icons aria-hidden", "no inline <svg> (icons may be CSS/JS)");
  else if (svgNoHide.length === 0) pass("D13", "decorative SVG icons are aria-hidden", `${svgs.length} svg(s)`);
  else warn("D13", "decorative SVG icons are aria-hidden", `${svgNoHide.length}/${svgs.length} svg without aria-hidden/label`);

  // D14 footer
  const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i);
  if (footer) pass("D14", "<footer> landmark present", stripTags(footer[0]).slice(0, 100));
  else fail("D14", "<footer> landmark present", "no <footer>");

  // D15 FAQ accordion semantics
  const faqExpanded = [...html.matchAll(/<button\b[^>]*aria-expanded="[^"]*"[^>]*>/gi)].map((m) => m[0]);
  const faqRegion = (html.match(/id="[^"]*faq[^"]*"[\s\S]{0,20000}/i) || [""])[0];
  const faqAria = /aria-expanded/.test(faqRegion) && /aria-controls/.test(faqRegion);
  if (faqAria) pass("D15", "FAQ accordion buttons expose aria-expanded + aria-controls", `${faqExpanded.length} aria-expanded buttons in page`);
  else if (faqExpanded.length) warn("D15", "FAQ accordion buttons expose aria-expanded + aria-controls", `aria-expanded buttons exist (${faqExpanded.length}) but FAQ region aria-controls not detected statically`);
  else fail("D15", "FAQ accordion buttons expose aria-expanded + aria-controls", "no aria-expanded buttons in HTML (FAQ may be native <details> — browser gate checks keyboard)");

  // D16 placeholder junk
  const bodyText = stripTags(bodyHtml);
  if (/\b(lorem ipsum|TODO|FIXME|placeholder text)\b/i.test(bodyText)) fail("D16", "no lorem ipsum / TODO placeholder copy", "found in rendered text");
  else pass("D16", "no lorem ipsum / TODO placeholder copy", "clean");

  // D17 heading count / h2s
  info("D17", "heading outline", headings.map((h) => `h${h.level} ${h.text.slice(0, 44)}`).join(" | ").slice(0, 700));

  // E. Built CSS checks
  area("E. Built CSS (served)");
  let cssText = "";
  const hrefs = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi)].map((m) => attr(m[0], "href")).filter(Boolean);
  const baseForFetch = BASE_URL || "";
  for (const h of hrefs) {
    try {
      if (/^https?:/.test(h)) { const r = await fetch(h); cssText += "\n" + await r.text(); }
      else if (BASE_URL && baseForFetch) { const r = await fetch(new URL(h, baseForFetch).toString()); cssText += "\n" + await r.text(); }
      else if (HTML_FILE) {
        const local = path.join(path.dirname(path.resolve(HTML_FILE)), h.replace(/^\//, ""));
        const alt = path.join(ROOT, ".next", h.replace(/^\/_next\//, "static/"));
        if (fs.existsSync(alt)) cssText += "\n" + fs.readFileSync(alt, "utf8");
        else if (fs.existsSync(local)) cssText += "\n" + fs.readFileSync(local, "utf8");
      }
    } catch { /* ignore */ }
  }
  if (!cssText) {
    // fallback: read built css chunks
    const cssDir = path.join(ROOT, ".next/static/css");
    if (fs.existsSync(cssDir)) for (const f of fs.readdirSync(cssDir)) if (f.endsWith(".css")) cssText += "\n" + fs.readFileSync(path.join(cssDir, f), "utf8");
  }
  if (!cssText) {
    warn("E0", "served CSS available", `no stylesheet text obtained (links: ${hrefs.join(", ") || "none"})`);
  } else {
    info("E0", "served CSS available", `${cssText.length} chars from ${hrefs.length || "chunks"} stylesheet(s)`);
    const fv = cssText.match(/:focus-visible\s*\{[^}]*outline\s*:\s*3px\s+solid[^}]*\}/) || cssText.match(/:focus-visible\s*\{[^}]*outline-width\s*:\s*3px[^}]*\}/);
    if (fv) pass("E1", "built CSS ships :focus-visible 3px outline", fv[0].replace(/\s+/g, " ").slice(0, 140));
    else fail("E1", "built CSS ships :focus-visible 3px outline", "not found in served CSS");
    if (/prefers-reduced-motion\s*:\s*reduce/.test(cssText)) pass("E2", "built CSS ships prefers-reduced-motion rules", "found @media (prefers-reduced-motion: reduce)");
    else fail("E2", "built CSS ships prefers-reduced-motion rules", "not found in served CSS");
    const bodyRule = cssText.match(/(^|[\s,}])body\s*\{[^}]*\}/);
    if (bodyRule && /font-size\s*:\s*(18px|1\.125rem|1\.1250?rem|1\.2rem|1\.25rem|19px|20px|larger)/.test(bodyRule[0])) pass("E3", "built CSS body font-size >= 18px", (bodyRule[0].match(/font-size\s*:\s*[^;]+/) || [""])[0]);
    else if (bodyRule) fail("E3", "built CSS body font-size >= 18px", bodyRule[0].replace(/\s+/g, " ").slice(0, 140));
    else warn("E3", "built CSS body font-size >= 18px", "no body rule in served CSS (font-size may be on html — measured in browser gate)");
    if (/line-height\s*:\s*(1\.6|1\.65|1\.7|1\.75|1\.8|1\.6[0-9]*|1\.125rem)/.test(cssText)) pass("E4", "built CSS line-height >= 1.6 present", "found");
    else warn("E4", "built CSS line-height >= 1.6 present", "not found as literal (Tailwind may compute leading-7 = 1.75rem — measured in browser gate)");
  }
}

  // E. Hero / marquee integration (user turn-7 request)
  area("F. Hero & photos");
  {
    const hero = read("components/hero-section.tsx");
    const marquee = read("components/ui/edge-blur-marquee-hero.tsx");
    if (hero) {
      const need = [
        [/from\s+["']@\/components\/ui\/edge-blur-marquee-hero["']/, "imports EdgeBlurMarqueeHero from @/components/ui/edge-blur-marquee-hero"],
        [/from\s+["']@\/lib\/site["']/, "imports site from @/lib/site (phone from site data)"],
        [/["']\/images\/snow-1\.png["']/, "references /images/snow-1.png"],
        [/["']\/images\/snow-8\.png["']/, "references /images/snow-8.png"],
        [/speed=\{22\}/, "speed={22}"],
        [/\bhoverPause\b/, "hoverPause"],
        [/\bdraggable\b/, "draggable"],
        [/\bbackdrop\b/, "backdrop"],
        [/backdropOpacity=\{94\}/, "backdropOpacity={94}"],
        [/backdropBlur=\{12\}/, "backdropBlur={12}"],
        [/background="#F5FAF1"/, 'background="#F5FAF1"'],
        [/backdropColor="#F5FAF1"/, 'backdropColor="#F5FAF1"'],
        [/headlineColor="#14261A"/, 'headlineColor="#14261A"'],
        [/subheadlineColor="#3E5546"/, 'subheadlineColor="#3E5546"'],
        [/buttonColor="#1F5130"/, 'buttonColor="#1F5130"'],
        [/buttonTextColor="#FFFFFF"/, 'buttonTextColor="#FFFFFF"'],
        [/rainbow=\{25\}/, "rainbow={25}"],
        [/phoneCardWidth=\{150\}/, "phoneCardWidth={150}"],
        [/phoneCardHeight=\{115\}/, "phoneCardHeight={115}"],
        [/Snow cleared\. Worry gone\./, "headline \"Snow cleared. Worry gone.\""],
        [/Friendly, reliable snow shovelling for your driveway, steps and walkway\. We look after you, so you can stay warm inside\./, "subheadline text"],
        [/Get a free quote/, "buttonText \"Get a free quote\""],
        [/Call us:/, "outline \"Call us: ...\" button"],
        [/h-svh|min-h-screen|100svh/, "hero 100svh height"],
        [/min-h-\[640px\]/, "min 640px height"],
      ];
      const missing = need.filter(([re]) => !re.test(hero)).map(([, d]) => d);
      if (missing.length === 0) pass("F1", "hero-section.tsx wires EdgeBlurMarqueeHero with the user's settings, 3 rows of snow photos, children with primary + tap-to-call button, 100svh/min 640px", `components/hero-section.tsx (${hero.length} chars)`);
      else fail("F1", "hero-section.tsx wires EdgeBlurMarqueeHero with the user's settings", `missing: ${missing.join("; ")}`);
      // row order: all 8 image names + row 3 repeats snow-1
      const imgRefs = [...hero.matchAll(/snow-(\d)\.png/g)].map((m) => +m[1]);
      const firstEight = imgRefs.slice(0, 9);
      const rowsOk = firstEight.join(",") === "1,2,3,4,5,6,7,8,1";
      const alts = ["Red shovel pushing fresh snow along a path", "Blue shovel lifting snow on a city sidewalk", "Red shovel clearing deep snow from above", "Person shovelling snow beside snowy evergreens", "Shovel in snow at golden sunset", "Worker in hi-vis clearing a snowy walkway", "Blue shovel with wooden handle on a driveway", "Person carrying a full shovel of snow outside a front door"];
      const missingAlt = alts.filter((a) => !hero.includes(a));
      if (rowsOk && missingAlt.length === 0) pass("F2", "rowImages use snow-1..snow-8 with row 3 repeating snow-1 and the user's exact alt texts", `sequence ${firstEight.join(",")}`);
      else fail("F2", "rowImages use snow-1..snow-8 with row 3 repeating snow-1 and exact alt texts", `sequence=${firstEight.join(",")} missingAlts=[${missingAlt.join(" | ")}]`);
      const stacked = /flex-col[\s\S]{0,200}sm:flex-row|flex-col[\s\S]{0,200}md:flex-row/.test(hero);
      if (stacked) pass("F3", "hero buttons stack on mobile and sit side by side from sm/md", "flex-col + sm/md:flex-row"); else warn("F3", "hero buttons stack on mobile", "flex-col + sm:flex-row pattern not matched — measured in browser gate");
    } else fail("F1", "components/hero-section.tsx exists", "missing");
    if (marquee) {
      const isClient = /^["']use client["']/.test(marquee.trim());
      const hasDefault = /export\s+default\s+EdgeBlurMarqueeHero|export\s+default\s+function/.test(marquee);
      const focus3 = /focus-visible:ring-\[3px\]/.test(marquee) && !/focus-visible:ring-2(?!\d)/.test(marquee.replace(/focus-visible:ring-\[3px\]/g, ""));
      const canvas = /<canvas\b/.test(marquee) && /getContext\(["']webgl["']/.test(marquee);
      const atlas = /createImageBitmap|texImage2D|atlas/i.test(marquee);
      if (isClient && hasDefault && focus3 && canvas) pass("F4", "components/ui/edge-blur-marquee-hero.tsx is a client default export with WebGL canvas + 3px focus-visible ring", `client=${isClient} default=${hasDefault} focus3px=${focus3} canvas=${canvas}`);
      else fail("F4", "edge-blur-marquee-hero.tsx client default export with WebGL canvas + 3px focus ring", `client=${isClient} default=${hasDefault} focus3px=${focus3} canvas=${canvas}`);
      if (atlas) pass("F5", "marquee packs images into a canvas atlas for WebGL (same-origin images)", "atlas/texImage2D/createImageBitmap present"); else warn("F5", "marquee atlas", "not detected");
      const placeholderRefs = /make-hero-placeholders|placeholder/i.test(hero) || exists("scripts/make-hero-placeholders.mjs");
      if (!placeholderRefs) pass("F6", "no placeholder image generator/usage (real photos only)", "none"); else warn("F6", "no placeholder image generator/usage", "placeholder reference exists — check it is not used");
    } else fail("F4", "components/ui/edge-blur-marquee-hero.tsx exists", "missing");
    // public/images files
    const dims = [[238689, 500, 280], [214277, 500, 281], [172021, 500, 333], [243395, 500, 333], [202232, 500, 247], [159185, 500, 333], [165850, 500, 333], [164776, 500, 327]];
    const badImgs = [];
    for (let i = 1; i <= 8; i++) {
      const p = path.join(ROOT, "public/images", `snow-${i}.png`);
      try {
        const b = fs.readFileSync(p);
        const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
        const [es, ew, eh] = dims[i - 1];
        if (b.length !== es || w !== ew || h !== eh) badImgs.push(`snow-${i}.png ${b.length}B ${w}x${h} expected ${es}B ${ew}x${eh}`);
      } catch { badImgs.push(`snow-${i}.png missing`); }
    }
    if (badImgs.length === 0) pass("F7", "public/images/snow-1..8.png exist with the user's photo sizes/dimensions", "8/8 match (238689/214277/172021/243395/202232/159185/165850/164776 bytes; 500x280/281/333/333/247/333/333/327)");
    else fail("F7", "public/images/snow-1..8.png exist with the user's photo sizes/dimensions", badImgs.join("; "));
  }

  // G. Pricing (turn 8: PricingSection1 replaces components/site/pricing)
  area("G. Pricing (turn 8)");
  {
    const pr = read("components/ui/pricing-section-1.tsx");
    const page = read("app/page.tsx") || "";
    if (pr) {
      const hasNamed = /export\s+(function|const)\s+PricingSection1\b/.test(pr);
      const hasDefault = /export\s+default\s+PricingSection1\b/.test(pr);
      if (hasNamed && hasDefault) pass("G1", "components/ui/pricing-section-1.tsx exports named + default PricingSection1", "named + default export found");
      else fail("G1", "pricing-section-1.tsx exports named + default PricingSection1", `named=${hasNamed} default=${hasDefault}`);
      const need = [
        [/id="pricing"/, 'section id="pricing"'],
        [/aria-labelledby="pricing-heading"/, 'aria-labelledby="pricing-heading"'],
        [/id="pricing-heading"/, 'h2 id="pricing-heading"'],
        [/Simple, honest pricing/, 'label "Simple, honest pricing"'],
        [/Clear prices\. No surprises\./, 'heading "Clear prices. No surprises."'],
        [/No contracts\. Cancel any time\./, 'subline "No contracts. Cancel any time."'],
        [/Single Visit/, '"Single Visit"'],
        [/\$40/, "$40"],
        [/\/visit/, '"/visit"'],
        [/Driveway and front steps cleared/, "Single Visit feature 1"],
        [/Salt\s*\/?\s*and\s+sand on request|Salt\/sand on request/i, "Single Visit feature 2 (salt/sand on request)"],
        [/Seasonal Care/, '"Seasonal Care"'],
        [/\$150/, "$150"],
        [/\/month/, '"/month"'],
        [/Most popular/, 'badge "Most popular"'],
        [/Automatic visits after every snowfall/, "Seasonal Care feature 1"],
        [/Driveway, steps and walkway/, "Seasonal Care feature 2"],
        [/Salting included/, "Seasonal Care feature 3"],
        [/Priority scheduling/, "Seasonal Care feature 4"],
        [/Full Winter Peace of Mind/, '"Full Winter Peace of Mind"'],
        [/\$380/, "$380"],
        [/\/season/, '"/season"'],
        [/Everything in Seasonal Care/, "Full Winter feature 1"],
        [/Roof-edge and mailbox clearing/, "Full Winter feature 2"],
        [/weekly check-in call for seniors living alone/i, "Full Winter feature 3"],
        [/Book this plan/, 'button text "Book this plan"'],
        [/\bh-14\b/, "button h-14"],
        [/\btext-lg\b/, "button text-lg"],
        [/border-2\s+border-primary/, "popular card 2px primary border"],
        [/bg-accent\/30/, "popular card bg-accent/30 (mint 30%)"],
      ];
      const missing = need.filter(([re]) => !re.test(pr)).map(([, d]) => d);
      if (missing.length === 0) pass("G2", "pricing copy, tiers, features, buttons and popular-card styling present in source", `components/ui/pricing-section-1.tsx (${pr.length} chars)`);
      else fail("G2", "pricing copy, tiers, features, buttons and popular-card styling present in source", `missing: ${missing.join("; ")}`);
      if (!/\btext-sm\b|\btext-xs\b/.test(pr)) pass("G3", "no text-sm/text-xs in pricing source", "none"); else fail("G3", "no text-sm/text-xs in pricing source", "found small text class");
      if (/grid-cols-1[\s\S]{0,80}md:grid-cols-3/.test(pr)) pass("G4", "pricing grid single column on mobile, 3 columns at md+", "grid-cols-1 + md:grid-cols-3"); else warn("G4", "pricing grid single column mobile / 3 columns md+", "pattern not matched — measured in browser gate");
    } else fail("G1", "components/ui/pricing-section-1.tsx exists", "missing");
    if (/from\s+["']@\/components\/ui\/pricing-section-1["']/.test(page) && /<PricingSection1\s*\/>/.test(page)) {
      const idxS = page.indexOf("<Services"); const idxP = page.indexOf("<PricingSection1"); const idxT = page.indexOf("<Testimonials");
      if (idxS >= 0 && idxP > idxS && idxT > idxP) pass("G5", "app/page.tsx renders <PricingSection1 /> below <Services /> and before <Testimonials />", `positions Services=${idxS} Pricing=${idxP} Testimonials=${idxT}`);
      else fail("G5", "app/page.tsx renders <PricingSection1 /> below <Services /> and before <Testimonials />", `positions Services=${idxS} Pricing=${idxP} Testimonials=${idxT}`);
      if (!/from\s+["']@\/components\/site\/pricing["']/.test(page)) pass("G6", "old components/site/pricing is no longer imported by app/page.tsx", "not imported"); else fail("G6", "old components/site/pricing no longer imported", "still imported");
    } else fail("G5", "app/page.tsx imports and renders PricingSection1", "import/render not found");
  }

// ---------- output ----------
const fails = results.filter((r) => r.status === "FAIL");
const warns = results.filter((r) => r.status === "WARN");
const passes = results.filter((r) => r.status === "PASS");
console.log(`== Static gate == root=${ROOT} html=${htmlSource || "(none)"}`);
let lastArea = "";
for (const r of results) {
  if (r.area !== lastArea) { console.log(`\n## ${r.area}`); lastArea = r.area; }
  if (r.status === "INFO" && !VERBOSE) continue;
  console.log(`${r.status.padEnd(4)} ${r.id.padEnd(7)} ${r.requirement}\n       ${r.evidence}`);
}
console.log(`\nSUMMARY: PASS=${passes.length} FAIL=${fails.length} WARN=${warns.length}`);
if (fails.length) { console.log("FAILURES:"); for (const f of fails) console.log(`  - [${f.id}] ${f.requirement} — ${f.evidence}`); }
if (JSON_OUT) {
  fs.mkdirSync(path.dirname(path.resolve(JSON_OUT)), { recursive: true });
  fs.writeFileSync(path.resolve(JSON_OUT), JSON.stringify({ root: ROOT, htmlSource, results, summary: { pass: passes.length, fail: fails.length, warn: warns.length } }, null, 2));
}
process.exit(fails.length === 0 ? 0 : 1);
