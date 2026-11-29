/* Собирает карточку статистики: GitHub + состояние сайта.
   Запускается по расписанию из GitHub Actions, результат живёт в ветке stats. */
import { readFile, writeFile, mkdir } from "node:fs/promises";

const USER = "ynubo";
const SITE = "https://ynubo.github.io/";
const HISTORY = "data/uptime.json";
const MAX_CHECKS = 60;
const token = process.env.GITHUB_TOKEN || "";

const PALETTES = {
  dark: { bg: "#0a0a0b", fg: "#f4f1ea", muted: "#8e8b93", dim: "#6b6870", accent: "#ff5a1f", line: ".12", dot: ".055" },
  light: { bg: "#f3eee4", fg: "#15130f", muted: "#6c665c", dim: "#989082", accent: "#e14b10", line: ".14", dot: ".07" },
};

const GEO = {
  wide: { w: 1200, h: 240, x0: 508, step: 10, bar: 7.2, bh: 20, by: 166 },
  narrow: { w: 400, h: 280, x0: 24, step: 5.9, bar: 4.2, bh: 16, by: 238 },
};

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "ynubo-profile-stats",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`github ${res.status} ${path}`);
  return res.json();
}

async function loadHistory() {
  try {
    const data = JSON.parse(await readFile(HISTORY, "utf8"));
    return Array.isArray(data.checks) ? data.checks.slice(-MAX_CHECKS) : [];
  } catch {
    return [];
  }
}

async function probe() {
  const started = Date.now();
  try {
    const res = await fetch(SITE, {
      redirect: "follow",
      headers: { "user-agent": "ynubo-profile-stats" },
    });
    return { ok: res.status === 200, ms: Date.now() - started };
  } catch {
    return { ok: false, ms: Date.now() - started };
  }
}

function bars(checks, colors, g) {
  const offset = MAX_CHECKS - checks.length;
  const parts = [];
  for (let i = 0; i < MAX_CHECKS; i++) {
    const x = (g.x0 + i * g.step).toFixed(1);
    const check = checks[i - offset];
    if (!check) {
      parts.push(`<rect x="${x}" y="${g.by + g.bh - 1}" width="${g.bar}" height="1" fill="${colors.dim}" fill-opacity=".45"/>`);
      continue;
    }
    const color = check.ok ? colors.fg : colors.accent;
    parts.push(`<rect x="${x}" y="${g.by}" width="${g.bar}" height="${g.bh}" fill="${color}" fill-opacity="${check.ok ? ".45" : "1"}"/>`);
  }
  return parts.join("");
}

function defs(colors) {
  return `<defs>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="1" fill="${colors.fg}" fill-opacity="${colors.dot}"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="${colors.bg}"/>
  <rect width="100%" height="100%" fill="url(#dots)"/>`;
}

const mono = (size, fill, extra = "") =>
  `font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="${size}" fill="${fill}"${extra}`;

function wide(colors, d, g) {
  const { hh, mm, uptime, online } = d;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.w} ${g.h}" width="${g.w}" height="${g.h}" role="img" aria-label="статистика ynubo">
  <title>статистика ynubo</title>
  ${defs(colors)}

  <text x="48" y="46" ${mono(11, colors.muted, ' letter-spacing="3"')}>GITHUB</text>
  <text x="1152" y="46" ${mono(11, colors.dim, ' text-anchor="end"')}>@${USER}</text>
  <path d="M48 62h1104" stroke="${colors.fg}" stroke-opacity="${colors.line}"/>

  <g font-family="Arial,Helvetica,sans-serif" font-size="52" font-weight="700" fill="${colors.fg}">
    <text x="48" y="130">${d.repos}</text>
    <text x="190" y="130">${d.stars}</text>
    <text x="330" y="130">${d.since}</text>
  </g>
  <g ${mono(11, colors.muted)}>
    <text x="48" y="158">репозитории</text>
    <text x="190" y="158">звёзды</text>
    <text x="330" y="158">на гитхабе с</text>
  </g>

  <path d="M468 80v96" stroke="${colors.fg}" stroke-opacity="${colors.line}"/>

  <text x="508" y="46" ${mono(11, colors.muted, ' letter-spacing="3"')}>СЕЙЧАС</text>
  <text x="508" y="118" ${mono(26, colors.fg)}>${hh}:${mm} МСК</text>
  <text x="660" y="116" ${mono(12, colors.muted)}>${online ? "сайт онлайн" : "сайт молчит"}</text>
  <text x="508" y="148" ${mono(13, colors.muted)}>аптайм ${uptime}% · отклик ${d.ms} мс</text>
  ${bars(d.checks, colors, g)}
</svg>
`;
}

function narrow(colors, d, g) {
  const { hh, mm, uptime, online } = d;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.w} ${g.h}" width="${g.w}" height="${g.h}" role="img" aria-label="статистика ynubo">
  <title>статистика ynubo</title>
  ${defs(colors)}

  <text x="24" y="36" ${mono(9, colors.muted, ' letter-spacing="2.5"')}>GITHUB</text>
  <text x="376" y="36" ${mono(9, colors.dim, ' text-anchor="end"')}>@${USER}</text>
  <path d="M24 50h352" stroke="${colors.fg}" stroke-opacity="${colors.line}"/>

  <g font-family="Arial,Helvetica,sans-serif" font-size="34" font-weight="700" fill="${colors.fg}">
    <text x="24" y="96">${d.repos}</text>
    <text x="148" y="96">${d.stars}</text>
    <text x="272" y="96">${d.since}</text>
  </g>
  <g ${mono(9, colors.muted)}>
    <text x="24" y="114">репозитории</text>
    <text x="148" y="114">звёзды</text>
    <text x="272" y="114">на гитхабе с</text>
  </g>

  <path d="M24 134h352" stroke="${colors.fg}" stroke-opacity="${colors.line}"/>

  <text x="24" y="158" ${mono(9, colors.muted, ' letter-spacing="2.5"')}>СЕЙЧАС</text>
  <text x="24" y="196" ${mono(24, colors.fg)}>${hh}:${mm} МСК</text>
  <text x="376" y="192" ${mono(10, colors.muted, ' text-anchor="end"')}>${online ? "сайт онлайн" : "сайт молчит"}</text>
  <text x="24" y="220" ${mono(11, colors.muted)}>аптайм ${uptime}% · отклик ${d.ms} мс</text>
  ${bars(d.checks, colors, g)}
</svg>
`;
}

const [user, repos, check, history] = await Promise.all([
  gh(`/users/${USER}`).catch(() => null),
  gh(`/users/${USER}/repos?per_page=100&type=owner`).catch(() => []),
  probe(),
  loadHistory(),
]);

const msk = new Date(Date.now() + 3 * 3600 * 1000);
const checks = [...history, { t: new Date().toISOString(), ok: check.ok, ms: check.ms }].slice(-MAX_CHECKS);
const data = {
  repos: user?.public_repos ?? "—",
  stars: Array.isArray(repos) ? repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0) : "—",
  since: user?.created_at ? new Date(user.created_at).getUTCFullYear() : "—",
  ms: check.ms,
  checks,
  hh: String(msk.getUTCHours()).padStart(2, "0"),
  mm: String(msk.getUTCMinutes()).padStart(2, "0"),
  uptime: checks.length ? Math.round((checks.filter((c) => c.ok).length / checks.length) * 100) : 0,
  online: checks.at(-1)?.ok ?? false,
};

await mkdir("assets", { recursive: true });
await mkdir("data", { recursive: true });
await writeFile(HISTORY, JSON.stringify({ checks }, null, 0) + "\n");

for (const [name, colors] of Object.entries(PALETTES)) {
  const suffix = name === "dark" ? "" : "-light";
  await writeFile(`assets/stats${suffix}.svg`, wide(colors, data, GEO.wide));
  await writeFile(`assets/stats-mobile${suffix}.svg`, narrow(colors, data, GEO.narrow));
}

console.log(`repos=${data.repos} stars=${data.stars} since=${data.since} ok=${check.ok} ms=${check.ms} checks=${checks.length}`);
