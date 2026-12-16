// Browser acceptance gate for Antony Helping Hand.
// Runs under node_repl (Chromium launch from pwsh sandbox fails with spawn EPERM).
// Usage from node_repl:
//   const pw = reqc('playwright');
//   const mod = await import('file:///C:/dsh site builder/.test-out/harness/browser-test.mjs');
//   const report = await mod.runBrowserTests({ pw, baseUrl: 'http://127.0.0.1:3100', outDir: 'C:/dsh site builder/.test-out' });
// Exit code equivalent: report.summary.fail === 0.

import fs from "node:fs";
import path from "node:path";

const CHROME_CANDIDATES = [
  "C:/Users/User/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe",
  "C:/Users/User/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
];
const EXPECTED_404 = [/\/favicon\.ico$/i, /\/apple-touch-icon/i, /\/icon\.(png|svg|ico)$/i, /\/robots\.txt$/i, /\/manifest\.webmanifest$/i];
const EXPECTED_404_DEV = [/\/_next\/static\/.*\.map$/i];

function pickChrome() {
  for (const c of CHROME_CANDIDATES) { try { if (fs.existsSync(c)) return c; } catch { /* ignore */ } }
  return undefined;
}

const contrastHelpers = `
function parseRgb(s){ const m=String(s).match(/rgba?\\(([^)]+)\\)/); if(!m) return null; const p=m[1].split(/[\\s,\\/]+/).filter(Boolean).map(Number); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; }
function lum(c){ const f=v=>{v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
function ratio(a,b){ const la=lum(a),lb=lum(b); return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05); }
function blend(top,bot){ const a=top.a; return {r:top.r*a+bot.r*(1-a), g:top.g*a+bot.g*(1-a), b:top.b*a+bot.b*(1-a), a:1}; }
function effBg(el){ let node=el; let acc=null; const layers=[]; while(node && node.nodeType===1){ const cs=getComputedStyle(node); const c=parseRgb(cs.backgroundColor); const hasImg=cs.backgroundImage && cs.backgroundImage!=='none'; layers.push({c,hasImg,tag:node.tagName}); if(c && c.a>0){ acc = acc? blend(acc,c): c; if(acc.a>=0.999) break; } if(hasImg) return {gradient:true, color:acc}; node=node.parentElement; } if(!acc) return {gradient:false,color:{r:255,g:255,b:255,a:1}}; if(acc.a<1) acc=blend(acc,{r:255,g:255,b:255,a:1}); return {gradient:layers.some(l=>l.hasImg), color:acc}; }
function describe(el){ if(!el) return 'null'; const id=el.id?'#'+el.id:''; const cls=(el.getAttribute('class')||'').split(/\\s+/).filter(Boolean).slice(0,3).map(c=>'.'+c).join(''); const txt=(el.innerText||el.textContent||'').replace(/\\s+/g,' ').trim().slice(0,40); return el.tagName.toLowerCase()+id+cls+(txt?' "'+txt+'"':''); }
`;

function buildEvalScripts() {
  return {
    heroAudit: `(() => {
      const out = {};
      const hero = document.querySelector('#hero') || document.querySelector('section');
      if (!hero) return { present: false };
      out.present = true;
      out.id = hero.id;
      out.labelledby = hero.getAttribute('aria-labelledby');
      const hr = hero.getBoundingClientRect();
      out.height = Math.round(hr.height);
      out.top = Math.round(hr.top);
      out.viewportH = window.innerHeight;
      // inner height wrapper (h-svh min-h-[640px])
      const inner = hero.firstElementChild;
      out.innerHeight = inner ? Math.round(inner.getBoundingClientRect().height) : null;
      out.innerClass = inner ? (inner.getAttribute('class') || '') : '';
      // marquee region
      const region = hero.querySelector('[role="region"][aria-roledescription]') || hero.querySelector('[role="region"]');
      out.region = region ? { role: region.getAttribute('role'), roledesc: region.getAttribute('aria-roledescription'), label: region.getAttribute('aria-label'), tabindex: region.getAttribute('tabindex'), keyshortcuts: region.getAttribute('aria-keyshortcuts'), describedby: region.getAttribute('aria-describedby'), tabindexValue: region.tabIndex, outlineClass: (region.getAttribute('class') || '').includes('focus-visible:ring-[3px]') } : null;
      const canvas = hero.querySelector('canvas');
      out.canvas = canvas ? { width: canvas.width, height: canvas.height, cssW: Math.round(canvas.getBoundingClientRect().width), cssH: Math.round(canvas.getBoundingClientRect().height), display: getComputedStyle(canvas).display, ariaHidden: canvas.getAttribute('aria-hidden'), hasWebGL: (() => { try { return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl')); } catch(e) { return false; } })() } : null;
      out.flatImgs = [...hero.querySelectorAll('img')].map(i => ({ src: i.getAttribute('src'), w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height), naturalW: i.naturalWidth, naturalH: i.naturalHeight, complete: i.complete, alt: i.getAttribute('alt') })).slice(0, 12);
      out.srOnlyAlts = [...hero.querySelectorAll('.sr-only li, [class*="sr-only"] li')].map(li => (li.innerText || li.textContent || '').trim());
      out.h1 = [...hero.querySelectorAll('h1')].map(h => ({ text: (h.innerText || '').replace(/\\s+/g, ' ').trim(), fs: parseFloat(getComputedStyle(h).fontSize), fw: getComputedStyle(h).fontWeight, id: h.id, color: getComputedStyle(h).color }));
      out.headlineText = (hero.innerText || '').replace(/\\s+/g, ' ');
      const heroButtons = [...hero.querySelectorAll('a, button')].filter(el => el.getBoundingClientRect().height > 0).map(el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { tag: el.tagName, text: (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 60), href: el.getAttribute('href'), w: Math.round(r.width), h: Math.round(r.height), fs: parseFloat(cs.fontSize), bg: cs.backgroundColor, color: cs.color, top: Math.round(r.top), left: Math.round(r.left) }; });
      out.buttons = heroButtons;
      // phone card
      const phoneCard = hero.querySelector('[class*="rounded"][style*="width"], [data-phone-card]');
      const allPhoneLike = [...hero.querySelectorAll('*')].filter(el => { const r = el.getBoundingClientRect(); return Math.abs(r.width - 150) < 2 && Math.abs(r.height - 115) < 2; }).length;
      out.phoneCardLike150x115 = allPhoneLike;
      out.phoneCardProp = !!phoneCard;
      return out;
    })()`,

    pricingAudit: `(() => {
      ${contrastHelpers}
      const sec = document.querySelector('#pricing');
      if (!sec) return { present: false };
      const out = { present: true, id: sec.id, labelledby: sec.getAttribute('aria-labelledby'), text: (sec.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 900) };
      const h2 = sec.querySelector('h2');
      out.h2 = h2 ? { id: h2.id, text: (h2.innerText || '').replace(/\\s+/g, ' ').trim(), fs: parseFloat(getComputedStyle(h2).fontSize), fw: getComputedStyle(h2).fontWeight } : null;
      // section order in DOM among main sections
      const secs = [...document.querySelectorAll('main > section, body > section')];
      const ids = secs.map(s => s.id || s.getAttribute('aria-labelledby') || '?');
      out.sectionOrder = ids;
      const idx = secs.indexOf(sec);
      out.prevId = idx > 0 ? (secs[idx - 1].id || '?') : null;
      out.nextId = idx >= 0 && idx < secs.length - 1 ? (secs[idx + 1].id || '?') : null;
      // header block text lines
      const headerEl = sec.querySelector('.max-w-3xl') || sec.firstElementChild && sec.firstElementChild.firstElementChild;
      out.headerText = headerEl ? (headerEl.innerText || '').replace(/\\s+/g, ' ').trim() : '';
      // cards
      const cards = [...sec.querySelectorAll('li.flex > *, ul[role="list"] > li > *')].filter((el, i, arr) => arr.indexOf(el) === i && el.querySelector('h3'));
      out.cardCount = cards.length;
      out.cards = cards.map((card) => {
        const cs = getComputedStyle(card);
        const r = card.getBoundingClientRect();
        const h3 = card.querySelector('h3');
        const btn = card.querySelector('a[data-slot="button"], a, button');
        const br = btn ? btn.getBoundingClientRect() : null;
        const bcs = btn ? getComputedStyle(btn) : null;
        const featLis = [...card.querySelectorAll('ul[role="list"] li')];
        const bgInfo = effBg(card);
        const bg = parseRgb(cs.backgroundColor);
        // blend card bg over what's behind it
        let parent = card.parentElement, behind = null;
        while (parent && !behind) { const pc = parseRgb(getComputedStyle(parent).backgroundColor); if (pc && pc.a > 0.99) behind = pc; parent = parent.parentElement; }
        if (!behind) behind = { r: 245, g: 250, b: 241, a: 1 };
        const eff = bg ? blend(bg.a < 1 ? bg : bg, behind) : behind;
        const priceEl = [...card.querySelectorAll('span')].find(s => /^\\$\\d+/.test((s.innerText || '').trim()));
        const periodEl = [...card.querySelectorAll('span')].find(s => /^\\//.test((s.innerText || '').trim()));
        const badge = card.querySelector('[data-slot="badge"], [class*="badge"]');
        return {
          name: h3 ? (h3.innerText || '').replace(/\\s+/g, ' ').trim() : null,
          nameFs: h3 ? parseFloat(getComputedStyle(h3).fontSize) : null,
          price: priceEl ? priceEl.innerText.trim() : null,
          period: periodEl ? periodEl.innerText.trim() : null,
          badge: badge ? badge.innerText.trim() : null,
          bgRaw: cs.backgroundColor, bgEff: 'rgb(' + Math.round(eff.r) + ',' + Math.round(eff.g) + ',' + Math.round(eff.b) + ')', bgAlpha: bg ? +bg.a.toFixed(3) : null,
          borderWidth: cs.borderTopWidth, borderStyle: cs.borderTopStyle, borderColor: cs.borderTopColor,
          top: Math.round(r.top + window.scrollY), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height),
          btn: btn ? { tag: btn.tagName, text: (btn.innerText || '').replace(/\\s+/g, ' ').trim(), href: btn.getAttribute('href'), h: Math.round(br.height), w: Math.round(br.width), fs: parseFloat(bcs.fontSize), bg: bcs.backgroundColor, color: bcs.color } : null,
          features: featLis.map(li => { const liCs = getComputedStyle(li); const span = li.querySelector('span'); const scs = span ? getComputedStyle(span) : liCs; const fg = parseRgb(scs.color); const bgc = effBg(li); const rr = (fg && bgc.color) ? +ratio(fg, bgc.color).toFixed(2) : null; return { text: (li.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 60), fs: parseFloat(scs.fontSize), color: scs.color, contrast: rr }; }),
          cardTextContrast: (() => { const items = [h3, priceEl, periodEl].filter(Boolean); return items.map(el => { const c = parseRgb(getComputedStyle(el).color); return c ? +ratio(c, eff).toFixed(2) : null; }); })(),
        };
      });
      return out;
    })()`,

    pageAudit: `(() => {
      ${contrastHelpers}
      const out = {};
      const vw = window.innerWidth, vh = window.innerHeight;
      out.viewport = { w: vw, h: vh };
      out.scrollWidth = document.documentElement.scrollWidth;
      out.overflowX = document.documentElement.scrollWidth > vw + 1;
      out.lang = document.documentElement.lang;
      out.title = document.title;

      // body text metrics
      const bodyCs = getComputedStyle(document.body);
      const bodyFs = parseFloat(bodyCs.fontSize);
      const bodyLh = bodyCs.lineHeight === 'normal' ? null : parseFloat(bodyCs.lineHeight);
      out.body = { fontSize: bodyFs, lineHeight: bodyLh, lineHeightRatio: bodyLh ? +(bodyLh / bodyFs).toFixed(2) : null, fontFamily: bodyCs.fontFamily.slice(0, 80) };

      // all text elements: compute effective fg/bg contrast and font size
      const textEls = [...document.querySelectorAll('body *')].filter(el => {
        if (['SCRIPT','STYLE','NOSCRIPT','SVG','PATH'].includes(el.tagName)) return false;
        if (el.closest('svg')) return false;
        if (el.getAttribute('aria-hidden') === 'true') return false;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
        // has direct visible text
        const direct = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim().length > 0).map(n => n.textContent.trim()).join(' ');
        return direct.length > 0;
      });
      const contrastIssues = [];
      const smallText = [];
      const gradientTexts = [];
      let minTextFs = 99;
      for (const el of textEls) {
        const cs = getComputedStyle(el);
        const fsPx = parseFloat(cs.fontSize);
        const fw = parseInt(cs.fontWeight, 10) || 400;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        minTextFs = Math.min(minTextFs, fsPx);
        const fg = parseRgb(cs.color);
        if (!fg) continue;
        const bgInfo = effBg(el);
        const fgBlend = fg.a < 1 && bgInfo.color ? blend(fg, bgInfo.color) : fg;
        const r = bgInfo.color ? ratio(fgBlend, bgInfo.color) : null;
        const large = fsPx >= 24 || (fsPx >= 18.66 && fw >= 700);
        const need = large ? 3 : 4.5;
        const entry = { el: describe(el), fs: fsPx, fw, color: cs.color, bg: bgInfo.color ? 'rgb(' + Math.round(bgInfo.color.r) + ',' + Math.round(bgInfo.color.g) + ',' + Math.round(bgInfo.color.b) + ')' : null, ratio: r == null ? null : +r.toFixed(2), gradient: !!bgInfo.gradient, text: (el.innerText || el.textContent || '').trim().slice(0, 50) };
        if (bgInfo.gradient) { gradientTexts.push(entry); if (r != null && r < need) contrastIssues.push({ ...entry, need, why: 'low on gradient-approx' }); }
        else if (r != null && r < need) contrastIssues.push({ ...entry, need });
        if (fsPx < 16) smallText.push({ el: describe(el), fs: fsPx, text: entry.text });
      }
      out.textCount = textEls.length;
      out.minTextFontSize = minTextFs;
      out.contrastIssues = contrastIssues.slice(0, 40);
      out.contrastIssueCount = contrastIssues.length;
      out.gradientTextCount = gradientTexts.length;
      out.smallText = smallText.slice(0, 30);

      // headings
      out.headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => { const cs = getComputedStyle(h); return { tag: h.tagName, text: (h.innerText || '').trim().slice(0, 60), fs: parseFloat(cs.fontSize), fw: cs.fontWeight, visible: h.getBoundingClientRect().height > 0 }; });

      // interactive controls
      const ctrls = [...document.querySelectorAll('a[href], button, [role="button"], summary, input, select, textarea')].filter(el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; });
      out.controls = ctrls.map(el => {
        const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
        const inHeader = !!el.closest('header');
        const isButton = el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || /(^|\\s)(btn|button|cursor-pointer)/.test(el.getAttribute('class') || '') || /bg-primary|bg-secondary|bg-accent/.test(el.getAttribute('class') || '') || /rounded/.test(el.getAttribute('class') || '');
        const txt = (el.innerText || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 60);
        return { tag: el.tagName, text: txt, href: el.getAttribute('href') || null, inHeader, isButton, w: Math.round(r.width), h: Math.round(r.height), fs: parseFloat(cs.fontSize), fw: cs.fontWeight, ariaLabel: el.getAttribute('aria-label'), ariaExpanded: el.getAttribute('aria-expanded'), ariaControls: el.getAttribute('aria-controls'), cls: (el.getAttribute('class') || '').slice(0, 90) };
      });
      // buttons/CTA checks: <button> and CTA links (isButton heuristic), excluding mobile menu panel hidden state handled by visibility
      out.buttonFailures = out.controls.filter(c => c.isButton && (c.h < 52 - 0.5 || c.fs < 18 - 0.1)).map(c => ({ text: c.text, tag: c.tag, h: c.h, fs: c.fs, inHeader: c.inHeader, cls: c.cls }));
      out.linkSmall = out.controls.filter(c => !c.isButton && c.fs < 18 - 0.1).map(c => ({ text: c.text, tag: c.tag, fs: c.fs, href: c.href, cls: c.cls }));
      out.smallTapTargets = out.controls.filter(c => c.h < 44 || c.w < 44).map(c => ({ text: c.text, tag: c.tag, w: c.w, h: c.h, inHeader: c.inHeader, cls: c.cls }));

      // tel links
      out.telLinks = [...document.querySelectorAll('a[href^="tel:"]')].map(a => { const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { href: a.getAttribute('href'), text: (a.innerText || '').replace(/\\s+/g, ' ').trim(), visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden', h: Math.round(r.height), w: Math.round(r.width), fs: parseFloat(cs.fontSize), inHeader: !!a.closest('header'), ariaLabel: a.getAttribute('aria-label'), top: Math.round(r.top) }; });

      // header
      const header = document.querySelector('header');
      if (header) { const cs = getComputedStyle(header); const r = header.getBoundingClientRect(); out.header = { position: cs.position, top: Math.round(r.top), height: Math.round(r.height), sticky: cs.position === 'sticky' || cs.position === 'fixed', zIndex: cs.zIndex, role: header.getAttribute('role'), bg: cs.backgroundColor }; } else out.header = null;

      // landmarks & aria
      out.landmarks = { header: !!document.querySelector('header'), main: !!document.querySelector('main'), footer: !!document.querySelector('footer'), navs: [...document.querySelectorAll('nav')].map(n => ({ label: n.getAttribute('aria-label'), labelledby: n.getAttribute('aria-labelledby'), hidden: n.getBoundingClientRect().height === 0 })) };
      out.mainId = document.querySelector('main') ? document.querySelector('main').id : null;
      out.skipLinks = [...document.querySelectorAll('a[href^="#"]')].filter(a => /skip/i.test(a.innerText || a.textContent || '')).map(a => { const cs = getComputedStyle(a); const r = a.getBoundingClientRect(); return { text: (a.innerText || '').trim(), href: a.getAttribute('href'), top: Math.round(r.top), left: Math.round(r.left), h: Math.round(r.height), w: Math.round(r.width), position: cs.position, transform: cs.transform, clip: cs.clip, visibleInViewport: r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.top < innerHeight && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && !(cs.clip && cs.clip.includes('rect(0')) }; });
      out.ariaHiddenFocusables = [...document.querySelectorAll('[aria-hidden="true"]')].flatMap(h => [...h.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(el => el.tabIndex >= 0).map(el => describe(el))).slice(0, 20);
      out.sections = [...document.querySelectorAll('main > section, main section, body > section')].map(s => ({ id: s.id, label: s.getAttribute('aria-label'), labelledby: s.getAttribute('aria-labelledby'), h: Math.round(s.getBoundingClientRect().height) }));
      out.faq = [...document.querySelectorAll('#faq button[aria-expanded], section[aria-labelledby="faq-heading"] button[aria-expanded]')].map(b => ({ text: (b.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 60), expanded: b.getAttribute('aria-expanded'), controls: b.getAttribute('aria-controls'), controlsExists: b.getAttribute('aria-controls') ? !!document.getElementById(b.getAttribute('aria-controls')) : null, tag: b.tagName }));
      out.details = [...document.querySelectorAll('details')].length;
      out.svgs = { total: document.querySelectorAll('svg').length, notHidden: [...document.querySelectorAll('svg')].filter(s => s.getAttribute('aria-hidden') !== 'true' && !s.getAttribute('aria-label') && !s.getAttribute('role')).length };
      out.menuButtons = [...document.querySelectorAll('header button')].map(b => ({ text: (b.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40), ariaLabel: b.getAttribute('aria-label'), ariaExpanded: b.getAttribute('aria-expanded'), ariaControls: b.getAttribute('aria-controls'), h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width), fs: parseFloat(getComputedStyle(b).fontSize) }));
      return out;
    })()`,

    reducedMotionAudit: `(() => {
      const out = { matches: matchMedia('(prefers-reduced-motion: reduce)').matches, animated: [], smooth: [] };
      const els = [...document.querySelectorAll('body *')].slice(0, 4000);
      for (const el of els) {
        const cs = getComputedStyle(el);
        const ad = cs.animationDuration, td = cs.transitionDuration, an = cs.animationName;
        const parse = (s) => s.split(',').map(x => parseFloat(x) * (x.includes('ms') && !x.includes('s') ? 1 : x.includes('ms') ? 1 : 1));
        const dur = (s) => s.split(',').map(x => { x = x.trim(); return x.endsWith('ms') ? parseFloat(x) : parseFloat(x) * 1000; });
        const maxAd = Math.max(...dur(ad || '0s').map(x => isNaN(x) ? 0 : x)), maxTd = Math.max(...dur(td || '0s').map(x => isNaN(x) ? 0 : x));
        if ((an && an !== 'none' && maxAd > 50) || maxTd > 50) out.animated.push({ el: el.tagName + (el.id ? '#' + el.id : '') + '.' + (el.getAttribute('class') || '').split(/\\s+/).slice(0, 2).join('.'), animation: an, ad, td });
      }
      const html = getComputedStyle(document.documentElement), body = getComputedStyle(document.body);
      out.scrollBehavior = { html: html.scrollBehavior, body: body.scrollBehavior };
      out.animatedCount = out.animated.length;
      return out;
    })()`,

    focusAudit: `(() => {
      const el = document.activeElement;
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const ow = parseFloat(cs.outlineWidth) || 0, os = cs.outlineStyle;
      const shadow = cs.boxShadow && cs.boxShadow !== 'none';
      return { tag: el.tagName, text: (el.innerText || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 60), outlineWidth: ow, outlineStyle: os, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset, boxShadow: shadow ? cs.boxShadow.slice(0, 60) : null, visibleRing: (os !== 'none' && ow >= 3) || shadow, top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), inViewport: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1, w: Math.round(r.width), h: Math.round(r.height) };
    })()`,

    faqState: `(() => [...document.querySelectorAll('#faq button[aria-expanded], section[aria-labelledby="faq-heading"] button[aria-expanded]')].map(b => { const id = b.getAttribute('aria-controls'); const p = id ? document.getElementById(id) : null; return { text: (b.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 50), expanded: b.getAttribute('aria-expanded'), controls: id, controlsExists: id ? !!p : null, panelHidden: p ? (p.hasAttribute('hidden') || getComputedStyle(p).display === 'none' || getComputedStyle(p).visibility === 'hidden' || p.getBoundingClientRect().height === 0) : null, panelH: p ? Math.round(p.getBoundingClientRect().height) : null }; }))()`,
  };
}

function isExpected404(url) { return EXPECTED_404.some((r) => r.test(url)) || EXPECTED_404_DEV.some((r) => r.test(url)); }

export async function runBrowserTests({ pw, baseUrl, outDir, fsOverride, pathOverride, only }) {
  const fsp = fsOverride || fs;
  const pathp = pathOverride || path;
  const screensDir = pathp.join(outDir, "screens");
  const reportsDir = pathp.join(outDir, "reports");
  fsp.mkdirSync(screensDir, { recursive: true });
  fsp.mkdirSync(reportsDir, { recursive: true });

  const report = { baseUrl, startedAt: new Date().toISOString(), browser: null, viewports: {}, results: [], consoleLog: [], summary: { pass: 0, fail: 0, warn: 0 } };
  const add = (id, area, requirement, status, evidence) => { report.results.push({ id, area, requirement, status, evidence }); };
  const pass = (id, area, req, ev) => add(id, area, req, "PASS", ev);
  const fail = (id, area, req, ev) => add(id, area, req, "FAIL", ev);
  const warn = (id, area, req, ev) => add(id, area, req, "WARN", ev);

  const exe = pickChrome();
  const browser = await pw.chromium.launch({ headless: true, executablePath: exe, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  report.browser = { executable: exe, version: browser.version() };
  const S = buildEvalScripts();

  // ---- user's real photos on disk (sizes + PNG IHDR dimensions) ----
  {
    const pubDir = pathp.resolve(outDir, "..", "public", "images");
    const expected = [[238689, 500, 280], [214277, 500, 281], [172021, 500, 333], [243395, 500, 333], [202232, 500, 247], [159185, 500, 333], [165850, 500, 333], [164776, 500, 327]];
    const bad = [], okList = [];
    for (let i = 1; i <= 8; i++) {
      const f = pathp.join(pubDir, `snow-${i}.png`);
      try {
        const b = fsp.readFileSync(f);
        const sig = b.slice(0, 8).toString("hex");
        const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
        const [es, ew, eh] = expected[i - 1];
        if (sig !== "89504e470d0a1a0a" || b.length !== es || w !== ew || h !== eh) bad.push(`snow-${i}.png size=${b.length} (exp ${es}) ${w}x${h} (exp ${ew}x${eh}) sig=${sig}`);
        else okList.push(`snow-${i}.png ${b.length}B ${w}x${h}`);
      } catch (e) { bad.push(`snow-${i}.png missing/unreadable: ${String(e).slice(0, 60)}`); }
    }
    if (bad.length === 0) pass("H0", "assets", "public/images/snow-1..8.png are the user's photos (exact byte sizes + PNG 500px widths/heights 280/281/333/333/247/333/333/327)", okList.join("; "));
    else fail("H0", "assets", "public/images/snow-1..8.png are the user's photos (exact byte sizes + PNG dimensions)", bad.join("; "));
  }

  const ALL_VP = [
    { name: "desktop", width: 1280, height: 900 },
    { name: "mobile390", width: 390, height: 844 },
    { name: "mobile375", width: 375, height: 812 },
  ];
  const VIEWPORTS = only === "desktop" ? ALL_VP.filter((v) => v.name === "desktop") : only === "mobile" ? ALL_VP.filter((v) => v.name.startsWith("mobile")) : ALL_VP.some((v) => v.name === only) ? ALL_VP.filter((v) => v.name === only) : ALL_VP;

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    const consoleErrors = [], consoleWarnings = [], pageErrors = [], failedReqs = [], badResponses = [], imageResponses = [];
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push({ text: m.text().slice(0, 300), loc: m.location() }); else if (m.type() === "warning") consoleWarnings.push(m.text().slice(0, 200)); });
    page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 300)));
    page.on("requestfailed", (r) => failedReqs.push({ url: r.url(), err: r.failure() ? r.failure().errorText : "?" }));
    page.on("response", (r) => {
      if (r.status() >= 400) badResponses.push({ url: r.url(), status: r.status() });
      if (/\/images\/snow-\d+\.png/.test(r.url())) imageResponses.push({ url: r.url().replace(/^https?:\/\/[^/]+/, ""), status: r.status() });
    });

    const resp = await page.goto(baseUrl + "/", { waitUntil: "networkidle", timeout: 45000 }).catch((e) => null);
    if (!resp) { fail("B0", vp.name, "page loads", "goto failed: " + baseUrl); await ctx.close(); continue; }
    await page.waitForTimeout(400);
    const area = vp.name;
    if (resp.status() === 200) pass("B0", area, "GET / returns 200", `HTTP ${resp.status()} ${resp.url()}`); else fail("B0", area, "GET / returns 200", `HTTP ${resp.status()}`);

    const audit = await page.evaluate(S.pageAudit);
    report.viewports[vp.name] = { audit, consoleErrors, pageErrors, failedReqs, badResponses };

    // --- overflow
    if (!audit.overflowX) pass("V1", area, "no horizontal overflow", `scrollWidth ${audit.scrollWidth} <= viewport ${audit.viewport.w}`);
    else fail("V1", area, "no horizontal overflow", `scrollWidth ${audit.scrollWidth} > viewport ${audit.viewport.w}`);

    // --- body metrics
    if (audit.body.fontSize >= 18 && audit.body.lineHeightRatio >= 1.6) pass("V2", area, "body font-size >= 18px and line-height >= 1.6", `${audit.body.fontSize}px / ${audit.body.lineHeight}px = ${audit.body.lineHeightRatio} (font: ${audit.body.fontFamily})`);
    else fail("V2", area, "body font-size >= 18px and line-height >= 1.6", `${audit.body.fontSize}px / ratio ${audit.body.lineHeightRatio}`);

    // --- text contrast computed
    if (audit.contrastIssueCount === 0) pass("V3", area, "computed text contrast WCAG AA for all text nodes", `${audit.textCount} text elements, ${audit.gradientTextCount} over gradients (approximated by solid layer beneath)`);
    else fail("V3", area, "computed text contrast WCAG AA for all text nodes", `${audit.contrastIssueCount} issues: ` + audit.contrastIssues.slice(0, 8).map((c) => `${c.el} fs=${c.fs} ${c.ratio}:1<${c.need}`).join("; "));
    if (audit.smallText.length === 0) pass("V4", area, "no text below 16px", `min text font-size ${audit.minTextFontSize}px`);
    else warn("V4", area, "no text below 16px", `${audit.smallText.length} elements: ` + audit.smallText.slice(0, 6).map((s) => `${s.el} ${s.fs}px`).join("; "));

    // --- headings
    const h1 = audit.headings.filter((h) => h.tag === "H1");
    if (h1.length === 1 && h1[0].fs >= 36 && (h1[0].fw === "700" || h1[0].fw === "800" || h1[0].fw === "900" || parseInt(h1[0].fw, 10) >= 700)) pass("V5a", area, "single h1, large and bold", `h1 "${h1[0].text}" ${h1[0].fs}px/${h1[0].fw}`);
    else fail("V5a", area, "single h1, large and bold", JSON.stringify(h1));
    const h2s = audit.headings.filter((h) => h.tag === "H2");
    const badH2 = h2s.filter((h) => h.fs < (vp.width >= 1024 ? 32 : 26) || parseInt(h.fw, 10) < 700);
    if (h2s.length >= 5 && badH2.length === 0) pass("V5b", area, "section h2 headings large and bold", `${h2s.length} h2s, min ${Math.min(...h2s.map((h) => h.fs))}px, weights ${[...new Set(h2s.map((h) => h.fw))].join("/")}`);
    else fail("V5b", area, "section h2 headings large and bold", `${h2s.length} h2s, offenders: ${badH2.map((h) => `"${h.text}" ${h.fs}px/${h.fw}`).join("; ") || "too few h2s"}`);

    // --- buttons / CTA
    if (audit.buttonFailures.length === 0) {
      const btns = audit.controls.filter((c) => c.isButton);
      pass("V6", area, "all buttons/CTA links >= 52px tall and >= 18px text", `${btns.length} controls, min height ${Math.min(...btns.map((b) => b.h))}px, min font ${Math.min(...btns.map((b) => b.fs))}px`);
    } else fail("V6", area, "all buttons/CTA links >= 52px tall and >= 18px text", audit.buttonFailures.map((b) => `"${b.text}" h=${b.h} fs=${b.fs}${b.inHeader ? " (header)" : ""} [${b.cls.slice(0, 50)}]`).join("; "));
    if (audit.linkSmall.length === 0) pass("V6b", area, "all links >= 18px text", `${audit.controls.filter((c) => !c.isButton).length} links`);
    else warn("V6b", area, "all links >= 18px text", audit.linkSmall.slice(0, 8).map((l) => `"${l.text}" ${l.fs}px`).join("; "));
    if (audit.smallTapTargets.length === 0) pass("V7", area, "all interactive controls >= 44x44 tap target", `${audit.controls.length} controls`);
    else fail("V7", area, "all interactive controls >= 44x44 tap target", audit.smallTapTargets.slice(0, 10).map((c) => `"${c.text}" ${c.w}x${c.h}`).join("; "));

    // --- tel links
    const tel = audit.telLinks.filter((t) => t.visible);
    const telGood = tel.find((t) => /^tel:\+15555550123$/.test(t.href) && /\(555\)\s*555-0123/.test(t.text) && t.h >= 52 && t.fs >= 18);
    if (telGood) pass("V8a", area, "tap-to-call link tel:+15555550123, number visible, >=52px tall, >=18px text", `"${telGood.text}" h=${telGood.h} fs=${telGood.fs}${telGood.inHeader ? " in header" : ""}`);
    else fail("V8a", area, "tap-to-call link tel:+15555550123, number visible, >=52px tall, >=18px text", JSON.stringify(audit.telLinks.slice(0, 4)));

    // --- HERO (EdgeBlurMarqueeHero) ---
    const hero = await page.evaluate(S.heroAudit);
    if (hero.present) {
      const innerH = hero.innerHeight || 0;
      const desktop = vp.width >= 1024;
      const heightOk = innerH >= 640 && (!desktop || Math.abs(innerH - hero.viewportH) <= 2);
      if (heightOk) pass("H1", area, "hero height is 100svh on desktop, min 640px on mobile", `hero section ${hero.height}px, inner ${innerH}px, viewport ${hero.viewportH}px (${hero.innerClass.slice(0, 60)})`);
      else fail("H1", area, "hero height is 100svh on desktop, min 640px on mobile", `inner ${innerH}px viewport ${hero.viewportH}px desktop=${desktop} class="${hero.innerClass}"`);
      if (hero.region && hero.region.roledesc === "image marquee" && hero.region.tabindex === "0" && hero.region.outlineClass) pass("H2", area, "marquee region is focusable (tabindex=0) with aria-roledescription + 3px focus ring class", JSON.stringify(hero.region).slice(0, 260));
      else fail("H2", area, "marquee region is focusable (tabindex=0) with aria-roledescription + 3px focus ring class", JSON.stringify(hero.region));
      // canvas / webgl
      const canvasOk = hero.canvas && hero.canvas.width > 0 && hero.canvas.height > 0 && hero.canvas.cssW > 0 && hero.canvas.cssH > 0 && hero.canvas.display !== "none";
      if (canvasOk) pass("H3", area, "marquee canvas rendered (WebGL atlas)", `canvas ${hero.canvas.width}x${hero.canvas.height} css ${hero.canvas.cssW}x${hero.canvas.cssH} webgl=${hero.canvas.hasWebGL} display=${hero.canvas.display}`);
      else if (hero.flatImgs.length) pass("H3", area, "marquee rendered via flat <img> fallback (no WebGL)", `${hero.flatImgs.length} imgs, first ${hero.flatImgs[0].src} ${hero.flatImgs[0].naturalW}x${hero.flatImgs[0].naturalH}`);
      else fail("H3", area, "marquee canvas rendered (WebGL atlas)", JSON.stringify(hero.canvas));
      // images: fetch/decode all 8 and check natural dimensions
      const imgProbe = await page.evaluate(async () => {
        const expected = { 1: [500, 280], 2: [500, 281], 3: [500, 333], 4: [500, 333], 5: [500, 247], 6: [500, 333], 7: [500, 333], 8: [500, 327] };
        const out = [];
        for (let i = 1; i <= 8; i++) {
          const img = new Image();
          img.src = `/images/snow-${i}.png`;
          try { await img.decode(); out.push({ i, ok: true, w: img.naturalWidth, h: img.naturalHeight, exp: expected[i], match: img.naturalWidth === expected[i][0] && img.naturalHeight === expected[i][1] }); }
          catch (e) { out.push({ i, ok: false, err: String(e).slice(0, 60) }); }
        }
        return out;
      });
      const badImgs = imgProbe.filter((x) => !x.ok || !x.match);
      if (badImgs.length === 0) pass("H4", area, "all 8 /images/snow-N.png decode with naturalWidth 500 and heights 280/281/333/333/247/333/333/327", imgProbe.map((x) => `${x.i}:${x.w}x${x.h}`).join(" "));
      else fail("H4", area, "all 8 /images/snow-N.png decode with naturalWidth 500 and heights 280/281/333/333/247/333/333/327", JSON.stringify(badImgs));
      // requests observed for images
      const imgReq = imageResponses.filter((r) => r.status === 200);
      const img404 = imageResponses.filter((r) => r.status >= 400);
      const distinctImgs = [...new Set(imgReq.map((r) => r.url))];
      if (distinctImgs.length === 8 && img404.length === 0) pass("H5", area, "all 8 snow-N.png requested with HTTP 200, zero image 404s", `requested: ${distinctImgs.map((u) => u.split("/").pop()).join(", ")}`);
      else fail("H5", area, "all 8 snow-N.png requested with HTTP 200, zero image 404s", `200s=${distinctImgs.join(",") || "none"}; 404s=${JSON.stringify(img404)}`);
      // alt texts exposed to AT
      const wantAlts = ["Red shovel pushing fresh snow along a path", "Blue shovel lifting snow on a city sidewalk", "Red shovel clearing deep snow from above", "Person shovelling snow beside snowy evergreens", "Shovel in snow at golden sunset", "Worker in hi-vis clearing a snowy walkway", "Blue shovel with wooden handle on a driveway", "Person carrying a full shovel of snow outside a front door"];
      const missingAlts = wantAlts.filter((a) => !hero.srOnlyAlts.includes(a));
      if (missingAlts.length === 0) pass("H6", area, "hero exposes all 8 photo alt texts to assistive tech (sr-only list)", `${hero.srOnlyAlts.length} alts`);
      else fail("H6", area, "hero exposes all 8 photo alt texts to assistive tech (sr-only list)", `missing: ${missingAlts.join(" | ")}; found: ${hero.srOnlyAlts.join(" | ").slice(0, 200)}`);
      // hero content: h1, subheadline, buttons
      const heroH1 = hero.h1 && hero.h1[0];
      if (heroH1 && /Snow cleared\. Worry gone\./.test(heroH1.text) && heroH1.fs >= 36 && parseInt(heroH1.fw, 10) >= 700) pass("H7a", area, "hero h1 \"Snow cleared. Worry gone.\" large + bold", `h1 "${heroH1.text}" ${heroH1.fs}px/${heroH1.fw} color=${heroH1.color}`);
      else fail("H7a", area, "hero h1 \"Snow cleared. Worry gone.\" large + bold", JSON.stringify(hero.h1));
      if (/Friendly, reliable snow shovelling for your driveway, steps and walkway\. We look after you, so you can stay warm inside\./.test(hero.headlineText)) pass("H7b", area, "hero subheadline text present", "subheadline matches spec");
      else fail("H7b", area, "hero subheadline text present", hero.headlineText.slice(0, 160));
      const primaryBtn = hero.buttons.find((b) => /Get a free quote/i.test(b.text) && b.tag === "A" && b.href === "#contact");
      const callBtn = hero.buttons.find((b) => /Call us:\s*\(555\)\s*555-0123/.test(b.text) && b.href === "tel:+15555550123");
      if (primaryBtn && primaryBtn.h >= 52 && primaryBtn.fs >= 18) pass("H8a", area, "hero primary button \"Get a free quote\" -> #contact, >=52px, >=18px", `h=${primaryBtn.h} w=${primaryBtn.w} fs=${primaryBtn.fs} bg=${primaryBtn.bg} color=${primaryBtn.color}`);
      else fail("H8a", area, "hero primary button \"Get a free quote\" -> #contact, >=52px, >=18px", JSON.stringify(primaryBtn || hero.buttons));
      if (callBtn && callBtn.h >= 52 && callBtn.fs >= 18) pass("H8b", area, "hero outline tap-to-call button \"Call us: (555) 555-0123\" -> tel:+15555550123, >=52px, >=18px", `h=${callBtn.h} w=${callBtn.w} fs=${callBtn.fs} bg=${callBtn.bg} color=${callBtn.color}`);
      else fail("H8b", area, "hero outline tap-to-call button \"Call us: (555) 555-0123\" -> tel:+15555550123, >=52px, >=18px", JSON.stringify(callBtn || hero.buttons));
      if (primaryBtn && callBtn) {
        if (desktop) {
          const sameRow = Math.abs(primaryBtn.top - callBtn.top) <= 4 && primaryBtn.left < callBtn.left;
          if (sameRow) pass("H9", area, "hero buttons side by side on desktop (Call us beside primary)", `primary top=${primaryBtn.top} left=${primaryBtn.left}; call top=${callBtn.top} left=${callBtn.left}`);
          else fail("H9", area, "hero buttons side by side on desktop (Call us beside primary)", `primary top=${primaryBtn.top} left=${primaryBtn.left}; call top=${callBtn.top} left=${callBtn.left}`);
        } else {
          const stacked = callBtn.top >= primaryBtn.top + primaryBtn.h - 2 && Math.abs(callBtn.left - primaryBtn.left) <= 2;
          if (stacked) pass("H9", area, "hero buttons stacked vertically on mobile", `primary top=${primaryBtn.top} h=${primaryBtn.h}; call top=${callBtn.top}`);
          else fail("H9", area, "hero buttons stacked vertically on mobile", `primary top=${primaryBtn.top} left=${primaryBtn.left} h=${primaryBtn.h}; call top=${callBtn.top} left=${callBtn.left}`);
        }
      }
      // hero region keyboard focus ring check: focus region and read outline/box-shadow
      const heroFocus = await page.evaluate(() => { const r = document.querySelector('#hero [role="region"]') || document.querySelector('#hero [tabindex="0"]'); if (!r) return null; r.focus(); const cs = getComputedStyle(r); return { active: document.activeElement === r, boxShadow: cs.boxShadow.slice(0, 80), outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle }; });
      if (heroFocus && heroFocus.active && heroFocus.boxShadow && heroFocus.boxShadow !== "none" && /3px/.test(heroFocus.boxShadow)) pass("H10", area, "hero marquee region shows 3px focus ring on keyboard focus", JSON.stringify(heroFocus));
      else if (heroFocus && heroFocus.active && (heroFocus.boxShadow !== "none" || (parseFloat(heroFocus.outlineWidth) >= 3 && heroFocus.outlineStyle !== "none"))) pass("H10", area, "hero marquee region shows focus ring on keyboard focus", JSON.stringify(heroFocus));
      else fail("H10", area, "hero marquee region shows 3px focus ring on keyboard focus", JSON.stringify(heroFocus));
    } else fail("H1", area, "hero section (#hero) present", "no #hero/section found");

    // --- PRICING (turn 8: PricingSection1) ---
    const pricing = await page.evaluate(S.pricingAudit);
    if (pricing.present) {
      if (pricing.labelledby === "pricing-heading" && pricing.h2 && pricing.h2.id === "pricing-heading") pass("P1", area, "pricing section #pricing aria-labelledby=pricing-heading with h2#pricing-heading", `h2 "${pricing.h2.text}" ${pricing.h2.fs}px/${pricing.h2.fw}`);
      else fail("P1", area, "pricing section #pricing aria-labelledby=pricing-heading with h2#pricing-heading", JSON.stringify({ labelledby: pricing.labelledby, h2: pricing.h2 }));
      if (pricing.prevId === "services" && pricing.nextId === "testimonials") pass("P2", area, "pricing sits directly after Services and before Testimonials", `order: ${pricing.sectionOrder.join(" > ")}`);
      else fail("P2", area, "pricing sits directly after Services and before Testimonials", `prev=${pricing.prevId} next=${pricing.nextId} order=${pricing.sectionOrder.join(" > ")}`);
      if (/Simple, honest pricing/.test(pricing.text) && /Clear prices\. No surprises\./.test(pricing.text) && /No contracts\. Cancel any time\./.test(pricing.text)) pass("P3", area, "pricing label, heading and subline text", `"${pricing.headerText.slice(0, 120)}"`);
      else fail("P3", area, "pricing label \"Simple, honest pricing\", heading \"Clear prices. No surprises.\", subline \"No contracts. Cancel any time.\"", pricing.text.slice(0, 200));
      const want = [
        { name: "Single Visit", price: "$40", period: "/visit", badge: null, feats: ["Driveway and front steps cleared", "Salt/sand on request"] },
        { name: "Seasonal Care", price: "$150", period: "/month", badge: "Most popular", feats: ["Automatic visits after every snowfall", "Driveway, steps and walkway", "Salting included", "Priority scheduling"] },
        { name: "Full Winter Peace of Mind", price: "$380", period: "/season", badge: null, feats: ["Everything in Seasonal Care", "Roof-edge and mailbox clearing", "A weekly check-in call for seniors living alone"] },
      ];
      if (pricing.cards.length === 3) {
        const badTier = [];
        want.forEach((w, i) => {
          const c = pricing.cards[i];
          if (c.name !== w.name) badTier.push(`tier${i + 1} name="${c.name}" expected "${w.name}"`);
          if (c.price !== w.price) badTier.push(`tier${i + 1} price="${c.price}" expected "${w.price}"`);
          if (c.period !== w.period) badTier.push(`tier${i + 1} period="${c.period}" expected "${w.period}"`);
          if ((c.badge || null) !== w.badge) badTier.push(`tier${i + 1} badge="${c.badge}" expected "${w.badge}"`);
          for (const f of w.feats) if (!c.features.some((x) => x.text.toLowerCase().includes(f.toLowerCase()))) badTier.push(`tier${i + 1} missing feature "${f}"`);
        });
        if (badTier.length === 0) pass("P4", area, "3 tiers with exact names, prices, periods, popular badge \"Most popular\", and features", want.map((w, i) => `${pricing.cards[i].name} ${pricing.cards[i].price}${pricing.cards[i].period}${w.badge ? " [" + w.badge + "]" : ""} (${pricing.cards[i].features.length} features)`).join(" | "));
        else fail("P4", area, "3 tiers with exact names, prices, periods, badge, features", badTier.join("; "));
        // buttons
        const btns = pricing.cards.map((c) => c.btn).filter(Boolean);
        const badBtn = btns.filter((b) => !/^Book this plan/.test(b.text) || b.h < 56 - 0.5 || b.fs < 18 - 0.1 || b.href !== "#contact");
        if (btns.length === 3 && badBtn.length === 0) pass("P5", area, "3 \"Book this plan\" buttons -> #contact, >=56px tall (h-14), >=18px text", btns.map((b) => `h=${b.h} fs=${b.fs} "${b.text}" -> ${b.href}`).join("; "));
        else fail("P5", area, "3 \"Book this plan\" buttons -> #contact, >=56px tall, >=18px text", JSON.stringify(btns));
        // popular card style
        const pop = pricing.cards[1];
        const bgOk = pop.bgAlpha != null && Math.abs(pop.bgAlpha - 0.3) <= 0.03;
        const borderOk = pop.borderWidth === "2px" && /rgb\(31,\s*81,\s*48\)/.test(pop.borderColor);
        if (bgOk && borderOk) pass("P6", area, "popular card has 2px #1F5130 border and #CDE8BF at 30% background", `bg=${pop.bgRaw} alpha=${pop.bgAlpha} effective over page=${pop.bgEff}; border=${pop.borderWidth} ${pop.borderStyle} ${pop.borderColor}`);
        else fail("P6", area, "popular card 2px #1F5130 border + #CDE8BF at 30% background", `bg=${pop.bgRaw} alpha=${pop.bgAlpha} border=${pop.borderWidth} ${pop.borderStyle} ${pop.borderColor}`);
        const nonPop = pricing.cards[0];
        if (nonPop.bgAlpha === 1) pass("P6b", area, "non-popular cards use solid card surface", `bg=${nonPop.bgRaw} border=${nonPop.borderWidth} ${nonPop.borderColor}`); else warn("P6b", area, "non-popular cards use solid card surface", nonPop.bgRaw);
        // feature sizes & contrast
        const allFeats = pricing.cards.flatMap((c) => c.features.map((f) => ({ ...f, card: c.name })));
        const tiny = allFeats.filter((f) => f.fs < 16);
        const minFs = Math.min(...allFeats.map((f) => f.fs));
        if (tiny.length === 0 && minFs >= 16) pass("P7", area, "no feature text below 16px (18px preferred)", `min feature font ${minFs}px across ${allFeats.length} features`);
        else fail("P7", area, "no feature text below 16px", `min ${minFs}px; ${tiny.slice(0, 5).map((f) => `"${f.text}" ${f.fs}px`).join("; ")}`);
        const lowContrast = allFeats.filter((f) => f.contrast != null && f.contrast < 4.5);
        if (lowContrast.length === 0) pass("P8", area, "feature text contrast >= AA (4.5:1) on its card (incl. mint popular card)", `min ${Math.min(...allFeats.filter((f) => f.contrast != null).map((f) => f.contrast))}:1; popular-card features: ${allFeats.filter((f) => f.card === "Seasonal Care").map((f) => f.contrast).join(", ")}:1 (colour ${allFeats[0].color})`);
        else fail("P8", area, "feature text contrast >= AA on its card", lowContrast.slice(0, 6).map((f) => `"${f.text}" ${f.contrast}:1 (${f.color})`).join("; "));
        const badCardText = pricing.cards.flatMap((c) => c.cardTextContrast.map((r, i) => ({ r, i, name: c.name }))).filter((x) => x.r != null && x.r < 4.5);
        if (badCardText.length === 0) pass("P8b", area, "plan name / price / period contrast >= AA on every card", pricing.cards.map((c) => `${c.name}: ${c.cardTextContrast.join("/")}:1`).join("; "));
        else fail("P8b", area, "plan name / price / period contrast >= AA", JSON.stringify(badCardText));
        // layout: columns
        const cols = new Set(pricing.cards.map((c) => c.left)).size;
        if (vp.width >= 1024) {
          const sameRow = Math.abs(pricing.cards[0].top - pricing.cards[1].top) < 80 && Math.abs(pricing.cards[1].top - pricing.cards[2].top) < 80;
          if (cols === 3 && sameRow) pass("P9", area, "pricing is 3 columns at desktop", `lefts=${pricing.cards.map((c) => c.left).join(",")} tops=${pricing.cards.map((c) => c.top).join(",")} widths=${pricing.cards.map((c) => c.width).join(",")}`);
          else fail("P9", area, "pricing is 3 columns at desktop", `cols=${cols} lefts=${pricing.cards.map((c) => c.left)} tops=${pricing.cards.map((c) => c.top)}`);
          const heights = pricing.cards.map((c) => c.height);
          if (Math.max(...heights) - Math.min(...heights) <= 2) pass("P9b", area, "pricing cards equal heights on desktop", `heights=${heights.join(",")}`);
          else warn("P9b", area, "pricing cards equal heights on desktop", `heights=${heights.join(",")}`);
        } else {
          const stacked = pricing.cards[0].top < pricing.cards[1].top && pricing.cards[1].top < pricing.cards[2].top && Math.abs(pricing.cards[0].left - pricing.cards[1].left) <= 2 && Math.abs(pricing.cards[1].left - pricing.cards[2].left) <= 2;
          if (cols === 1 && stacked) pass("P9", area, "pricing stacks to a single column on mobile", `lefts=${pricing.cards.map((c) => c.left).join(",")} tops=${pricing.cards.map((c) => c.top).join(",")} widths=${pricing.cards.map((c) => c.width).join(",")}`);
          else fail("P9", area, "pricing stacks to a single column on mobile", `cols=${cols} lefts=${pricing.cards.map((c) => c.left)} tops=${pricing.cards.map((c) => c.top)}`);
          const gaps = [pricing.cards[1].top - (pricing.cards[0].top + pricing.cards[0].height), pricing.cards[2].top - (pricing.cards[1].top + pricing.cards[1].height)];
          if (Math.min(...gaps) >= 16) pass("P9c", area, "generous vertical spacing between stacked pricing cards", `gaps=${gaps.map((g) => Math.round(g)).join(",")}px`);
          else warn("P9c", area, "generous vertical spacing between stacked pricing cards", `gaps=${gaps.join(",")}px`);
        }
        // focus ring on the pricing buttons: focus first and read outline
        const pFocus = await page.evaluate(() => { const b = document.querySelector('#pricing a[data-slot="button"], #pricing a[href="#contact"]'); if (!b) return null; b.scrollIntoView({ block: "center" }); b.focus(); const cs = getComputedStyle(b); return { active: document.activeElement === b, outlineWidth: parseFloat(cs.outlineWidth), outlineStyle: cs.outlineStyle, outlineColor: cs.outlineColor, boxShadow: cs.boxShadow.slice(0, 60) }; });
        if (pFocus && pFocus.active && pFocus.outlineStyle !== "none" && pFocus.outlineWidth >= 3) pass("P10", area, "pricing button shows 3px focus outline", JSON.stringify(pFocus));
        else fail("P10", area, "pricing button shows 3px focus outline", JSON.stringify(pFocus));
      } else fail("P4", area, "3 pricing cards rendered", `found ${pricing.cards.length}: ${pricing.cards.map((c) => c.name).join(", ")}`);
    } else fail("P1", area, "pricing section #pricing present", "no #pricing in DOM");

    // --- header sticky (scroll test)
    await page.evaluate(() => window.scrollTo(0, 1600));
    await page.waitForTimeout(350);
    const headerAfterScroll = await page.evaluate(() => { const h = document.querySelector("header"); if (!h) return null; const r = h.getBoundingClientRect(); const cs = getComputedStyle(h); return { top: Math.round(r.top), height: Math.round(r.height), position: cs.position, visible: r.bottom > 0 && r.top < innerHeight }; });
    const telVisibleAfterScroll = await page.evaluate(() => { const a = [...document.querySelectorAll('header a[href^="tel:"]')].find(x => x.getBoundingClientRect().height > 0); if (!a) return null; const r = a.getBoundingClientRect(); return { text: (a.innerText || "").replace(/\s+/g, " ").trim(), h: Math.round(r.height), top: Math.round(r.top), visible: r.top >= 0 && r.bottom <= innerHeight && r.height > 0 }; });
    if (headerAfterScroll && headerAfterScroll.visible && Math.abs(headerAfterScroll.top) <= 2 && (headerAfterScroll.position === "sticky" || headerAfterScroll.position === "fixed")) pass("V9", area, "header is sticky: stays at viewport top after scrolling 1600px", `position:${headerAfterScroll.position} top:${headerAfterScroll.top} height:${headerAfterScroll.height}`);
    else fail("V9", area, "header is sticky: stays at viewport top after scrolling 1600px", JSON.stringify(headerAfterScroll));
    if (telVisibleAfterScroll && telVisibleAfterScroll.visible) pass("V9b", area, "phone tap-to-call visible in header after scrolling", `"${telVisibleAfterScroll.text}" top=${telVisibleAfterScroll.top} h=${telVisibleAfterScroll.h}`);
    else warn("V9b", area, "phone tap-to-call visible in header after scrolling", JSON.stringify(telVisibleAfterScroll));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);

    // --- header content
    if (audit.header) {
      const headerHtmlText = await page.evaluate(() => { const h = document.querySelector("header"); return h ? h.innerText.replace(/\s+/g, " ") : ""; });
      if (/Antony Helping Hand/i.test(headerHtmlText)) pass("V10a", area, "header logo text \"Antony Helping Hand\" visible", headerHtmlText.slice(0, 90));
      else fail("V10a", area, "header logo text \"Antony Helping Hand\" visible", headerHtmlText.slice(0, 90));
      const headerIcons = await page.evaluate(() => [...document.querySelectorAll("header svg")].map(s => ({ cls: (s.getAttribute("class") || "").slice(0, 80), w: Math.round(s.getBoundingClientRect().width), h: Math.round(s.getBoundingClientRect().height), hidden: s.getAttribute("aria-hidden"), lucide: (s.getAttribute("class") || "").includes("lucide") })));
      if (headerIcons.length) pass("V10b", area, "header icon from lucide-react", headerIcons.map((i) => `svg ${i.w}x${i.h} lucide=${i.lucide} aria-hidden=${i.hidden}`).join("; "));
      else fail("V10b", area, "header icon from lucide-react", "no svg in header");
      const callNow = audit.controls.find((c) => c.inHeader && /call now/i.test(c.text) && c.tag === "A" && /^tel:/.test(c.href || ""));
      if (callNow) pass("V10c", area, "header has \"Call now\" tel: button", `"${callNow.text}" -> ${callNow.href} h=${callNow.h} fs=${callNow.fs}`);
      else warn("V10c", area, "header has \"Call now\" tel: button", JSON.stringify(audit.controls.filter((c) => c.inHeader).map((c) => ({ t: c.text, tag: c.tag, href: c.href }))));
    } else fail("V10", area, "header present", "no <header>");

    // --- mobile menu behaviour (mobile viewports)
    if (vp.width < 768) {
      const menuBtn = await page.evaluateHandle(() => [...document.querySelectorAll("header button")].find(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; }));
      const hasBtn = await menuBtn.evaluate((b) => !!b);
      if (!hasBtn) { fail("M1", area, "mobile menu toggle button exists", "no visible header button at mobile width"); }
      else {
        const btnInfo = await menuBtn.evaluate((b) => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); return { text: (b.innerText || "").replace(/\s+/g, " ").trim(), ariaLabel: b.getAttribute("aria-label"), expanded: b.getAttribute("aria-expanded"), controls: b.getAttribute("aria-controls"), h: Math.round(r.height), w: Math.round(r.width), fs: parseFloat(cs.fontSize), display: cs.display }; });
        if (btnInfo.h >= 52 && btnInfo.w >= 52 && btnInfo.fs >= 18) pass("M2", area, "mobile menu toggle is a large tap target (>=52px, >=18px text or aria-label)", `${JSON.stringify(btnInfo)}`);
        else fail("M2", area, "mobile menu toggle is a large tap target (>=52px, >=18px)", JSON.stringify(btnInfo));
        // click open
        await menuBtn.click();
        await page.waitForTimeout(450);
        const openState = await page.evaluate(() => {
          const btn = [...document.querySelectorAll("header button")].find(b => b.getBoundingClientRect().width > 0);
          const controls = btn ? btn.getAttribute("aria-controls") : null;
          const panel = controls ? document.getElementById(controls) : null;
          const navVisible = [...document.querySelectorAll("header a[href^='#'], header nav a, [role='dialog'], [id*='menu'], [id*='mobile']")].filter(a => { const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; });
          return { expanded: btn ? btn.getAttribute("aria-expanded") : null, controls, panelExists: !!panel, panelHidden: panel ? (panel.hidden || getComputedStyle(panel).display === "none" || getComputedStyle(panel).visibility === "hidden" || panel.getBoundingClientRect().height === 0) : null, dialog: !!document.querySelector("[role='dialog'], [aria-modal='true']"), visibleLinks: navVisible.map(a => { const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { text: (a.innerText || "").replace(/\s+/g, " ").trim().slice(0, 30), href: a.getAttribute("href"), h: Math.round(r.height), w: Math.round(r.width), fs: parseFloat(cs.fontSize), top: Math.round(r.top) }; }), active: document.activeElement ? document.activeElement.tagName + " " + (document.activeElement.getAttribute("aria-label") || document.activeElement.innerText || "").slice(0, 30) : null };
        });
        if (openState.expanded === "true" && openState.panelExists && openState.panelHidden === false) pass("M3", area, "mobile menu opens: aria-expanded=true, controlled panel visible", `controls=${openState.controls} links=${openState.visibleLinks.length}`);
        else fail("M3", area, "mobile menu opens: aria-expanded=true, controlled panel visible", JSON.stringify({ expanded: openState.expanded, controls: openState.controls, panelExists: openState.panelExists, panelHidden: openState.panelHidden, links: openState.visibleLinks.length, active: openState.active }));
        await page.screenshot({ path: pathp.join(screensDir, `${vp.name}-menu-open.png`), fullPage: false });
        const menuLinks = openState.visibleLinks.filter((l) => l.href && l.href.startsWith("#"));
        const badTargets = menuLinks.filter((l) => l.h < 44 || l.w < 44);
        if (menuLinks.length >= 3 && badTargets.length === 0) pass("M4", area, "mobile menu links are large tap targets (>=44px)", `${menuLinks.length} links, min ${Math.min(...menuLinks.map((l) => l.h))}px tall; ${menuLinks.map((l) => l.text).join(" | ").slice(0, 140)}`);
        else fail("M4", area, "mobile menu links are large tap targets (>=44px)", `${menuLinks.length} links; offenders: ${badTargets.map((l) => `"${l.text}" ${l.w}x${l.h}`).join("; ")}`);
        const badFonts = menuLinks.filter((l) => l.fs < 18);
        if (menuLinks.length && badFonts.length === 0) pass("M4b", area, "mobile menu links >= 18px text", `min ${Math.min(...menuLinks.map((l) => l.fs))}px`); else if (menuLinks.length) warn("M4b", area, "mobile menu links >= 18px text", badFonts.map((l) => `"${l.text}" ${l.fs}px`).join("; "));

        // Escape closes
        await page.keyboard.press("Escape");
        await page.waitForTimeout(450);
        const afterEsc = await page.evaluate(() => { const btn = [...document.querySelectorAll("header button")].find(b => b.getBoundingClientRect().width > 0); const controls = btn ? btn.getAttribute("aria-controls") : null; const panel = controls ? document.getElementById(controls) : null; const a = document.activeElement; return { expanded: btn ? btn.getAttribute("aria-expanded") : null, panelHidden: panel ? (panel.hidden || getComputedStyle(panel).display === "none" || panel.getBoundingClientRect().height === 0) : null, activeIsToggle: a === btn, active: a ? a.tagName + ":" + (a.getAttribute("aria-label") || a.innerText || "").replace(/\s+/g, " ").trim().slice(0, 30) : null, bodyOverflow: getComputedStyle(document.body).overflow }; });
        if (afterEsc.expanded === "false" && afterEsc.panelHidden === true) pass("M5", area, "Escape closes mobile menu (aria-expanded=false, panel hidden)", `active after Esc: ${afterEsc.active} (focus returned to toggle: ${afterEsc.activeIsToggle})`);
        else fail("M5", area, "Escape closes mobile menu (aria-expanded=false, panel hidden)", JSON.stringify(afterEsc));
        if (afterEsc.activeIsToggle) pass("M5b", area, "focus returns to menu toggle after Escape", afterEsc.active); else warn("M5b", area, "focus returns to menu toggle after Escape", `focus on ${afterEsc.active}`);

        // Toggle button closes too
        await menuBtn.click(); await page.waitForTimeout(350);
        const reopened = await page.evaluate(() => [...document.querySelectorAll("header button")].find(b => b.getBoundingClientRect().width > 0).getAttribute("aria-expanded"));
        await menuBtn.click(); await page.waitForTimeout(350);
        const reclosed = await page.evaluate(() => [...document.querySelectorAll("header button")].find(b => b.getBoundingClientRect().width > 0).getAttribute("aria-expanded"));
        if (reopened === "true" && reclosed === "false") pass("M6", area, "menu toggle opens and closes repeatedly", `expanded ${reopened} -> ${reclosed}`); else fail("M6", area, "menu toggle opens and closes repeatedly", `expanded ${reopened} -> ${reclosed}`);

        // keyboard open: focus toggle and press Enter, then Escape
        await menuBtn.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
        const kbOpen = await page.evaluate(() => { const b = [...document.querySelectorAll("header button")].find(x => x.getBoundingClientRect().width > 0); return { expanded: b.getAttribute("aria-expanded"), active: document.activeElement.tagName + " " + (document.activeElement.getAttribute("aria-label") || document.activeElement.innerText || "").replace(/\s+/g, " ").trim().slice(0, 40) }; });
        if (kbOpen.expanded === "true") pass("M7", area, "menu opens with keyboard (Enter on toggle)", `active=${kbOpen.active}`); else fail("M7", area, "menu opens with keyboard (Enter on toggle)", JSON.stringify(kbOpen));
        await page.keyboard.press("Escape"); await page.waitForTimeout(350);
      }
    }

    // --- skip link + Tab order + focus visibility (keyboard walk)
    // Fresh page load: sequential focus navigation starts from the document top, as it does for a
    // first-time keyboard user (after the menu tests the browser's "last focused" anchor is the toggle).
    await page.goto(baseUrl + "/", { waitUntil: "networkidle", timeout: 45000 }).catch(() => null);
    await page.waitForTimeout(400);
    await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(200);
    const firstFocus = await page.evaluate(S.focusAudit);
    const skipVisible = firstFocus && /skip/i.test(firstFocus.text) && firstFocus.inViewport && firstFocus.visibleRing;
    if (skipVisible) pass("K1", area, "first Tab focuses skip link, visible in viewport with focus ring", `"${firstFocus.text}" outline ${firstFocus.outlineWidth}px ${firstFocus.outlineStyle} ${firstFocus.outlineColor} offset ${firstFocus.outlineOffset} box-shadow=${!!firstFocus.boxShadow}`);
    else fail("K1", area, "first Tab focuses skip link, visible in viewport with focus ring", JSON.stringify(firstFocus));

    // Activate skip link with Enter
    if (firstFocus && /skip/i.test(firstFocus.text)) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(300);
      const afterSkip = await page.evaluate(() => { const a = document.activeElement; const main = document.querySelector("main"); const hash = location.hash; const r = main ? main.getBoundingClientRect() : null; return { hash, activeTag: a ? a.tagName : null, activeId: a ? a.id : null, mainTop: r ? Math.round(r.top) : null, mainId: main ? main.id : null }; });
      if (afterSkip.hash && afterSkip.mainTop != null && afterSkip.mainTop <= 120) pass("K2", area, "Enter on skip link moves to main content", JSON.stringify(afterSkip));
      else warn("K2", area, "Enter on skip link moves to main content", JSON.stringify(afterSkip));
      // fresh load again for the Tab walk from the top
      await page.goto(baseUrl + "/", { waitUntil: "networkidle", timeout: 45000 }).catch(() => null);
      await page.waitForTimeout(400);
      await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    }

    // walk tab order across page (wait for smooth scrolling to settle before reading the focused rect)
    const tabWalk = [];
    for (let i = 0; i < 70; i++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(60);
      let f = null;
      for (let w = 0; w < 12; w++) {
        await page.waitForTimeout(90);
        f = await page.evaluate(S.focusAudit);
        if (!f || f.tag === "BODY" || f.tag === "HTML") break;
        if (f.inViewport) break;
      }
      if (!f) break;
      if (f.tag === "BODY" || f.tag === "HTML") { tabWalk.push({ ...f, wrapped: true }); break; }
      tabWalk.push(f);
      // stop when we wrapped back to the skip link
      if (i > 3 && /skip/i.test(f.text)) break;
    }
    const ringStops = tabWalk.filter((t) => !t.wrapped);
    const noRing = ringStops.filter((t) => !t.visibleRing);
    if (ringStops.length >= 6 && noRing.length === 0) pass("K3", area, "keyboard Tab order walks all interactive elements with visible 3px+ focus ring", `${ringStops.length} stops: ${ringStops.map((t) => t.tag + (t.text ? `(${t.text.slice(0, 18)})` : "")).join(" > ").slice(0, 420)}`);
    else fail("K3", area, "keyboard Tab order walks all interactive elements with visible 3px+ focus ring", `${ringStops.length} stops, ${noRing.length} without ring: ${noRing.slice(0, 6).map((t) => `${t.tag} "${t.text}" outline=${t.outlineWidth}px ${t.outlineStyle} shadow=${t.boxShadow}`).join("; ")}`);
    const ringWidths = ringStops.filter((t) => t.outlineStyle !== "none").map((t) => t.outlineWidth);
    if (ringWidths.length) {
      const minRing = Math.min(...ringWidths);
      if (minRing >= 3) pass("K4", area, "focus outline width >= 3px on every focused control", `min outline ${minRing}px across ${ringWidths.length} stops (colours: ${[...new Set(ringStops.map((t) => t.outlineColor))].join(", ")})`);
      else fail("K4", area, "focus outline width >= 3px on every focused control", `min outline ${minRing}px`);
    }
    // focused element never fully hidden behind sticky header or off-screen horizontally
    const hiddenFocus = ringStops.filter((t) => t.right <= 0 || t.left >= vp.width || t.bottom <= 0 || t.top >= vp.height);
    if (hiddenFocus.length === 0) pass("K5", area, "every focused control is within the viewport when focused", `${ringStops.length} stops`);
    else warn("K5", area, "every focused control is within the viewport when focused", hiddenFocus.slice(0, 5).map((t) => `"${t.text}" rect ${t.left},${t.top} ${t.w}x${t.h}`).join("; "));

    // --- FAQ accordion keyboard (scoped to #faq: the header menu toggle also uses aria-expanded)
    const FAQ_SEL = '#faq button[aria-expanded], section[aria-labelledby="faq-heading"] button[aria-expanded]';
    const faqInfo = await page.evaluate(S.faqState);
    if (faqInfo.length >= 3) {
      // focus first FAQ button
      await page.evaluate((sel) => { const b = document.querySelector(sel); b.scrollIntoView({ block: "center" }); b.focus(); }, FAQ_SEL);
      await page.waitForTimeout(150);
      const before = await page.evaluate((sel) => { const b = document.querySelector(sel); return { expanded: b.getAttribute("aria-expanded"), focused: document.activeElement === b }; }, FAQ_SEL);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(350);
      const afterEnter = await page.evaluate((sel) => { const b = document.querySelector(sel); const p = b.getAttribute("aria-controls") ? document.getElementById(b.getAttribute("aria-controls")) : null; return { expanded: b.getAttribute("aria-expanded"), panelVisible: p ? p.getBoundingClientRect().height > 0 && getComputedStyle(p).display !== "none" : null, panelH: p ? Math.round(p.getBoundingClientRect().height) : null, panelText: p ? (p.innerText || "").trim().slice(0, 40) : null }; }, FAQ_SEL);
      await page.keyboard.press("Space");
      await page.waitForTimeout(350);
      const afterSpace = await page.evaluate((sel) => { const b = document.querySelector(sel); const p = b.getAttribute("aria-controls") ? document.getElementById(b.getAttribute("aria-controls")) : null; return { expanded: b.getAttribute("aria-expanded"), panelHidden: p ? p.getBoundingClientRect().height === 0 || getComputedStyle(p).display === "none" || p.hidden : null }; }, FAQ_SEL);
      if (before.focused && afterEnter.expanded === "true" && afterEnter.panelVisible === true) pass("F1", area, "FAQ accordion opens with Enter (aria-expanded true, panel visible)", `expanded ${before.expanded} -> ${afterEnter.expanded}, panel ${afterEnter.panelH}px: "${afterEnter.panelText}"`);
      else fail("F1", area, "FAQ accordion opens with Enter (aria-expanded true, panel visible)", JSON.stringify({ before, afterEnter }));
      if (afterSpace.expanded === "false" && afterSpace.panelHidden === true) pass("F2", area, "FAQ accordion closes with Space", `expanded ${afterEnter.expanded} -> ${afterSpace.expanded}`);
      else fail("F2", area, "FAQ accordion closes with Space", JSON.stringify({ afterEnter, afterSpace }));
      // single-open behaviour: open first, then open second, first must close
      await page.keyboard.press("Enter"); await page.waitForTimeout(250);
      const secondOpen = await page.evaluate((sel) => { const bs = [...document.querySelectorAll(sel)]; const b2 = bs[1]; b2.focus(); b2.click(); return true; }, FAQ_SEL);
      await page.waitForTimeout(300);
      const singleState = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((b) => b.getAttribute("aria-expanded")), FAQ_SEL);
      if (secondOpen && singleState.filter((s) => s === "true").length === 1 && singleState[1] === "true") pass("F2b", area, "FAQ accordion is single-open (opening item 2 closes item 1)", `expanded=[${singleState.join(",")}]`);
      else fail("F2b", area, "FAQ accordion is single-open (opening item 2 closes item 1)", `expanded=[${singleState.join(",")}]`);
      await page.evaluate((sel) => { const bs = [...document.querySelectorAll(sel)]; if (bs[1].getAttribute("aria-expanded") === "true") bs[1].click(); }, FAQ_SEL);
      await page.waitForTimeout(200);
      // aria-controls validity
      const badControls = faqInfo.filter((f) => f.controls && f.controlsExists === false);
      if (badControls.length === 0) pass("F3", area, "FAQ aria-controls ids resolve to panel elements", `${faqInfo.length} accordion buttons: ${faqInfo.map((f) => `"${f.text.slice(0, 22)}"→${f.controls || "?"}`).join(", ").slice(0, 220)}`);
      else fail("F3", area, "FAQ aria-controls ids resolve to panel elements", badControls.map((f) => `"${f.text}" -> ${f.controls}`).join("; "));
      // region role on panel?
      const regionRoles = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map(b => { const p = b.getAttribute("aria-controls") ? document.getElementById(b.getAttribute("aria-controls")) : null; return p ? p.getAttribute("role") : null; }), FAQ_SEL);
      if (regionRoles.every((r) => r === "region" || r === "group" || r === null) && regionRoles.some((r) => r === "region")) pass("F4", area, "FAQ panels expose role=region", `${regionRoles.filter((r) => r === "region").length}/${regionRoles.length}`);
      else warn("F4", area, "FAQ panels expose role=region", JSON.stringify(regionRoles));
      // F5: trigger min height >= 52 and font >= 18, and no focusable elements inside hidden panels
      const faqTriggers = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map(b => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); return { text: (b.innerText || "").replace(/\s+/g, " ").trim().slice(0, 30), h: Math.round(r.height), fs: parseFloat(cs.fontSize) }; }), FAQ_SEL);
      const badTrig = faqTriggers.filter((t) => t.h < 52 || t.fs < 18);
      if (badTrig.length === 0) pass("F5", area, "FAQ triggers >= 52px tall and >= 18px text", `${faqTriggers.length} triggers, min h ${Math.min(...faqTriggers.map((t) => t.h))}px, min fs ${Math.min(...faqTriggers.map((t) => t.fs))}px`);
      else fail("F5", area, "FAQ triggers >= 52px tall and >= 18px text", badTrig.map((t) => `"${t.text}" h=${t.h} fs=${t.fs}`).join("; "));
      const hiddenPanelFocusables = await page.evaluate(() => [...document.querySelectorAll('#faq [hidden]')].flatMap(h => [...h.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(el => el.tabIndex >= 0 && el.getBoundingClientRect().height > 0).map(el => el.tagName + " " + (el.innerText || "").slice(0, 20))));
      if (hiddenPanelFocusables.length === 0) pass("F6", area, "closed FAQ panels contain no focusable elements", "none"); else fail("F6", area, "closed FAQ panels contain no focusable elements", hiddenPanelFocusables.join("; "));
    } else if (audit.details >= 3) {
      // native <details> fallback test
      await page.evaluate(() => { const d = document.querySelector("details"); const s = d.querySelector("summary"); s.scrollIntoView({ block: "center" }); s.focus(); });
      await page.keyboard.press("Enter"); await page.waitForTimeout(250);
      const open = await page.evaluate(() => document.querySelector("details").open);
      if (open) pass("F1", area, "FAQ uses native <details>; Enter on summary opens it", `details open=${open}`); else fail("F1", area, "FAQ opens with Enter", "details did not open");
    } else fail("F0", area, "FAQ accordion has >= 3 expandable items with aria-expanded buttons", `aria-expanded buttons: ${faqInfo.length}, details: ${audit.details}`);

    // --- aria-hidden focusables
    if (audit.ariaHiddenFocusables.length === 0) pass("A1", area, "no focusable elements inside aria-hidden containers", "none");
    else fail("A1", area, "no focusable elements inside aria-hidden containers", audit.ariaHiddenFocusables.join("; "));

    // --- landmark labels
    const unlabeledNav = audit.landmarks.navs.filter((n) => !n.label && !n.labelledby && !n.hidden);
    if (audit.landmarks.header && audit.landmarks.main && audit.landmarks.footer && unlabeledNav.length === 0 && audit.landmarks.navs.length >= 1) pass("A2", area, "landmarks header/main/footer/nav present with accessible nav name", `navs: ${audit.landmarks.navs.map((n) => n.label || n.labelledby).join(", ")}`);
    else fail("A2", area, "landmarks header/main/footer/nav present with accessible nav name", JSON.stringify(audit.landmarks));
    if (audit.svgs.total > 0 && audit.svgs.notHidden === 0) pass("A3", area, "decorative SVG icons aria-hidden or labelled", `${audit.svgs.total} svgs`); else if (audit.svgs.total === 0) warn("A3", area, "decorative SVG icons aria-hidden or labelled", "no svg in DOM"); else warn("A3", area, "decorative SVG icons aria-hidden or labelled", `${audit.svgs.notHidden}/${audit.svgs.total} svg without aria-hidden/label`);

    // --- console errors
    const expected404 = badResponses.filter((b) => isExpected404(b.url));
    const unexpectedBad = badResponses.filter((b) => !isExpected404(b.url));
    const errsNon404 = consoleErrors.filter((e) => !isExpected404(e.text) && !/Failed to load resource.*(404|favicon)/i.test(e.text));
    if (pageErrors.length === 0 && unexpectedBad.length === 0 && errsNon404.length === 0) pass("E1", area, "no console errors, page errors or unexpected failed requests", `expected/labelled 404s: ${expected404.map((b) => b.url.split("/").pop()).join(", ") || "none"}; console errors: ${consoleErrors.length}`);
    else fail("E1", area, "no console errors, page errors or unexpected failed requests", `pageErrors=${JSON.stringify(pageErrors)}; badResponses=${JSON.stringify(unexpectedBad)}; consoleErrors=${JSON.stringify(errsNon404.slice(0, 5))}`);
    if (failedReqs.length) warn("E2", area, "no failed requests", JSON.stringify(failedReqs.slice(0, 5)));

    // --- reduced motion emulation
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(250);
    const rm = await page.evaluate(S.reducedMotionAudit);
    if (rm.matches && rm.animatedCount === 0 && rm.scrollBehavior.html !== "smooth" && rm.scrollBehavior.body !== "smooth") pass("R1", area, "prefers-reduced-motion: reduce leaves no animations/transitions > 50ms and no smooth scrolling", `matches=${rm.matches}, animated=${rm.animatedCount}, scrollBehavior=${rm.scrollBehavior.html}/${rm.scrollBehavior.body}`);
    else fail("R1", area, "prefers-reduced-motion: reduce leaves no animations/transitions > 50ms and no smooth scrolling", `animated=${rm.animatedCount}: ${rm.animated.slice(0, 5).map((a) => `${a.el} anim=${a.animation} ${a.ad} trans=${a.td}`).join(" | ")}; scroll=${rm.scrollBehavior.html}/${rm.scrollBehavior.body}`);
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // --- screenshots: full page + per section
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: pathp.join(screensDir, `${vp.name}-full.png`), fullPage: true });
    const sectionRects = await page.evaluate(() => { const out = []; const h = document.querySelector("header"); if (h) out.push({ name: "00-header", top: 0, height: Math.min(h.getBoundingClientRect().height + 20, innerHeight) }); const secs = [...document.querySelectorAll("main section, body > section")]; secs.forEach((s, i) => { const r = s.getBoundingClientRect(); const label = (s.getAttribute("aria-label") || s.id || ("section-" + i)).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30); out.push({ name: String(i + 1).padStart(2, "0") + "-" + label, top: r.top + scrollY, height: r.height }); }); const f = document.querySelector("footer"); if (f) out.push({ name: "99-footer", top: f.getBoundingClientRect().top + scrollY, height: f.getBoundingClientRect().height }); return out; });
    report.viewports[vp.name].sections = sectionRects.map((s) => ({ name: s.name, top: Math.round(s.top), height: Math.round(s.height) }));
    for (const s of sectionRects) {
      if (s.height < 10) continue;
      await page.evaluate((top) => window.scrollTo(0, Math.max(0, top - 4)), s.top);
      await page.waitForTimeout(280);
      await page.screenshot({ path: pathp.join(screensDir, `${vp.name}-${s.name}.png`) });
    }
    // also scroll-triggered reveal check: after scrolling through page, count elements with opacity 0 / visibility hidden that contain text
    const hiddenText = await page.evaluate(() => [...document.querySelectorAll("main *, footer *")].filter(el => { const cs = getComputedStyle(el); return (parseFloat(cs.opacity) < 0.05 || cs.visibility === "hidden") && el.getBoundingClientRect().height > 10 && (el.innerText || "").trim().length > 20 && !el.closest("[hidden]"); }).map(el => describe(el)).slice(0, 10));
    if (hiddenText.length === 0) pass("V11", area, "all content visible after scroll (no scroll-reveal elements stuck hidden)", "none hidden");
    else fail("V11", area, "all content visible after scroll (no scroll-reveal elements stuck hidden)", hiddenText.join("; "));

    // ---- save per-viewport snapshot (incremental, survives an interrupted run)
    report.viewports[vp.name].consoleErrors = consoleErrors;
    report.viewports[vp.name].pageErrors = pageErrors;
    report.viewports[vp.name].badResponses = badResponses;
    {
      const partialPath = pathp.join(reportsDir, `browser-partial-${vp.name}.json`);
      fsp.writeFileSync(partialPath, JSON.stringify({ baseUrl, viewport: vp.name, browser: report.browser, results: report.results, summary: { pass: report.results.filter((r) => r.status === "PASS").length, fail: report.results.filter((r) => r.status === "FAIL").length, warn: report.results.filter((r) => r.status === "WARN").length } }, null, 2));
    }
    await ctx.close();
  }

  // --- reduced-motion context load check (separate context so CSS media is active at load)
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(baseUrl + "/", { waitUntil: "networkidle", timeout: 45000 }).catch(() => null);
    await page.waitForTimeout(300);
    const rm = await page.evaluate(S.reducedMotionAudit);
    if (rm.matches && rm.animatedCount === 0) pass("R2", "reduced-motion", "fresh context with reducedMotion=reduce has no animations/transitions > 50ms at load", `animated=${rm.animatedCount}`);
    else fail("R2", "reduced-motion", "fresh context with reducedMotion=reduce has no animations/transitions > 50ms at load", `animated=${rm.animatedCount}: ${rm.animated.slice(0, 4).map((a) => `${a.el} ${a.ad}/${a.td}`).join(" | ")}`);
    await ctx.close();
  }

  await browser.close();
  report.finishedAt = new Date().toISOString();
  report.summary = { pass: report.results.filter((r) => r.status === "PASS").length, fail: report.results.filter((r) => r.status === "FAIL").length, warn: report.results.filter((r) => r.status === "WARN").length };
  fsp.writeFileSync(pathp.join(reportsDir, only ? `browser-report-${only}.json` : "browser-report.json"), JSON.stringify(report, null, 2));
  return report;
}

export function formatReport(report) {
  const lines = [];
  let lastArea = "";
  lines.push(`== Browser gate == base=${report.baseUrl} browser=${report.browser ? report.browser.version : "?"} (${report.browser ? report.browser.executable : "?"})`);
  for (const r of report.results) {
    if (r.area !== lastArea) { lines.push(`\n## ${r.area}`); lastArea = r.area; }
    lines.push(`${r.status.padEnd(4)} ${r.id.padEnd(6)} ${r.requirement}\n       ${r.evidence}`);
  }
  lines.push(`\nSUMMARY: PASS=${report.summary.pass} FAIL=${report.summary.fail} WARN=${report.summary.warn}`);
  if (report.summary.fail) { lines.push("FAILURES:"); for (const f of report.results.filter((x) => x.status === "FAIL")) lines.push(`  - [${f.id}][${f.area}] ${f.requirement} — ${f.evidence}`); }
  return lines.join("\n");
}
