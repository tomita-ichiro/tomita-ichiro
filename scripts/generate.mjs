/**
 * Generates original flat editorial SVG cards for github.com/tomita-ichiro
 * Disciplined 2-Accent Palette — 100% matched to ichiro.dev Light Mode:
 *   Neutrals: Obsidian #0B101B · Slate #151E30 · Crisp White #FFFFFF · Studio Paper #F4F5F7 · Muted #4B5A70
 *   Accents (ONLY 2): Cobalt Blue #2563EB · Solar Ember #FF5A1F
 * Typography: Bricolage Grotesque (800/600/400) + JetBrains Mono (500), measured via opentype.js + wawoff2.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import wawoff2 from 'wawoff2';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FONTS_DIR = path.join(__dirname, 'fonts');
const OUT_DIR = path.join(ROOT, 'assets');

const data = JSON.parse(await readFile(path.join(ROOT, 'data', 'profile.json'), 'utf8'));

// ---------- Disciplined ichiro.dev Light Mode Palette (Neutrals + Cobalt + Ember ONLY) ----------
const C = {
  obsidian: '#0B101B',     // ichiro.dev Light Mode primary ink & deep anchor canvas
  obsidianElev: '#151E30', // Elevated dark slate surface inside Obsidian cards
  slate: '#4B5A70',        // ichiro.dev Light Mode muted text on light surfaces (>= 6.3:1)
  mutedDark: '#94A3B8',    // Cool silver-slate muted text on Obsidian (>= 7.5:1)
  paper: '#F4F5F7',        // ichiro.dev Light Mode studio background
  paperSoft: '#E5E8EE',    // Subtle elevated chip surface on Studio Paper
  white: '#FFFFFF',        // Crisp elevated white card surface
  cobalt: '#2563EB',       // ichiro.dev Light Mode Primary Accent (Cobalt Blue)
  cobaltDeep: '#1D4ED8',   // Deep Cobalt for subtle chip/button fills on Cobalt
  cobaltSoft: '#EFF6FF',   // Crisp ice-white text on Cobalt (>= 4.8:1 AA)
  cobaltLight: '#60A5FA',  // Readable light Cobalt accent on Obsidian (>= 7.0:1 AA)
  ember: '#FF5A1F',        // ichiro.dev Light Mode Secondary Accent (Solar Ember)
};

// ---------- WCAG Contrast Guardrail ----------
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function relLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrastRatio(fg, bg) {
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function assertContrast(label, fg, bg, min = 4.5) {
  const ratio = contrastRatio(fg, bg);
  if (ratio < min) {
    throw new Error(`WCAG contrast failure [${label}]: ${fg} on ${bg} = ${ratio.toFixed(2)}:1 (min ${min}:1)`);
  }
  return ratio.toFixed(2);
}

const contrastChecks = [
  ['white on obsidian', C.white, C.obsidian, 4.5],
  ['paper on obsidian', C.paper, C.obsidian, 4.5],
  ['mutedDark on obsidian', C.mutedDark, C.obsidian, 4.5],
  ['cobaltLight on obsidian', C.cobaltLight, C.obsidian, 4.5],
  ['ember on obsidian', C.ember, C.obsidian, 4.5],
  ['obsidian on white', C.obsidian, C.white, 4.5],
  ['slate on white', C.slate, C.white, 4.5],
  ['obsidian on paper', C.obsidian, C.paper, 4.5],
  ['slate on paper', C.slate, C.paper, 4.5],
  ['obsidian on ember', C.obsidian, C.ember, 4.5],
  ['white on cobalt', C.white, C.cobalt, 4.5],
  ['cobaltSoft on cobalt', C.cobaltSoft, C.cobalt, 4.5],
];
for (const [lbl, fg, bg, min] of contrastChecks) {
  assertContrast(lbl, fg, bg, min);
}

// ---------- Fonts: Load WOFF2, Decompress via wawoff2, Measure via opentype.js ----------
async function loadFont(fileKey, family) {
  const woff2Buf = await readFile(path.join(FONTS_DIR, `${fileKey}.woff2`));
  const ttfBytes = await wawoff2.decompress(woff2Buf);
  const ab = ttfBytes.buffer.slice(ttfBytes.byteOffset, ttfBytes.byteOffset + ttfBytes.byteLength);
  return {
    family,
    font: opentype.parse(ab),
    b64: woff2Buf.toString('base64'),
  };
}

const F = {
  black: await loadFont('display-800', 'BricolageBlack'),
  semi: await loadFont('display-600', 'BricolageSemi'),
  reg: await loadFont('display-400', 'BricolageReg'),
  mono: await loadFont('mono-500', 'JBMono'),
};

const TRACK = {
  black: -0.032,
  semi: -0.014,
  reg: -0.005,
  mono: 0.075,
};

function measure(str, fKey, size) {
  const t = String(str);
  return F[fKey].font.getAdvanceWidth(t, size) + TRACK[fKey] * size * Math.max(0, t.length - 1);
}

function fitSize(str, fKey, maxSize, maxWidth, minSize = 11) {
  let s = maxSize;
  while (s > minSize && measure(str, fKey, s) > maxWidth) s -= 0.5;
  return s;
}

function wrapLines(str, fKey, size, maxWidth, maxLines = 3) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (measure(test, fKey, size) <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && measure(last + '…', fKey, size) > maxWidth) {
      last = last.slice(0, -1);
    }
    kept[maxLines - 1] = last.trimEnd() + '…';
    return kept;
  }
  return lines;
}

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function txt(x, y, str, { f = 'semi', size = 20, fill = C.white, anchor = 'start', opacity = 1 } = {}) {
  const ls = (TRACK[f] * size).toFixed(2);
  const aAttr = anchor !== 'start' ? ` text-anchor="${anchor}"` : '';
  const oAttr = opacity !== 1 ? ` fill-opacity="${opacity}"` : '';
  return `<text x="${x}" y="${y}" font-family="${F[f].family}" font-size="${size}" letter-spacing="${ls}" fill="${fill}"${aAttr}${oAttr}>${esc(str)}</text>`;
}

function mono(x, y, str, opts = {}) {
  return txt(x, y, String(str).toUpperCase(), { f: 'mono', size: 12.5, fill: C.obsidian, ...opts });
}

function pill(x, y, str, { bg = C.cobalt, fg = C.white, size = 11.5, padX = 12, h = 26, rx = 13 } = {}) {
  const up = String(str).toUpperCase();
  const tw = measure(up, 'mono', size);
  const w = Math.ceil(tw + padX * 2);
  const baseline = y + Math.round(h * 0.67);
  return {
    w,
    svg: `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${bg}"/>${mono(x + padX, baseline, up, { size, fill: fg })}</g>`,
  };
}

function wrapSvg(w, h, usedFonts, title, body, extraCss = '') {
  const faces = usedFonts
    .map((k) => `@font-face{font-family:${F[k].family};src:url(data:font/woff2;base64,${F[k].b64}) format("woff2");}`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
${faces}
.rise{animation:rise .45s cubic-bezier(.2,.8,.2,1) both}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .42s cubic-bezier(.3,1.2,.5,1) both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes pop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
${extraCss}
@media (prefers-reduced-motion: reduce){*{animation:none !important}}
</style>
${body}
</svg>
`;
}

function anim(content, delay = 0, kind = 'rise') {
  return `<g class="${kind}" style="animation-delay:${delay.toFixed(2)}s">${content}</g>`;
}

// =========================================================================
// 1. HERO CARD (900 x 360) — Obsidian Canvas + Disciplined Cobalt & Ember Kinetic Sculpture
// =========================================================================
function buildHero() {
  const W = 900;
  const H = 360;
  const lastW = measure(data.name.last, 'black', 74);

  const heroCss = `
.spin-cw{transform-box:fill-box;transform-origin:center;animation:spinCW 16s linear infinite}
.spin-ccw{transform-box:fill-box;transform-origin:center;animation:spinCCW 20s linear infinite}
.slide-a{animation:slideA 4.2s ease-in-out infinite}
.slide-b{animation:slideB 5.0s ease-in-out infinite}
.slide-c{animation:slideC 3.8s ease-in-out infinite}
.bar-1{transform-box:fill-box;transform-origin:bottom;animation:barPulse 2.8s ease-in-out infinite}
.bar-2{transform-box:fill-box;transform-origin:bottom;animation:barPulse 3.3s ease-in-out .4s infinite}
.bar-3{transform-box:fill-box;transform-origin:bottom;animation:barPulse 2.5s ease-in-out .8s infinite}
.bar-4{transform-box:fill-box;transform-origin:bottom;animation:barPulse 3.6s ease-in-out .2s infinite}
.beacon{animation:beacon 2.4s ease-in-out infinite}
@keyframes spinCW{to{transform:rotate(360deg)}}
@keyframes spinCCW{to{transform:rotate(-360deg)}}
@keyframes slideA{0%,100%{transform:translateX(0)}50%{transform:translateX(38px)}}
@keyframes slideB{0%,100%{transform:translateX(32px)}50%{transform:translateX(0)}}
@keyframes slideC{0%,100%{transform:translateX(8px)}50%{transform:translateX(44px)}}
@keyframes barPulse{0%,100%{transform:scaleY(.52)}50%{transform:scaleY(1)}}
@keyframes beacon{0%,100%{opacity:1}50%{opacity:.35}}
`;

  const signalLoop = 'M 634 156 L 634 176 M 722 246 L 742 246 M 798 192 L 798 212 M 694 96 L 714 96';
  const pulsePath = 'M 634 96 L 786 96 L 786 266 L 634 266 Z';

  const sculpture = `
    <clipPath id="heroClip"><rect width="${W}" height="${H}" rx="28"/></clipPath>
    <g clip-path="url(#heroClip)">
      <rect x="556" y="24" width="320" height="312" rx="24" fill="${C.obsidianElev}"/>
      <path d="${pulsePath}" fill="none" stroke="${C.white}" stroke-opacity="0.12" stroke-width="1.5" stroke-dasharray="4 6"/>
      <path d="${signalLoop}" fill="none" stroke="${C.cobaltLight}" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>

      <!-- Traveling calm signal dot behind the 4 modules -->
      <circle r="5" fill="${C.white}" stroke="${C.obsidian}" stroke-width="1.8">
        <animateMotion dur="7.5s" repeatCount="indefinite" path="${pulsePath}"/>
      </circle>

      <!-- Module 1 (Top-Left): Crisp Studio Paper Rotary Node -->
      ${anim(
        `<g>
          <circle cx="634" cy="96" r="54" fill="${C.paper}"/>
          <g class="spin-ccw">
            <circle cx="634" cy="96" r="42" fill="#000" fill-opacity="0"/>
            <path d="M 634 62 A 34 34 0 0 1 668 96" fill="none" stroke="${C.obsidian}" stroke-width="7" stroke-linecap="round"/>
            <path d="M 634 130 A 34 34 0 0 1 600 96" fill="none" stroke="${C.cobalt}" stroke-width="7" stroke-linecap="round"/>
          </g>
          <circle cx="634" cy="96" r="10" fill="${C.obsidian}"/>
        </g>`,
        0.06,
        'pop'
      )}

      <!-- Module 2 (Top-Right): Cobalt Blue Orbital Telemetry Dial -->
      ${anim(
        `<g>
          <rect x="708" y="42" width="150" height="150" rx="28" fill="${C.cobalt}"/>
          <circle cx="783" cy="117" r="48" fill="none" stroke="${C.white}" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="5 7"/>
          <g class="spin-cw">
            <circle cx="783" cy="117" r="56" fill="#000" fill-opacity="0"/>
            <path d="M 783 69 A 48 48 0 0 1 831 117" fill="none" stroke="${C.white}" stroke-width="5" stroke-linecap="round"/>
            <circle cx="831" cy="117" r="7.5" fill="${C.ember}" stroke="${C.white}" stroke-width="2"/>
            <circle cx="735" cy="117" r="4.5" fill="${C.white}"/>
          </g>
          <circle cx="783" cy="117" r="18" fill="${C.obsidian}"/>
          <circle cx="783" cy="117" r="5.5" fill="${C.white}" class="beacon"/>
        </g>`,
        0.12,
        'pop'
      )}

      <!-- Module 3 (Bottom-Left): Solar Ember Gliding Workflow Bars -->
      ${anim(
        `<g>
          <rect x="576" y="172" width="144" height="146" rx="26" fill="${C.ember}"/>
          <circle cx="600" cy="196" r="5" fill="${C.obsidian}"/>
          <circle cx="616" cy="196" r="5" fill="${C.obsidian}" fill-opacity="0.32"/>
          <rect x="594" y="218" width="108" height="18" rx="9" fill="${C.obsidian}" fill-opacity="0.20"/>
          <rect x="594" y="218" width="66" height="18" rx="9" fill="${C.obsidian}" class="slide-a"/>
          <rect x="594" y="248" width="108" height="18" rx="9" fill="${C.obsidian}" fill-opacity="0.20"/>
          <rect x="594" y="248" width="72" height="18" rx="9" fill="${C.white}" class="slide-b"/>
          <rect x="594" y="278" width="108" height="18" rx="9" fill="${C.obsidian}" fill-opacity="0.20"/>
          <rect x="594" y="278" width="58" height="18" rx="9" fill="${C.obsidian}" class="slide-c"/>
        </g>`,
        0.18,
        'pop'
      )}

      <!-- Module 4 (Bottom-Right): Crisp White Stepped Signal Matrix -->
      ${anim(
        `<g>
          <rect x="738" y="210" width="120" height="108" rx="24" fill="${C.white}"/>
          <rect x="758" y="246" width="14" height="52" rx="7" fill="${C.obsidian}" class="bar-1"/>
          <rect x="780" y="232" width="14" height="66" rx="7" fill="${C.cobalt}" class="bar-2"/>
          <rect x="802" y="252" width="14" height="46" rx="7" fill="${C.ember}" class="bar-3"/>
          <rect x="824" y="236" width="14" height="62" rx="7" fill="${C.obsidian}" class="bar-4"/>
        </g>`,
        0.24,
        'pop'
      )}
    </g>`;

  const body = `
    <rect width="${W}" height="${H}" rx="28" fill="${C.obsidian}"/>
    ${sculpture}
    ${anim(txt(50, 118, data.name.first, { f: 'black', size: 74, fill: C.white }), 0.02)}
    ${anim(
      txt(50, 194, data.name.last, { f: 'black', size: 74, fill: C.cobaltLight }) +
        `<circle cx="${(50 + lastW + 15).toFixed(1)}" cy="186" r="9" fill="${C.ember}"/>`,
      0.07
    )}
    ${anim(
      txt(52, 242, data.tagline[0], { f: 'semi', size: 21, fill: C.paper }) +
        txt(52, 270, data.tagline[1], { f: 'semi', size: 21, fill: C.mutedDark }),
      0.13
    )}
    <line x1="50" y1="306" x2="528" y2="306" stroke="${C.white}" stroke-opacity="0.14" stroke-width="1"/>
    ${anim(
      `<circle cx="56" cy="329" r="4" fill="${C.ember}" class="beacon"/>` +
        mono(68, 333, data.footerLeft, { size: 12, fill: C.mutedDark }) +
        mono(528, 333, data.footerRight, { size: 12, fill: C.cobaltLight, anchor: 'end' }),
      0.18
    )}
  `;

  return wrapSvg(W, H, ['black', 'semi', 'mono'], 'Ichiro Tomita — AI Workflow Automation, Backend Systems & OT Security', body, heroCss);
}

// =========================================================================
// 2. HIGHLIGHTS BENTO CARD (900 x 540) — Cohesive Neutrals + Cobalt + Solar Ember
// =========================================================================
function buildHighlights() {
  const W = 900;
  const H = 540;
  const h = data.highlights;
  const pad = 28;
  const gap = 16;

  const hlCss = `
.sweep{transform-box:fill-box;transform-origin:left;animation:sweep .75s cubic-bezier(.2,.8,.2,1) both}
.orbit-slow{transform-box:fill-box;transform-origin:center;animation:orbitSlow 14s linear infinite}
@keyframes sweep{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes orbitSlow{to{transform:rotate(360deg)}}
`;

  // Row 1: 500 + 16 + 328 = 844
  const r1y = 28;
  const r1h = 186;
  const t1w = 500;
  const t2x = pad + t1w + gap;
  const t2w = W - pad * 2 - t1w - gap;

  const barX = pad + 26;
  const barY = r1y + 124;
  const barW = t1w - 52;
  const totalRepos = h.repos.segments.reduce((a, s) => a + s.count, 0);
  let curX = barX;
  const repoBars = h.repos.segments
    .map((seg, i) => {
      const segW = i === h.repos.segments.length - 1 ? barX + barW - curX : Math.round((seg.count / totalRepos) * barW) - 3;
      const rect = `<rect x="${curX}" y="${barY}" width="${segW}" height="12" rx="6" fill="${C[seg.color]}" class="sweep" style="animation-delay:${(0.18 + i * 0.08).toFixed(2)}s"/>`;
      curX += segW + 4;
      return rect;
    })
    .join('');

  // Tile 1: Crisp Studio White (#FFFFFF) — airy editorial anchor
  const tile1 = `
    <rect x="${pad}" y="${r1y}" width="${t1w}" height="${r1h}" rx="22" fill="${C.white}"/>
    ${mono(pad + 26, r1y + 34, h.repos.label, { size: 12, fill: C.slate })}
    ${txt(pad + 24, r1y + 108, h.repos.value, { f: 'black', size: 78, fill: C.obsidian })}
    ${txt(pad + 126, r1y + 92, 'public repositories', { f: 'semi', size: 22, fill: C.obsidian })}
    ${mono(pad + 126, r1y + 112, '5 AI · 3 OT/SEC · 7 FULL-STACK & WEB', { size: 11, fill: C.slate })}
    ${repoBars}
    ${txt(pad + 26, r1y + 163, h.repos.caption, { f: 'semi', size: 14.5, fill: C.obsidian })}
  `;

  // Tile 2: Cobalt Blue (#2563EB) — primary ichiro.dev accent
  const tile2 = `
    <rect x="${t2x}" y="${r1y}" width="${t2w}" height="${r1h}" rx="22" fill="${C.cobalt}"/>
    ${mono(t2x + 24, r1y + 34, h.cgpa.label, { size: 12, fill: C.cobaltSoft })}
    ${txt(t2x + 22, r1y + 112, h.cgpa.value, { f: 'black', size: 78, fill: C.white })}
    ${txt(t2x + 24, r1y + 144, h.cgpa.caption, { f: 'semi', size: 17, fill: C.white })}
    ${mono(t2x + 24, r1y + 166, h.cgpa.sub, { size: 11.5, fill: C.cobaltSoft })}
  `;

  // Row 2: 3 equal tiles (270 + 17 + 270 + 17 + 270 = 844)
  const r2y = r1y + r1h + gap;
  const r2h = 148;
  const tw = 270;
  const g2 = 17;
  const x3 = pad;
  const x4 = pad + tw + g2;
  const x5 = pad + (tw + g2) * 2;

  // Tile 3: Elevated Dark Slate (#151E30) with clean hairline — calm monochrome contrast
  const tile3 = `
    <rect x="${x3}" y="${r2y}" width="${tw}" height="${r2h}" rx="22" fill="${C.obsidianElev}" stroke="${C.white}" stroke-opacity="0.10" stroke-width="1"/>
    ${mono(x3 + 22, r2y + 32, h.internships.label, { size: 11.5, fill: C.cobaltLight })}
    ${txt(x3 + 20, r2y + 98, h.internships.value, { f: 'black', size: 54, fill: C.white })}
    ${mono(x3 + 22, r2y + 128, h.internships.sub, { size: 11, fill: C.mutedDark })}
  `;

  // Tile 4: Solar Ember (#FF5A1F) — secondary ichiro.dev accent
  const tile4 = `
    <rect x="${x4}" y="${r2y}" width="${tw}" height="${r2h}" rx="22" fill="${C.ember}"/>
    ${mono(x4 + 22, r2y + 32, h.capstone.label, { size: 11.5, fill: C.obsidian })}
    ${txt(x4 + 20, r2y + 98, h.capstone.value, { f: 'black', size: 54, fill: C.obsidian })}
    ${mono(x4 + 22, r2y + 128, h.capstone.sub, { size: 11, fill: C.obsidian, opacity: 0.85 })}
  `;

  // Tile 5: Studio Paper (#F4F5F7) with crisp Cobalt rotating orbital badge
  const ox = x5 + tw - 34;
  const oy = r2y + 34;
  const miniOrbit = `
    <circle cx="${ox}" cy="${oy}" r="13" fill="none" stroke="${C.cobalt}" stroke-opacity="0.28" stroke-width="1.5"/>
    <g class="orbit-slow">
      <circle cx="${ox}" cy="${oy}" r="17" fill="#000" fill-opacity="0"/>
      <circle cx="${ox + 13}" cy="${oy}" r="3.5" fill="${C.ember}"/>
    </g>
    <circle cx="${ox}" cy="${oy}" r="3.5" fill="${C.cobalt}"/>
  `;
  const tile5 = `
    <rect x="${x5}" y="${r2y}" width="${tw}" height="${r2h}" rx="22" fill="${C.paper}"/>
    ${mono(x5 + 22, r2y + 32, h.languages.label, { size: 11.5, fill: C.slate })}
    ${miniOrbit}
    ${txt(x5 + 20, r2y + 98, h.languages.value, { f: 'black', size: 58, fill: C.obsidian })}
    ${mono(x5 + 22, r2y + 128, h.languages.sub, { size: 11, fill: C.slate })}
  `;

  // Row 3: Focus Distribution Bar + Pill Banner
  const fb = h.focusBar;
  const fY = r2y + r2h + 26;
  const fullW = W - pad * 2;
  let fx = pad;
  const focusBarSegs = fb.segments
    .map((s, i) => {
      const sw = i === fb.segments.length - 1 ? pad + fullW - fx : Math.round((s.pct / 100) * fullW) - 4;
      const r = `<rect x="${fx}" y="${fY + 18}" width="${sw}" height="18" rx="9" fill="${C[s.color]}" class="sweep" style="animation-delay:${(0.28 + i * 0.1).toFixed(2)}s"/>`;
      fx += sw + 5;
      return r;
    })
    .join('');

  let lx = pad;
  const legendItems = fb.segments
    .map((s) => {
      const lbl = `${s.label.toUpperCase()} ${s.pct}%`;
      const item = `<rect x="${lx}" y="${fY + 47}" width="10" height="10" rx="3" fill="${C[s.color]}"/>${mono(lx + 16, fY + 56, lbl, { size: 11.5, fill: C.mutedDark })}`;
      lx += Math.ceil(measure(lbl, 'mono', 11.5)) + 36;
      return item;
    })
    .join('');

  const pillY = fY + 76;
  const focusSection = `
    ${mono(pad, fY + 4, fb.label, { size: 12, fill: C.mutedDark })}
    ${txt(W - pad, fY + 6, fb.rightLabel, { f: 'semi', size: 19, fill: C.white, anchor: 'end' })}
    ${focusBarSegs}
    ${legendItems}
    <rect x="${pad}" y="${pillY}" width="${fullW}" height="52" rx="26" fill="${C.obsidianElev}" stroke="${C.white}" stroke-opacity="0.16" stroke-width="1.5"/>
    ${mono(pad + 26, pillY + 31, fb.pillLabel, { size: 12, fill: C.cobaltLight })}
    ${txt(W - pad - 26, pillY + 33, fb.pillValue, { f: 'semi', size: 19, fill: C.white, anchor: 'end' })}
  `;

  const body = `
    <rect width="${W}" height="${H}" rx="28" fill="${C.obsidian}"/>
    ${anim(tile1, 0.03)}
    ${anim(tile2, 0.08)}
    ${anim(tile3, 0.13)}
    ${anim(tile4, 0.18)}
    ${anim(tile5, 0.23)}
    ${anim(focusSection, 0.28)}
  `;

  return wrapSvg(W, H, ['black', 'semi', 'mono'], 'Ichiro Tomita — Verified Engineering Proof & Focus', body, hlCss);
}

// =========================================================================
// 3. CLICKABLE FLAGSHIP PROJECT CARDS (440 x 216 each, flat editorial)
// =========================================================================
function buildProjectCard(p, index) {
  const W = 440;
  const H = 216;
  const pad = 24;

  const palettes = {
    cobalt: {
      bg: C.cobalt,
      stroke: 'none',
      title: C.white,
      desc: C.cobaltSoft,
      tags: C.white,
      tagBg: C.cobaltDeep,
      arrowBg: C.cobaltDeep,
      arrowFg: C.white,
    },
    obsidian: {
      bg: C.obsidian,
      stroke: 'none',
      title: C.white,
      desc: C.mutedDark,
      tags: C.paper,
      tagBg: C.obsidianElev,
      arrowBg: C.obsidianElev,
      arrowFg: C.white,
    },
    paper: {
      bg: C.paper,
      stroke: `stroke="${C.obsidian}" stroke-opacity="0.11" stroke-width="1.2"`,
      title: C.obsidian,
      desc: C.slate,
      tags: C.obsidian,
      tagBg: C.paperSoft,
      arrowBg: C.paperSoft,
      arrowFg: C.obsidian,
    },
  };

  const badgeColors = {
    whiteOnCobalt: { bg: C.white, fg: C.obsidian },
    cobalt: { bg: C.cobalt, fg: C.white },
    ember: { bg: C.ember, fg: C.obsidian },
    paper: { bg: C.paper, fg: C.obsidian },
  };

  const st = palettes[p.surface];
  const bc = badgeColors[p.badgeTone];
  const badgeObj = pill(pad, 22, p.badge, { bg: bc.bg, fg: bc.fg, size: 11, padX: 11, h: 24, rx: 12 });

  const titleSize = fitSize(p.title, 'black', 24, W - pad * 2, 18);
  const descLines = wrapLines(p.description, 'reg', 14, W - pad * 2, 3);
  const descSvg = descLines
    .map((ln, idx) => txt(pad, 108 + idx * 19, ln, { f: 'reg', size: 14, fill: st.desc }))
    .join('');

  const tagsText = p.tags.toUpperCase();
  const tagSize = fitSize(tagsText, 'mono', 11, W - pad * 2 - 20, 9.5);

  const arrow = `
    <circle cx="${W - pad - 15}" cy="34" r="15" fill="${st.arrowBg}"/>
    <path d="M ${W - pad - 20} 39 L ${W - pad - 11} 30 M ${W - pad - 18} 30 L ${W - pad - 11} 30 L ${W - pad - 11} 37" fill="none" stroke="${st.arrowFg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  `;

  const rectStroke = st.stroke === 'none' ? '' : ` ${st.stroke}`;
  const body = `
    <rect x="0.6" y="0.6" width="${W - 1.2}" height="${H - 1.2}" rx="22" fill="${st.bg}"${rectStroke}/>
    ${anim(badgeObj.svg + arrow, 0.03 + index * 0.03)}
    ${anim(txt(pad, 82, p.title, { f: 'black', size: titleSize, fill: st.title }), 0.06 + index * 0.03)}
    ${anim(descSvg, 0.09 + index * 0.03)}
    <rect x="${pad}" y="${H - 44}" width="${W - pad * 2}" height="26" rx="13" fill="${st.tagBg}"/>
    ${mono(pad + 12, H - 27, tagsText, { size: tagSize, fill: st.tags })}
  `;

  return wrapSvg(W, H, ['black', 'reg', 'mono'], `${p.title} — ${p.tags}`, body);
}

// =========================================================================
// 4. STUDIO PAPER TRACK RECORD SHEET (900 x 514) — Pure ichiro.dev Light Sheet
// =========================================================================
function buildJourney() {
  const W = 900;
  const pad = 44;
  const j = data.journey;
  const rowStart = 128;
  const rowH = 66;
  const H = rowStart + j.rows.length * rowH + 56;

  const pillMap = {
    cobalt: { bg: C.cobalt, fg: C.white },
    ember: { bg: C.ember, fg: C.obsidian },
    obsidian: { bg: C.obsidian, fg: C.white },
  };

  const rowsSvg = j.rows
    .map((r, i) => {
      const y = rowStart + i * rowH;
      const midY = y + 41;
      const orgSize = 27;
      const orgX = pad + 62;
      const orgW = measure(r.org, 'black', orgSize);
      const pm = pillMap[r.pillColor];
      const badge = r.pill
        ? pill(Math.round(orgX + orgW + 14), y + 19, r.pill, {
            bg: pm.bg,
            fg: pm.fg,
            size: 11,
            padX: 10,
            h: 24,
            rx: 12,
          }).svg
        : '';

      const maxDetailW = W - pad - (orgX + orgW + (r.pill ? 128 : 20));
      const detailSize = fitSize(r.detail, 'mono', 12, Math.max(220, maxDetailW), 10);

      return anim(
        `
        <line x1="${pad}" y1="${y}" x2="${W - pad}" y2="${y}" stroke="${C.obsidian}" stroke-opacity="0.10" stroke-width="1"/>
        ${mono(pad, midY - 2, r.year, { size: 13.5, fill: C.slate })}
        ${txt(orgX, midY, r.org, { f: 'black', size: orgSize, fill: C.obsidian })}
        ${badge}
        ${mono(W - pad, midY - 2, r.detail, { size: detailSize, fill: C.slate, anchor: 'end' })}
      `,
        0.05 + i * 0.05
      );
    })
    .join('');

  const footY = rowStart + j.rows.length * rowH;

  const body = `
    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="28" fill="${C.paper}" stroke="${C.obsidian}" stroke-opacity="0.11" stroke-width="1.5"/>
    ${anim(
      txt(pad, 78, j.title, { f: 'black', size: 46, fill: C.obsidian }) +
        mono(W - pad, 74, j.subtitle, { size: 12.5, fill: C.slate, anchor: 'end' }),
      0.02
    )}
    ${rowsSvg}
    <line x1="${pad}" y1="${footY}" x2="${W - pad}" y2="${footY}" stroke="${C.obsidian}" stroke-opacity="0.10" stroke-width="1"/>
    ${mono(pad, footY + 34, j.footerLeft, { size: 11.5, fill: C.slate })}
    ${mono(W - pad, footY + 34, j.footerRight, { size: 11.5, fill: C.slate, anchor: 'end' })}
  `;

  return wrapSvg(W, H, ['black', 'mono'], 'Ichiro Tomita — Track Record: Experience, Training & Education', body);
}

// =========================================================================
// WRITE ALL GENERATED SVGs
// =========================================================================
await mkdir(OUT_DIR, { recursive: true });

const outputs = [
  ['hero.svg', buildHero()],
  ['highlights.svg', buildHighlights()],
  ...data.projects.map((p, i) => [p.file, buildProjectCard(p, i)]),
  ['journey.svg', buildJourney()],
];

for (const [name, content] of outputs) {
  const outPath = path.join(OUT_DIR, name);
  await writeFile(outPath, content, 'utf8');
  console.log(`Generated assets/${name} (${(Buffer.byteLength(content, 'utf8') / 1024).toFixed(1)} KB)`);
}
console.log(`WCAG contrast assertions passed (${contrastChecks.length}/${contrastChecks.length} surface pairs).`);
