#!/usr/bin/env node
// WCAG contrast checker for the Antony Helping Hand colour tokens.
// Usage: node .test-out/harness/contrast.mjs [--css app/globals.css] [--json out.json] [--quiet]
// Exit 0 = all required checks pass, 1 = at least one required check fails.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// ---------- colour parsing ----------
function clamp01(v) { return Math.min(1, Math.max(0, v)); }

function hexToRgb(hex) {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length === 8) h = h.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}
function rgbToHex({ r, g, b }) {
  const to = (v) => Math.round(clamp01(v / 255) * 255).toString(16).padStart(2, "0");
  return ("#" + to(r) + to(g) + to(b)).toUpperCase();
}
function rgbString({ r, g, b }) { return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`; }

function linearFromSrgb8(v) { return v / 255; }
function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function linearToSrgb(c) { c = clamp01(c); return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }

function parseOklch(inner) {
  const m = inner.trim().match(/^([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*[\d.]+%?)?$/);
  if (!m) return null;
  let L = m[1].endsWith("%") ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
  const C = parseFloat(m[2]);
  const h = (parseFloat(m[3]) * Math.PI) / 180;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, mm = m_ ** 3, s = s_ ** 3;
  const lr = 4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s;
  return { r: linearToSrgb(lr) * 255, g: linearToSrgb(lg) * 255, b: linearToSrgb(lb) * 255 };
}
function parseHsl(inner) {
  const m = inner.trim().match(/^([\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%(?:\s*\/\s*[\d.]+%?)?$/);
  if (!m) return null;
  const h = parseFloat(m[1]) / 360, s = parseFloat(m[2]) / 100, l = parseFloat(m[3]) / 100;
  const hue2rgb = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  if (s === 0) { const v = l * 255; return { r: v, g: v, b: v }; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return { r: hue2rgb(p, q, h + 1 / 3) * 255, g: hue2rgb(p, q, h) * 255, b: hue2rgb(p, q, h - 1 / 3) * 255 };
}
function parseColor(value) {
  if (!value) return null;
  const v = String(value).trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(v)) return hexToRgb(v);
  const rgb = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (rgb) return { r: +rgb[1], g: +rgb[2], b: +rgb[3] };
  const ok = v.match(/^oklch\((.*)\)$/i);
  if (ok) return parseOklch(ok[1]);
  const hsl = v.match(/^hsla?\((.*)\)$/i);
  if (hsl) return parseHsl(hsl[1]);
  return null;
}

// ---------- WCAG ----------
function luminance(rgb) {
  const f = (v) => srgbToLinear(v / 255);
  return 0.2126 * f(rgb.r) + 0.7152 * f(rgb.g) + 0.0722 * f(rgb.b);
}
function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}
function levelFor(ratio) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large/UI";
  return "FAIL";
}
function meets(ratio, min) {
  if (min === "AAA") return ratio >= 7;
  if (min === "AA") return ratio >= 4.5;
  if (min === "UI") return ratio >= 3;
  return false;
}

// ---------- CSS variable extraction ----------
function extractVars(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const vars = {};
  const blocks = [];
  // find :root { ... } blocks (not .dark)
  const re = /(^|[}\s,;])(:root)\s*\{/g;
  let m;
  while ((m = re.exec(clean))) {
    let i = re.lastIndex, depth = 1, start = i;
    while (i < clean.length && depth > 0) {
      if (clean[i] === "{") depth++;
      else if (clean[i] === "}") depth--;
      i++;
    }
    blocks.push(clean.slice(start, i - 1));
    re.lastIndex = i;
  }
  for (const block of blocks) {
    const decl = /(--[A-Za-z0-9_-]+)\s*:\s*([^;]+);/g;
    let d;
    while ((d = decl.exec(block))) {
      const name = d[1].trim();
      if (!(name in vars)) vars[name] = d[2].trim();
    }
  }
  // resolve var() references
  const resolved = {};
  const resolve = (name, depth = 0) => {
    if (name in resolved) return resolved[name];
    if (depth > 8 || !(name in vars)) return null;
    let v = vars[name];
    const ref = v.match(/^var\(\s*(--[A-Za-z0-9_-]+)\s*(?:,[^)]*)?\)$/);
    if (ref) v = resolve(ref[1], depth + 1);
    resolved[name] = v;
    return v;
  };
  for (const k of Object.keys(vars)) resolve(k);
  return { raw: vars, resolved };
}

// ---------- checks ----------
const REQUIRED_HEX = {
  background: "#F5FAF1",
  surface: "#FFFFFF",
  softAccent: "#CDE8BF",
  midAccent: "#9ACB8F",
  primary: "#1F5130",
  foreground: "#14261A",
  mutedText: "#3E5546",
  ring: "#1F5130",
};

const NAMED_EXPECT = [
  ["--background", "#F5FAF1"],
  ["--card", "#FFFFFF"],
  ["--primary", "#1F5130"],
  ["--primary-foreground", "#FFFFFF"],
  ["--foreground", "#14261A"],
  ["--ring", "#1F5130"],
];
const CANDIDATES = {
  softAccent: ["--accent", "--accent-soft", "--soft-accent", "--secondary", "--mint", "--color-soft-accent"],
  midAccent: ["--accent-mid", "--mid-accent", "--accent-strong", "--accent-mid-foreground", "--mid", "--color-mid-accent"],
  mutedText: ["--muted-foreground", "--muted-text", "--muted"],
};

const PAIRS = [
  { name: "foreground on background", fg: "#14261A", bg: "#F5FAF1", min: "AAA", note: "body text" },
  { name: "foreground on card (surface)", fg: "#14261A", bg: "#FFFFFF", min: "AAA", note: "body text on cards" },
  { name: "muted text on background", fg: "#3E5546", bg: "#F5FAF1", min: "AA", note: "muted text must pass AA on background" },
  { name: "muted text on card", fg: "#3E5546", bg: "#FFFFFF", min: "AA", note: "muted text on cards" },
  { name: "white on primary", fg: "#FFFFFF", bg: "#1F5130", min: "AAA", note: "button text" },
  { name: "foreground on soft accent", fg: "#14261A", bg: "#CDE8BF", min: "AAA", note: "body text on soft mint" },
  { name: "foreground on mid accent", fg: "#14261A", bg: "#9ACB8F", min: "AA", note: "body text on mid mint" },
  { name: "primary text on background", fg: "#1F5130", bg: "#F5FAF1", min: "AA", note: "links on page background" },
  { name: "primary text on card", fg: "#1F5130", bg: "#FFFFFF", min: "AA", note: "links on cards" },
  { name: "primary text on soft accent", fg: "#1F5130", bg: "#CDE8BF", min: "AA", note: "links on soft mint" },
  { name: "primary text on mid accent", fg: "#1F5130", bg: "#9ACB8F", min: "AA", note: "links on mid mint" },
  { name: "muted text on soft accent", fg: "#3E5546", bg: "#CDE8BF", min: "AA", note: "muted text on soft mint" },
  { name: "focus ring on background (non-text)", fg: "#1F5130", bg: "#F5FAF1", min: "UI", note: "3px focus outline visibility" },
  { name: "focus ring on card (non-text)", fg: "#1F5130", bg: "#FFFFFF", min: "UI", note: "3px focus outline visibility" },
  { name: "focus ring on soft accent (non-text)", fg: "#1F5130", bg: "#CDE8BF", min: "UI", note: "3px focus outline visibility" },
];

const FORBIDDEN = [
  { name: "white text on mid accent", fg: "#FFFFFF", bg: "#9ACB8F" },
  { name: "white text on soft accent", fg: "#FFFFFF", bg: "#CDE8BF" },
  { name: "mid accent text on background", fg: "#9ACB8F", bg: "#F5FAF1" },
  { name: "mid accent text on card", fg: "#9ACB8F", bg: "#FFFFFF" },
];

export function evaluateContrast(cssPathArg) {
  const cssPath = path.resolve(cssPathArg);
  const failures = [];
  const report = { cssPath, cssFound: false, variables: {}, namedMapping: [], valuePresence: [], pairs: [], forbidden: [], derivedPairs: [], failures: [] };

  // 1. Required contrast pairs (independent of CSS)
  for (const p of PAIRS) {
    const fg = parseColor(p.fg), bg = parseColor(p.bg);
    const ratio = contrast(fg, bg);
    const pass = meets(ratio, p.min);
    report.pairs.push({ ...p, ratio: Math.round(ratio * 100) / 100, level: levelFor(ratio), pass });
    if (!pass) failures.push(`contrast ${p.name}: ${ratio.toFixed(2)}:1 below ${p.min}`);
  }
  for (const p of FORBIDDEN) {
    const ratio = contrast(parseColor(p.fg), parseColor(p.bg));
    report.forbidden.push({ ...p, ratio: Math.round(ratio * 100) / 100, level: levelFor(ratio), safeAsText: ratio >= 4.5 });
  }

  // 2. CSS token checks
  if (fs.existsSync(cssPath)) {
    report.cssFound = true;
    const css = fs.readFileSync(cssPath, "utf8");
    const { raw, resolved } = extractVars(css);
    const hexOf = (name) => {
      const v = resolved[name];
      if (!v) return null;
      const c = parseColor(v);
      return c ? rgbToHex(c) : null;
    };
    report.variables = Object.fromEntries(Object.keys(raw).map((k) => [k, { raw: raw[k], hex: hexOf(k) }]));

    for (const [name, expected] of NAMED_EXPECT) {
      const actual = hexOf(name);
      const pass = actual === expected;
      report.namedMapping.push({ name, expected, actual, pass });
      if (!pass) failures.push(`token ${name}: expected ${expected}, got ${actual || "missing"}`);
    }
    for (const [key, hex] of Object.entries(REQUIRED_HEX)) {
      const names = Object.keys(raw).filter((n) => hexOf(n) === hex);
      let pass = names.length > 0;
      let detail = names.join(", ") || "not found in :root";
      if (CANDIDATES[key]) {
        const cand = CANDIDATES[key].find((n) => hexOf(n) === hex);
        if (cand) detail = `${cand} (${names.join(", ")})`;
        else if (names.length) detail = `found only as ${names.join(", ")}`;
        else pass = false;
      }
      report.valuePresence.push({ key, hex, pass, detail });
      if (!pass) failures.push(`token value ${key} ${hex} not found in :root`);
    }

    // Derived semantic pairs actually defined by the scaffold
    const derived = [
      ["--secondary-foreground", "--secondary", "AA"],
      ["--accent-foreground", "--accent", "AA"],
      ["--destructive-foreground", "--destructive", "AA"],
      ["--muted-foreground", "--muted", "AA"],
      ["--muted-foreground", "--background", "AA"],
      ["--card-foreground", "--card", "AA"],
      ["--popover-foreground", "--popover", "AA"],
      ["--ring", "--background", "UI"],
      ["--ring", "--card", "UI"],
      ["--primary-foreground", "--primary", "AA"],
      ["--secondary-foreground", "--background", "AA"],
    ];
    for (const [fgName, bgName, min] of derived) {
      if (!(fgName in raw) || !(bgName in raw)) continue;
      const fgv = resolved[fgName], bgv = resolved[bgName];
      const fg = parseColor(fgv), bg = parseColor(bgv);
      if (!fg || !bg) { report.derivedPairs.push({ fgName, bgName, min, skipped: true, reason: "unparseable colour" }); continue; }
      const ratio = contrast(fg, bg);
      const pass = meets(ratio, min);
      report.derivedPairs.push({ fgName, bgName, fg: rgbToHex(fg), bg: rgbToHex(bg), min, ratio: Math.round(ratio * 100) / 100, level: levelFor(ratio), pass });
      if (!pass) failures.push(`derived contrast ${fgName} on ${bgName}: ${ratio.toFixed(2)}:1 below ${min}`);
    }
  } else {
    failures.push(`globals.css not found at ${cssPath}`);
  }
  report.failures = failures;
  return report;
}

export function formatContrast(report) {
  const out = [];
  out.push("== WCAG contrast check ==");
  out.push(`css: ${report.cssPath} (${report.cssFound ? "found" : "MISSING"})`);
  out.push("\n-- required token pairs (spec colours) --");
  for (const p of report.pairs) out.push(`${p.pass ? "PASS" : "FAIL"}  ${p.ratio.toFixed(2).padStart(5)}:1  [${p.min}]  ${p.name} (${p.fg} on ${p.bg})`);
  out.push("\n-- pairs to avoid as text --");
  for (const p of report.forbidden) out.push(`${p.safeAsText ? "ok  " : "AVOID"}  ${p.ratio.toFixed(2).padStart(5)}:1  ${p.name}`);
  if (report.cssFound) {
    out.push("\n-- named token mapping --");
    for (const m of report.namedMapping) out.push(`${m.pass ? "PASS" : "FAIL"}  ${m.name} = ${m.actual || "missing"} (expected ${m.expected})`);
    out.push("\n-- required token values in :root --");
    for (const v of report.valuePresence) out.push(`${v.pass ? "PASS" : "FAIL"}  ${v.key} ${v.hex} -> ${v.detail}`);
    out.push("\n-- derived pairs from globals.css --");
    for (const d of report.derivedPairs) {
      if (d.skipped) { out.push(`SKIP  ${d.fgName} on ${d.bgName} (${d.reason})`); continue; }
      out.push(`${d.pass ? "PASS" : "FAIL"}  ${d.ratio.toFixed(2).padStart(5)}:1  [${d.min}]  ${d.fgName} (${d.fg}) on ${d.bgName} (${d.bg})`);
    }
  }
  out.push(`\nRESULT: ${report.failures.length === 0 ? "PASS" : "FAIL"} (${report.failures.length} failure${report.failures.length === 1 ? "" : "s"})`);
  for (const f of report.failures) out.push("  - " + f);
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const getArg = (flag, def) => { const i = args.indexOf(flag); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
  const cssPath = getArg("--css", "app/globals.css");
  const jsonPath = getArg("--json", "");
  const quiet = args.includes("--quiet");
  const report = evaluateContrast(cssPath);
  if (!quiet) console.log(formatContrast(report));
  if (jsonPath) {
    fs.mkdirSync(path.dirname(path.resolve(jsonPath)), { recursive: true });
    fs.writeFileSync(path.resolve(jsonPath), JSON.stringify(report, null, 2));
  }
  process.exit(report.failures.length === 0 ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
