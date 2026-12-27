#!/usr/bin/env node
/**
 * Builds bespoke animated SVG assets for Alumos's Ice-Blue × Soft Sakura GitHub Profile:
 *   - assets/hero-dark.svg            (Dark mode animated hero banner with vector anime title)
 *   - assets/hero-light.svg           (Light mode animated hero banner with vector anime title)
 *   - assets/divider-dark.svg         (Delicate ice-blue & sakura hairline divider — dark)
 *   - assets/divider-light.svg        (Delicate ice-blue & sakura hairline divider — light)
 *   - preview/snake-preview-dark.svg  (Local preview mockup matching Platane/snk dark palette)
 *   - preview/snake-preview-light.svg (Local preview mockup matching Platane/snk light palette)
 */

import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ASSETS = path.join(ROOT, "assets");
const PREVIEW = path.join(ROOT, "preview");
const SCRIPTS = path.join(ROOT, "scripts");

const HERO_THEMES = {
  dark: {
    imageFile: "banner-dark.jpg",
    border: "#2B3A55",
    veilStart: "#0E1525",
    veilMid: "#131D32",
    rubyFill: "#A3D8FF",
    titleStops: ["#9AD8FF", "#FFFFFF", "#F6C5E2"],
    titleStroke: "rgba(255, 255, 255, 0.42)",
    titleShadow: "rgba(86, 162, 232, 0.42)",
    sparkleBlue: "#89CFF0",
    sparklePink: "#F5C2E7",
    subtitle: "#C7D8EE",
    slashColor: "#89CFF0",
    accentStart: "#89CFF0",
    accentMid: "#B4C6FC",
    accentEnd: "#F4B8D8",
    petalFill: "#F5C2E7",
    frostFill: "#D8EEFF",
    pillBg: "rgba(17, 25, 42, 0.74)",
    pillBorder: "rgba(137, 207, 240, 0.42)",
    pillText: "#DCF0FF",
    pillDot: "#89CFF0",
    dividerGrad: ["#131824", "#89CFF0", "#F4B8D8", "#89CFF0", "#131824"],
    dividerPetal: "#F4B8D8",
    dividerDot: "#89CFF0",
  },
  light: {
    imageFile: "banner-light.jpg",
    border: "#D4E4F4",
    veilStart: "#F2F8FF",
    veilMid: "#F6F8FD",
    rubyFill: "#4A8FD1",
    titleStops: ["#3478BF", "#5C8FD4", "#C9759E"],
    titleStroke: "rgba(255, 255, 255, 0.92)",
    titleShadow: "rgba(91, 155, 213, 0.28)",
    sparkleBlue: "#4A8FD1",
    sparklePink: "#DF8CB3",
    subtitle: "#4E637D",
    slashColor: "#4A8FD1",
    accentStart: "#4A8FD1",
    accentMid: "#89B4FA",
    accentEnd: "#E28CB5",
    petalFill: "#E8A0BF",
    frostFill: "#FFFFFF",
    pillBg: "rgba(255, 255, 255, 0.84)",
    pillBorder: "rgba(74, 143, 209, 0.34)",
    pillText: "#335B85",
    pillDot: "#4A8FD1",
    dividerGrad: ["#F5FAFF", "#6BA6E0", "#DF8CB3", "#6BA6E0", "#F5FAFF"],
    dividerPetal: "#DF8CB3",
    dividerDot: "#4A8FD1",
  },
};

function star4Path(r) {
  const c = (r * 0.24).toFixed(2);
  const R = r.toFixed(2);
  return `M0,-${R} Q${c},-${c} ${R},0 Q${c},${c} 0,${R} Q-${c},${c} -${R},0 Q-${c},-${c} 0,-${R} Z`;
}

function renderHeroSvg(themeKey, base64Jpg, titlePaths) {
  const t = HERO_THEMES[themeKey];
  const isDark = themeKey === "dark";

  const petals = [
    { x: 110, y: -15, s: 0.98, dur: 11.5, del: 0, rot: 25, op: 0.74 },
    { x: 265, y: -20, s: 0.74, dur: 14.2, del: -3.2, rot: -15, op: 0.6 },
    { x: 430, y: -18, s: 1.02, dur: 12.6, del: -6.4, rot: 40, op: 0.68 },
    { x: 585, y: -24, s: 0.7, dur: 15.4, del: -1.8, rot: 12, op: 0.54 },
    { x: 760, y: -16, s: 0.84, dur: 13.1, del: -8.1, rot: -30, op: 0.62 },
    { x: 1090, y: -20, s: 0.8, dur: 12.2, del: -4.5, rot: 22, op: 0.58 },
  ];

  const frostMotes = [
    { cx: 112, cy: 86, r: 1.9, dur: 5.5, del: 0 },
    { cx: 315, cy: 110, r: 1.5, dur: 6.8, del: -2.1 },
    { cx: 472, cy: 76, r: 2.0, dur: 6.1, del: -3.4 },
    { cx: 540, cy: 336, r: 1.6, dur: 7.2, del: -1.2 },
    { cx: 210, cy: 382, r: 1.8, dur: 5.9, del: -4.0 },
    { cx: 645, cy: 218, r: 1.6, dur: 6.5, del: -2.7 },
    { cx: 1102, cy: 112, r: 1.8, dur: 5.8, del: -1.5 },
  ];

  const petalsMarkup = petals
    .map(
      (p) => `
    <g transform="translate(${p.x}, ${p.y})">
      <g class="petal" style="animation-duration:${p.dur}s;animation-delay:${p.del}s;">
        <path d="M0,-9 C4,-6 6,0 3,6 C1,8 0,6.5 0,5.5 C0,6.5 -1,8 -3,6 C-6,0 -4,-6 0,-9 Z"
              transform="scale(${p.s}) rotate(${p.rot})"
              fill="${t.petalFill}" opacity="${p.op}"/>
      </g>
    </g>`
    )
    .join("");

  const frostMarkup = frostMotes
    .map(
      (m) => `
    <circle cx="${m.cx}" cy="${m.cy}" r="${m.r}" fill="${t.frostFill}" class="mote"
            style="animation-duration:${m.dur}s;animation-delay:${m.del}s;"/>`
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="450" viewBox="0 0 1200 450" role="img" aria-labelledby="hero-title">
  <title id="hero-title">Alumos · アルモス</title>
  <defs>
    <clipPath id="heroClip-${themeKey}">
      <rect x="1" y="1" width="1198" height="448" rx="18" ry="18"/>
    </clipPath>
    <linearGradient id="leftVeil-${themeKey}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.veilStart}" stop-opacity="${isDark ? "0.84" : "0.82"}"/>
      <stop offset="38%" stop-color="${t.veilMid}" stop-opacity="${isDark ? "0.56" : "0.52"}"/>
      <stop offset="66%" stop-color="${t.veilMid}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${t.veilMid}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="blueWash-${themeKey}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${isDark ? "#4EA6E8" : "#89CFF0"}" stop-opacity="${isDark ? "0.14" : "0.14"}"/>
      <stop offset="55%" stop-color="${isDark ? "#4EA6E8" : "#89CFF0"}" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#F4B8D8" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="bottomVeil-${themeKey}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${t.veilStart}" stop-opacity="0"/>
      <stop offset="76%" stop-color="${t.veilStart}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${t.veilStart}" stop-opacity="${isDark ? "0.38" : "0.22"}"/>
    </linearGradient>
    <linearGradient id="animeTitleGrad-${themeKey}" x1="0%" y1="0%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="${t.titleStops[0]}"/>
      <stop offset="52%" stop-color="${t.titleStops[1]}"/>
      <stop offset="100%" stop-color="${t.titleStops[2]}"/>
    </linearGradient>
    <linearGradient id="accentRule-${themeKey}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accentStart}"/>
      <stop offset="55%" stop-color="${t.accentMid}"/>
      <stop offset="100%" stop-color="${t.accentEnd}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <style>
    .subtitle {
      font: 500 15.5px "Hiragino Maru Gothic ProN", "M PLUS Rounded 1c", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      fill: ${t.subtitle};
      letter-spacing: 1.4px;
    }
    .slash {
      font: 700 14px ui-monospace, SFMono-Regular, Menlo, monospace;
      fill: ${t.slashColor};
    }
    .pill-text {
      font: 600 12px ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, monospace;
      fill: ${t.pillText};
      letter-spacing: 1px;
    }
    .petal {
      animation-name: drift;
      animation-timing-function: linear;
      animation-iteration-count: infinite;
    }
    .mote {
      animation-name: twinkle;
      animation-timing-function: ease-in-out;
      animation-iteration-count: infinite;
    }
    .sparkle {
      animation: pulseStar 3.6s ease-in-out infinite;
    }
    @keyframes drift {
      0%   { transform: translate(0px, 0px) rotate(0deg); opacity: 0; }
      10%  { opacity: 0.82; }
      85%  { opacity: 0.68; }
      100% { transform: translate(-115px, 485px) rotate(145deg); opacity: 0; }
    }
    @keyframes twinkle {
      0%, 100% { opacity: 0.22; }
      50%      { opacity: 0.88; }
    }
    @keyframes pulseStar {
      0%, 100% { opacity: 0.72; }
      50%      { opacity: 1; }
    }
  </style>

  <g clip-path="url(#heroClip-${themeKey})">
    <image href="data:image/jpeg;base64,${base64Jpg}" x="0" y="0" width="1200" height="450" preserveAspectRatio="xMidYMid slice"/>
    <rect x="0" y="0" width="1200" height="450" fill="url(#blueWash-${themeKey})"/>
    <rect x="0" y="0" width="1200" height="450" fill="url(#leftVeil-${themeKey})"/>
    <rect x="0" y="0" width="1200" height="450" fill="url(#bottomVeil-${themeKey})"/>

    <g>${frostMarkup}</g>
    <g>${petalsMarkup}</g>

    <!-- Subtle Anime HUD Corner Brackets -->
    <g stroke="${t.accentStart}" stroke-width="1.4" opacity="0.55" fill="none">
      <path d="M32 54 L32 32 L54 32"/>
      <path d="M32 396 L32 418 L54 418"/>
      <path d="M1146 32 L1168 32 L1168 54"/>
    </g>

    <!-- Bespoke Vector Japanese Anime Title Lockup -->
    <g transform="translate(76, 118)">
      <!-- Floating Katakana Ruby: アルモス -->
      <g transform="translate(14, 0)">
        <path d="${star4Path(5.5)}" transform="translate(-12, 6)" fill="${t.sparklePink}" class="sparkle"/>
        <path d="${titlePaths.ruby.d}" fill="${t.rubyFill}" opacity="0.95"/>
        <path d="${star4Path(4.5)}" transform="translate(${(titlePaths.ruby.w + 13).toFixed(1)}, 6)" fill="${t.sparkleBlue}" class="sparkle"/>
      </g>

      <!-- Main Slanted Anime Wordmark: Alumos (pure vector paths from HiraMaruProN-W4) -->
      <g transform="translate(0, 32) skewX(-7)">
        <!-- Soft Offset Anime Drop Shadow -->
        <path d="${titlePaths.main.d}" transform="translate(4, 5)" fill="${t.titleShadow}"/>
        <!-- Luminous Anime Sticker Halo Stroke -->
        <path d="${titlePaths.main.d}" fill="none" stroke="${t.titleStroke}" stroke-width="${isDark ? "3.2" : "5.2"}" stroke-linejoin="round" stroke-linecap="round"/>
        <!-- Pastel Ice-Blue to Sakura Gradient Fill -->
        <path d="${titlePaths.main.d}" fill="url(#animeTitleGrad-${themeKey})"/>
        <!-- Perched 4-Point Anime Sparkles -->
        <path d="${star4Path(11)}" transform="translate(${(titlePaths.main.w + 14).toFixed(1)}, 10)" fill="${t.sparkleBlue}" class="sparkle"/>
        <path d="${star4Path(6.5)}" transform="translate(${(titlePaths.main.w + 28).toFixed(1)}, 27)" fill="${t.sparklePink}" class="sparkle"/>
      </g>

      <!-- Slanted Anime Accent Underline -->
      <g transform="translate(4, 115) skewX(-18)">
        <rect x="0" y="0" width="268" height="3" rx="1.5" fill="url(#accentRule-${themeKey})"/>
        <rect x="276" y="0" width="14" height="3" rx="1.5" fill="${t.sparklePink}" opacity="0.75"/>
      </g>

      <!-- Clean Non-Chuunibyou Subtitle -->
      <text x="2" y="150" class="subtitle"><tspan class="slash">// </tspan>Developer · Tech &amp; Anime</text>

      <!-- Blog Pill -->
      <g transform="translate(0, 174)">
        <rect x="0" y="0" width="174" height="30" rx="15" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1.2"/>
        <circle cx="18" cy="15" r="3.4" fill="${t.pillDot}"/>
        <text x="31" y="19" class="pill-text">blog.alumos.cn</text>
      </g>
    </g>
  </g>

  <rect x="1" y="1" width="1198" height="448" rx="18" ry="18" fill="none" stroke="${t.border}" stroke-width="1.4"/>
</svg>
`;
}

function renderDividerSvg(themeKey) {
  const t = HERO_THEMES[themeKey];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="26" viewBox="0 0 840 26" role="presentation">
  <defs>
    <linearGradient id="div-${themeKey}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.dividerGrad[0]}" stop-opacity="0"/>
      <stop offset="22%" stop-color="${t.dividerGrad[1]}" stop-opacity="0.58"/>
      <stop offset="50%" stop-color="${t.dividerGrad[2]}" stop-opacity="0.88"/>
      <stop offset="78%" stop-color="${t.dividerGrad[3]}" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="${t.dividerGrad[4]}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <line x1="16" y1="13" x2="390" y2="13" stroke="url(#div-${themeKey})" stroke-width="1.2"/>
  <line x1="450" y1="13" x2="824" y2="13" stroke="url(#div-${themeKey})" stroke-width="1.2"/>
  <circle cx="401" cy="13" r="2" fill="${t.dividerDot}" opacity="0.78"/>
  <circle cx="439" cy="13" r="2" fill="${t.dividerDot}" opacity="0.78"/>
  <g transform="translate(420, 13) scale(1.2)" fill="${t.dividerPetal}" opacity="0.9">
    <path d="M0,-6.2 C2.4,-3.6 2.4,-0.5 0,0.9 C-2.4,-0.5 -2.4,-3.6 0,-6.2 Z" transform="rotate(0)"/>
    <path d="M0,-6.2 C2.4,-3.6 2.4,-0.5 0,0.9 C-2.4,-0.5 -2.4,-3.6 0,-6.2 Z" transform="rotate(72)"/>
    <path d="M0,-6.2 C2.4,-3.6 2.4,-0.5 0,0.9 C-2.4,-0.5 -2.4,-3.6 0,-6.2 Z" transform="rotate(144)"/>
    <path d="M0,-6.2 C2.4,-3.6 2.4,-0.5 0,0.9 C-2.4,-0.5 -2.4,-3.6 0,-6.2 Z" transform="rotate(216)"/>
    <path d="M0,-6.2 C2.4,-3.6 2.4,-0.5 0,0.9 C-2.4,-0.5 -2.4,-3.6 0,-6.2 Z" transform="rotate(288)"/>
    <circle cx="0" cy="0" r="1.2" fill="${t.dividerDot}"/>
  </g>
</svg>
`;
}

function renderPreviewSnakeSvg(themeKey) {
  const isDark = themeKey === "dark";
  const dots = isDark
    ? ["#192233", "#253D5E", "#3A6494", "#6EA8DC", "#F4B8D8"]
    : ["#EEF5FC", "#D2E8FA", "#98C9F2", "#5A9EE0", "#E28CB5"];
  const snake = isDark ? "#89CFF0" : "#4A8FD1";
  const head = isDark ? "#F4B8D8" : "#3478BF";
  const label = isDark ? "#8FA5C2" : "#697D96";

  const cols = 52;
  const rows = 7;
  const size = 12;
  const gap = 3.5;
  const startX = 18;
  const startY = 18;

  const cells = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const h = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1;
      let level = 0;
      if (h > 0.88) level = 4;
      else if (h > 0.72) level = 3;
      else if (h > 0.52) level = 2;
      else if (h > 0.33) level = 1;
      const x = (startX + c * (size + gap)).toFixed(1);
      const y = (startY + r * (size + gap)).toFixed(1);
      cells.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2.8" fill="${dots[level]}"/>`);
    }
  }

  const snakePathY = (startY + 3 * (size + gap)).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="148" viewBox="0 0 840 148" role="img" aria-label="Contribution Snake Preview">
  <style>
    .glider { animation: glide 9s linear infinite; }
    .meta { font: 500 10.5px ui-monospace, SFMono-Regular, Menlo, monospace; fill: ${label}; }
    @keyframes glide {
      0%   { transform: translateX(-80px); }
      100% { transform: translateX(850px); }
    }
  </style>
  <g>${cells.join("")}</g>
  <g class="glider">
    <rect x="0" y="${snakePathY}" width="11" height="11" rx="3" fill="${snake}" opacity="0.32"/>
    <rect x="15" y="${snakePathY}" width="11.5" height="11.5" rx="3" fill="${snake}" opacity="0.52"/>
    <rect x="30" y="${snakePathY}" width="12" height="12" rx="3" fill="${snake}" opacity="0.72"/>
    <rect x="45.5" y="${snakePathY}" width="12.5" height="12.5" rx="3.2" fill="${snake}" opacity="0.9"/>
    <rect x="61" y="${snakePathY}" width="13" height="13" rx="3.8" fill="${head}"/>
  </g>
  <text x="822" y="139" text-anchor="end" class="meta">Preview Mockup · Auto-generated daily by Platane/snk GitHub Action</text>
</svg>
`;
}

function renderConnectBadgeSvg(kind, themeKey) {
  const isDark = themeKey === "dark";
  const isGithub = kind === "github";
  const bg = isDark ? "#151F33" : "#F3F9FF";
  const border = isDark
    ? (isGithub ? "#35537A" : "#5D3E5E")
    : (isGithub ? "#BED9F3" : "#E8C6DA");
  const iconColor = isDark
    ? (isGithub ? "#89CFF0" : "#F4B8D8")
    : (isGithub ? "#3B82C4" : "#C96D98");
  const labelColor = isDark ? "#96AFCB" : "#5E748F";
  const valueColor = isDark ? "#EDF5FD" : "#22344A";
  const sepColor = isDark ? "#2A3A55" : "#D6E5F5";

  const width = isGithub ? 156 : 196;
  const label = isGithub ? "GitHub" : "Blog";
  const value = isGithub ? "@Alumos" : "blog.alumos.cn";
  const labelX = 36;
  const sepX = isGithub ? 86 : 70;
  const valueX = sepX + 10;

  const icon = isGithub
    ? `<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" fill="${iconColor}"/>`
    : `<circle cx="8" cy="8" r="6.6" fill="none" stroke="${iconColor}" stroke-width="1.4"/><ellipse cx="8" cy="8" rx="3.1" ry="6.6" fill="none" stroke="${iconColor}" stroke-width="1.25"/><line x1="1.6" y1="8" x2="14.4" y2="8" stroke="${iconColor}" stroke-width="1.25"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="32" viewBox="0 0 ${width} 32" role="img" aria-label="${label} ${value}">
  <style>
    .lbl { font: 600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", sans-serif; fill: ${labelColor}; }
    .val { font: 600 11.8px ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, monospace; fill: ${valueColor}; }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="30.5" rx="15.25" fill="${bg}" stroke="${border}" stroke-width="1.15"/>
  <g transform="translate(13, 8)">${icon}</g>
  <text x="${labelX}" y="20" class="lbl">${label}</text>
  <line x1="${sepX}" y1="9" x2="${sepX}" y2="23" stroke="${sepColor}" stroke-width="1"/>
  <text x="${valueX}" y="20" class="val">${value}</text>
</svg>
`;
}

async function main() {
  const [darkJpg, lightJpg, titlePathsRaw] = await Promise.all([
    fs.readFile(path.join(ASSETS, "banner-dark.jpg")),
    fs.readFile(path.join(ASSETS, "banner-light.jpg")),
    fs.readFile(path.join(SCRIPTS, "title-paths.json"), "utf8"),
  ]);
  const titlePaths = JSON.parse(titlePathsRaw);

  await Promise.all([
    fs.writeFile(path.join(ASSETS, "hero-dark.svg"), renderHeroSvg("dark", darkJpg.toString("base64"), titlePaths)),
    fs.writeFile(path.join(ASSETS, "hero-light.svg"), renderHeroSvg("light", lightJpg.toString("base64"), titlePaths)),
    fs.writeFile(path.join(ASSETS, "divider-dark.svg"), renderDividerSvg("dark")),
    fs.writeFile(path.join(ASSETS, "divider-light.svg"), renderDividerSvg("light")),
    fs.writeFile(path.join(ASSETS, "badge-github-dark.svg"), renderConnectBadgeSvg("github", "dark")),
    fs.writeFile(path.join(ASSETS, "badge-github-light.svg"), renderConnectBadgeSvg("github", "light")),
    fs.writeFile(path.join(ASSETS, "badge-blog-dark.svg"), renderConnectBadgeSvg("blog", "dark")),
    fs.writeFile(path.join(ASSETS, "badge-blog-light.svg"), renderConnectBadgeSvg("blog", "light")),
    fs.writeFile(path.join(PREVIEW, "snake-preview-dark.svg"), renderPreviewSnakeSvg("dark")),
    fs.writeFile(path.join(PREVIEW, "snake-preview-light.svg"), renderPreviewSnakeSvg("light")),
  ]);

  console.log("Built Ice-Blue × Soft Sakura anime vector hero SVGs, connect badges, dividers, and snake previews.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
