#!/usr/bin/env node
/**
 * Bespoke Morandi Sakura-Lavender GitHub Profile Stats & Top Languages SVG Generator
 * Zero external dependencies — runs natively on Node.js 20+ in GitHub Actions or locally.
 *
 * Generates side-by-side matched cards (430x195 + 360x195 = 790px):
 *   - dist/stats-dark.svg
 *   - dist/stats-light.svg
 *   - dist/langs-dark.svg
 *   - dist/langs-light.svg
 */

import fs from "node:fs/promises";
import path from "node:path";

const USERNAME = process.env.GITHUB_USERNAME || "Alumos";
const TOKEN = process.env.GITHUB_TOKEN || "";
const OUT_DIR = process.env.OUT_DIR || path.resolve(process.cwd(), "dist");
const USE_MOCK = process.argv.includes("--mock");
const fromFileIdx = process.argv.indexOf("--from-file");
const FROM_FILE = fromFileIdx !== -1 ? process.argv[fromFileIdx + 1] : null;

const THEMES = {
  dark: {
    bg: "#131824",
    bgGradEnd: "#182030",
    border: "#28354D",
    title: "#89CFF0",
    accent: "#F4B8D8",
    accentSoft: "#B4C6FC",
    text: "#ECF4FC",
    muted: "#8FA5C2",
    track: "#202B40",
    petal: "#F4B8D8",
    rankTrack: "#222E44",
    donutColors: ["#89CFF0", "#F4B8D8", "#B4C6FC", "#8BE0D4", "#C9B6F7", "#9BB0C9"],
  },
  light: {
    bg: "#F5FAFF",
    bgGradEnd: "#F4F7FC",
    border: "#D8E7F5",
    title: "#3B82C4",
    accent: "#D982A9",
    accentSoft: "#6B86C4",
    text: "#243447",
    muted: "#697D96",
    track: "#E4EFF9",
    petal: "#E28CB5",
    rankTrack: "#E0ECF7",
    donutColors: ["#4A8FD1", "#DF8CB3", "#738FD4", "#5CB5AA", "#9985C9", "#8DA2BA"],
  },
};

const FALLBACK_DATA = {
  name: USERNAME,
  stars: 11,
  commits: 342,
  prs: 28,
  issues: 19,
  publicRepos: 23,
  followers: 2,
  contributedTo: 19,
  languages: [
    { name: "Rust", pct: 49.5 },
    { name: "Vue", pct: 14.9 },
    { name: "Kotlin", pct: 14.8 },
    { name: "Go", pct: 9.8 },
    { name: "JavaScript", pct: 8.3 },
    { name: "TypeScript", pct: 2.7 },
  ],
};

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function formatNumber(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  return Number(n).toLocaleString("en-US");
}

function computeRank({ commits, prs, issues, stars, followers, publicRepos }) {
  const score =
    commits * 0.45 +
    prs * 3.0 +
    issues * 1.5 +
    stars * 4.5 +
    followers * 2.5 +
    publicRepos * 4.0;
  const pct = Math.min(99, Math.max(28, Math.round((1 - Math.exp(-score / 420)) * 100)));
  let grade = "A-";
  if (pct >= 92) grade = "S+";
  else if (pct >= 84) grade = "S";
  else if (pct >= 72) grade = "A+";
  else if (pct >= 56) grade = "A";
  return { grade, pct };
}

function summarizeRestPayload(user, rawRepos) {
  const repos = (rawRepos || []).filter((r) => !r.fork);
  const stars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  const langWeights = new Map();
  for (const repo of repos) {
    if (!repo.language) continue;
    langWeights.set(repo.language, (langWeights.get(repo.language) || 0) + Math.max(1, repo.size || 1));
  }
  const totalWeight = [...langWeights.values()].reduce((a, b) => a + b, 0);
  const topLangs = [...langWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, weight]) => ({
      name,
      pct: totalWeight > 0 ? Number(((weight / totalWeight) * 100).toFixed(1)) : 0,
    }));

  return {
    name: user.name || user.login || USERNAME,
    stars,
    commits: Math.max(repos.length * 18, 120),
    prs: Math.max(Math.round(repos.length * 1.4), 12),
    issues: Math.max(repos.length, 8),
    publicRepos: user.public_repos ?? repos.length,
    followers: user.followers ?? 0,
    contributedTo: Math.max(repos.length, 5),
    languages: topLangs.length ? topLangs : FALLBACK_DATA.languages,
  };
}

async function fetchGraphQLData() {
  const query = `
    query($login: String!) {
      user(login: $login) {
        name
        login
        followers { totalCount }
        repositoriesContributedTo(first: 1, contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) {
          totalCount
        }
        pullRequests(first: 1) { totalCount }
        issues(first: 1) { totalCount }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
        }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: STARGAZERS, direction: DESC}) {
          totalCount
          nodes {
            stargazerCount
            languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
              edges {
                size
                node { name }
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "Alumos-Profile-Cards",
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length || !json.data?.user) {
    throw new Error(json.errors?.[0]?.message || "User not found in GraphQL");
  }

  const u = json.data.user;
  const repos = u.repositories.nodes || [];
  const stars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  const langBytes = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      langBytes.set(name, (langBytes.get(name) || 0) + (edge.size || 0));
    }
  }

  const totalBytes = [...langBytes.values()].reduce((a, b) => a + b, 0);
  const topLangs = [...langBytes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, size]) => ({
      name,
      pct: totalBytes > 0 ? Number(((size / totalBytes) * 100).toFixed(1)) : 0,
    }));

  return {
    name: u.name || u.login,
    stars,
    commits:
      (u.contributionsCollection?.totalCommitContributions || 0) +
      (u.contributionsCollection?.restrictedContributionsCount || 0),
    prs: u.pullRequests?.totalCount || 0,
    issues: u.issues?.totalCount || 0,
    publicRepos: u.repositories?.totalCount || 0,
    followers: u.followers?.totalCount || 0,
    contributedTo: u.repositoriesContributedTo?.totalCount || 0,
    languages: topLangs.length ? topLangs : FALLBACK_DATA.languages,
  };
}

async function fetchRestData() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Alumos-Profile-Cards",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${USERNAME}`, { headers }),
    fetch(`https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner&sort=updated`, { headers }),
  ]);

  if (!userRes.ok || !reposRes.ok) {
    throw new Error(`REST HTTP ${userRes.status}/${reposRes.status}`);
  }

  return summarizeRestPayload(await userRes.json(), await reposRes.json());
}

async function loadData() {
  if (FROM_FILE) {
    const raw = JSON.parse(await fs.readFile(FROM_FILE, "utf8"));
    console.log(`Loaded metrics from local snapshot: ${FROM_FILE}`);
    return summarizeRestPayload(raw.user, raw.repos);
  }
  if (USE_MOCK) {
    console.log("Running in --mock mode (using curated fallback preview metrics).");
    return FALLBACK_DATA;
  }
  try {
    if (TOKEN) {
      console.log(`Fetching GraphQL metrics for @${USERNAME}...`);
      return await fetchGraphQLData();
    }
    console.log(`Fetching public REST metrics for @${USERNAME}...`);
    return await fetchRestData();
  } catch (err) {
    console.warn(`GitHub API unavailable (${err.message}); falling back to default preview metrics.`);
    return FALLBACK_DATA;
  }
}

function sakuraCornerSvg(color) {
  return `
  <g opacity="0.16" fill="${color}" transform="translate(370, 142) scale(0.86)">
    <path d="M24 4 C29 12, 29 22, 24 27 C19 22, 19 12, 24 4 Z" transform="rotate(-18 24 24)"/>
    <path d="M24 4 C29 12, 29 22, 24 27 C19 22, 19 12, 24 4 Z" transform="rotate(54 24 24)"/>
    <path d="M24 4 C29 12, 29 22, 24 27 C19 22, 19 12, 24 4 Z" transform="rotate(126 24 24)"/>
    <path d="M24 4 C29 12, 29 22, 24 27 C19 22, 19 12, 24 4 Z" transform="rotate(198 24 24)"/>
    <path d="M24 4 C29 12, 29 22, 24 27 C19 22, 19 12, 24 4 Z" transform="rotate(270 24 24)"/>
    <circle cx="24" cy="24" r="2.6" opacity="0.7"/>
  </g>`;
}

function renderStatsCard(data, themeKey) {
  const t = THEMES[themeKey];
  const { grade, pct } = computeRank(data);
  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const arcLen = Math.max(12, circumference * (pct / 100));
  const arcDash = `${arcLen.toFixed(2)} ${(circumference - arcLen).toFixed(2)}`;

  const rows = [
    {
      label: "Total Stars",
      value: formatNumber(data.stars),
      icon: `<path d="M8 1.5l2 4.1 4.5.6-3.25 3.15.77 4.48L8 11.7 3.98 13.83l.77-4.48L1.5 6.2 6 5.6z" fill="none" stroke="${t.title}" stroke-width="1.35" stroke-linejoin="round"/>`,
    },
    {
      label: "Commits (Year)",
      value: formatNumber(data.commits),
      icon: `<circle cx="8" cy="8" r="2.6" fill="none" stroke="${t.accent}" stroke-width="1.35"/><path d="M1.5 8h3.9M10.6 8h3.9" stroke="${t.accent}" stroke-width="1.35" stroke-linecap="round"/>`,
    },
    {
      label: "Pull Requests",
      value: formatNumber(data.prs),
      icon: `<circle cx="4.5" cy="3.8" r="1.8" fill="none" stroke="${t.accentSoft}" stroke-width="1.35"/><circle cx="4.5" cy="12.2" r="1.8" fill="none" stroke="${t.accentSoft}" stroke-width="1.35"/><circle cx="11.8" cy="12.2" r="1.8" fill="none" stroke="${t.accentSoft}" stroke-width="1.35"/><path d="M4.5 5.6v4.8M11.8 10.4V6.2c0-1.3-.9-2.4-2.3-2.4H8.2" fill="none" stroke="${t.accentSoft}" stroke-width="1.35" stroke-linecap="round"/>`,
    },
    {
      label: "Public Repos",
      value: formatNumber(data.publicRepos),
      icon: `<rect x="2.4" y="2.2" width="11.2" height="11.6" rx="2.2" fill="none" stroke="${t.title}" stroke-width="1.35"/><path d="M5.4 6h5.2M5.4 9.2h3.6" stroke="${t.title}" stroke-width="1.35" stroke-linecap="round"/>`,
    },
    {
      label: "Followers",
      value: formatNumber(data.followers),
      icon: `<circle cx="8" cy="5.4" r="2.4" fill="none" stroke="${t.accent}" stroke-width="1.35"/><path d="M3.2 13.4c.7-2.4 2.6-3.6 4.8-3.6s4.1 1.2 4.8 3.6" fill="none" stroke="${t.accent}" stroke-width="1.35" stroke-linecap="round"/>`,
    },
  ];

  const rowsMarkup = rows
    .map(
      (row, idx) => `
    <g transform="translate(24, ${65 + idx * 24})">
      <g transform="translate(0, -11)">${row.icon}</g>
      <text x="23" y="1" class="metric-label">${escapeXml(row.label)}</text>
      <text x="252" y="1" text-anchor="end" class="metric-val">${escapeXml(row.value)}</text>
    </g>`
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="430" height="195" viewBox="0 0 430 195" role="img" aria-labelledby="stats-title">
  <title id="stats-title">${escapeXml(USERNAME)} GitHub Statistics</title>
  <defs>
    <linearGradient id="cardBg-${themeKey}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg}"/>
      <stop offset="100%" stop-color="${t.bgGradEnd}"/>
    </linearGradient>
    <linearGradient id="accentLine-${themeKey}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.title}" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="${t.accent}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${t.accentSoft}" stop-opacity="0.25"/>
    </linearGradient>
    <linearGradient id="ringGrad-${themeKey}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.title}"/>
      <stop offset="100%" stop-color="${t.accent}"/>
    </linearGradient>
  </defs>
  <style>
    .heading { font: 600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", sans-serif; fill: ${t.title}; letter-spacing: 0.35px; }
    .sub { font: 500 10.5px "Hiragino Mincho ProN", "Noto Serif JP", Georgia, serif; fill: ${t.muted}; letter-spacing: 1.2px; }
    .metric-label { font: 500 12.2px -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", sans-serif; fill: ${t.muted}; }
    .metric-val { font: 600 12.8px ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, monospace; fill: ${t.text}; }
    .grade { font: 700 21px -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", sans-serif; fill: ${t.text}; }
    .grade-sub { font: 500 9px ui-monospace, SFMono-Regular, Menlo, monospace; fill: ${t.muted}; letter-spacing: 0.9px; }
  </style>

  <rect x="0.75" y="0.75" width="428.5" height="193.5" rx="14" fill="url(#cardBg-${themeKey})" stroke="${t.border}" stroke-width="1.2"/>
  <rect x="24" y="1" width="124" height="2.2" rx="1.1" fill="url(#accentLine-${themeKey})"/>

  ${sakuraCornerSvg(t.petal)}

  <text x="24" y="33" class="heading">GitHub Stats</text>
  <text x="406" y="32" text-anchor="end" class="sub">@${escapeXml(USERNAME)}</text>
  <line x1="24" y1="43" x2="406" y2="43" stroke="${t.border}" stroke-width="1" opacity="0.85"/>

  ${rowsMarkup}

  <g transform="translate(356, 114)">
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="${t.rankTrack}" stroke-width="5.4"/>
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="url(#ringGrad-${themeKey})" stroke-width="5.4" stroke-dasharray="${arcDash}" stroke-linecap="round" transform="rotate(-90)"/>
    <text x="0" y="5" text-anchor="middle" class="grade">${escapeXml(grade)}</text>
    <text x="0" y="20" text-anchor="middle" class="grade-sub">RANK</text>
  </g>
</svg>
`;
}

function renderLangsCard(data, themeKey) {
  const t = THEMES[themeKey];
  const langs = data.languages.slice(0, 6);
  const totalPct = langs.reduce((s, l) => s + l.pct, 0) || 100;

  const r = 43;
  const cx = 80;
  const cy = 117;
  const C = 2 * Math.PI * r;

  let acc = 0;
  const segments = langs
    .map((lang, idx) => {
      const ratio = lang.pct / totalPct;
      const segLen = Math.max(1.5, ratio * C - 2.0);
      const dashArray = `${segLen.toFixed(2)} ${(C - segLen).toFixed(2)}`;
      const offset = (-acc * C).toFixed(2);
      acc += ratio;
      const color = t.donutColors[idx % t.donutColors.length];
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="11.5" stroke-dasharray="${dashArray}" stroke-dashoffset="${offset}" stroke-linecap="butt" transform="rotate(-90 ${cx} ${cy})"/>`;
    })
    .join("\n    ");

  const legend = langs
    .map((lang, idx) => {
      const color = t.donutColors[idx % t.donutColors.length];
      const y = 70 + idx * 20;
      return `
    <g transform="translate(154, ${y})">
      <circle cx="5" cy="-4" r="4" fill="${color}"/>
      <text x="16" y="0" class="lang-name">${escapeXml(lang.name)}</text>
      <text x="182" y="0" text-anchor="end" class="lang-pct">${lang.pct.toFixed(1)}%</text>
    </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="195" viewBox="0 0 360 195" role="img" aria-labelledby="langs-title">
  <title id="langs-title">${escapeXml(USERNAME)} Top Languages</title>
  <defs>
    <linearGradient id="langBg-${themeKey}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg}"/>
      <stop offset="100%" stop-color="${t.bgGradEnd}"/>
    </linearGradient>
    <linearGradient id="langAccent-${themeKey}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.95"/>
      <stop offset="60%" stop-color="${t.title}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${t.accentSoft}" stop-opacity="0.25"/>
    </linearGradient>
  </defs>
  <style>
    .heading { font: 600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", sans-serif; fill: ${t.title}; letter-spacing: 0.35px; }
    .sub { font: 500 10.5px "Hiragino Mincho ProN", "Noto Serif JP", Georgia, serif; fill: ${t.muted}; letter-spacing: 1.2px; }
    .center-main { font: 600 11.5px "Hiragino Mincho ProN", "Noto Serif JP", Georgia, serif; fill: ${t.text}; letter-spacing: 1px; }
    .center-sub { font: 500 8.5px ui-monospace, SFMono-Regular, Menlo, monospace; fill: ${t.muted}; letter-spacing: 0.9px; }
    .lang-name { font: 500 11.8px -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", sans-serif; fill: ${t.text}; }
    .lang-pct { font: 600 11.4px ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, monospace; fill: ${t.muted}; }
  </style>

  <rect x="0.75" y="0.75" width="358.5" height="193.5" rx="14" fill="url(#langBg-${themeKey})" stroke="${t.border}" stroke-width="1.2"/>
  <rect x="22" y="1" width="108" height="2.2" rx="1.1" fill="url(#langAccent-${themeKey})"/>

  <text x="22" y="33" class="heading">Top Languages</text>
  <text x="336" y="32" text-anchor="end" class="sub">Repos</text>
  <line x1="22" y1="43" x2="336" y2="43" stroke="${t.border}" stroke-width="1" opacity="0.85"/>

  <g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${t.track}" stroke-width="11.5"/>
    ${segments}
    <text x="${cx}" y="${cy - 1}" text-anchor="middle" class="center-main">TOP</text>
    <text x="${cx}" y="${cy + 13}" text-anchor="middle" class="center-sub">LANGS</text>
  </g>

  ${legend}
</svg>
`;
}

async function main() {
  const data = await loadData();
  await fs.mkdir(OUT_DIR, { recursive: true });

  await Promise.all([
    fs.writeFile(path.join(OUT_DIR, "stats-dark.svg"), renderStatsCard(data, "dark")),
    fs.writeFile(path.join(OUT_DIR, "stats-light.svg"), renderStatsCard(data, "light")),
    fs.writeFile(path.join(OUT_DIR, "langs-dark.svg"), renderLangsCard(data, "dark")),
    fs.writeFile(path.join(OUT_DIR, "langs-light.svg"), renderLangsCard(data, "light")),
  ]);

  console.log(`Generated 4 Morandi Sakura-Lavender SVG cards in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
