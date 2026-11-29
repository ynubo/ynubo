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

function bars(checks, colors) {
  const offset = MAX_CHECKS - checks.length;
  const parts = [];
  for (let i = 0; i < MAX_CHECKS; i++) {
    const x = (508 + i * 10).toFixed(1);
    const check = checks[i - offset];
    if (!check) {
      parts.push(`<rect x="${x}" y="185" width="7.2" height="1" fill="${colors.dim}" fill-opacity=".45"/>`);
      continue;
    }
    const color = check.ok ? colors.fg : colors.accent;
    const opacity = check.ok ? ".45" : "1";
    parts.push(`<rect x="${x}" y="166" width="7.2" height="20" fill="${color}" fill-opacity="${opacity}"/>`);
  }
  return parts.join("");
}

function card(colors, d) {
  const msk = new Date(Date.now() + 3 * 3600 * 1000);
  const hh = String(msk.getUTCHours()).padStart(2, "0");
  const mm = String(msk.getUTCMinutes()).padStart(2, "0");
  const uptime = d.checks.length
    ? Math.round((d.checks.filter((c) => c.ok).length / d.checks.length) * 100)
    : 0;
  const online = d.checks.at(-1)?.ok;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 240" width="1200" height="240" role="img" aria-label="статистика ynubo">
  <title>статистика ynubo</title>
  <defs>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="1" fill="${colors.fg}" fill-opacity="${colors.dot}"/>
    </pattern>
  </defs>
  <rect width="1200" height="240" fill="${colors.bg}"/>
  <rect width="1200" height="240" fill="url(#dots)"/>

  <text x="48" y="46" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" letter-spacing="3" fill="${colors.muted}">GITHUB</text>
  <text x="1152" y="46" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" fill="${colors.dim}" text-anchor="end">@${USER}</text>
  <path d="M48 62h1104" stroke="${colors.fg}" stroke-opacity="${colors.line}"/>

  <g font-family="Arial,Helvetica,sans-serif" font-size="52" font-weight="700" fill="${colors.fg}">
    <text x="48" y="130">${d.repos}</text>
    <text x="190" y="130">${d.stars}</text>
    <text x="330" y="130">${d.since}</text>
  </g>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" fill="${colors.muted}">
    <text x="48" y="158">репозитории</text>
    <text x="190" y="158">звёзды</text>
    <text x="330" y="158">на гитхабе с</text>
  </g>

  <path d="M468 80v96" stroke="${colors.fg}" stroke-opacity="${colors.line}"/>

  <text x="508" y="46" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" letter-spacing="3" fill="${colors.muted}">СЕЙЧАС</text>
  <text x="508" y="118" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="26" fill="${colors.fg}">${hh}:${mm} МСК</text>
  <text x="660" y="116" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="12" fill="${colors.muted}">${online ? "сайт онлайн" : "сайт молчит"}</text>
  <text x="508" y="148" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" fill="${colors.muted}">аптайм ${uptime}% · отклик ${d.ms} мс</text>
  ${bars(d.checks, colors)}
</svg>
`;
}

const [user, repos, check, history] = await Promise.all([
  gh(`/users/${USER}`).catch(() => null),
  gh(`/users/${USER}/repos?per_page=100&type=owner`).catch(() => []),
  probe(),
  loadHistory(),
]);

const checks = [...history, { t: new Date().toISOString(), ok: check.ok, ms: check.ms }].slice(-MAX_CHECKS);
const data = {
  repos: user?.public_repos ?? "—",
  stars: Array.isArray(repos) ? repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0) : "—",
  since: user?.created_at ? new Date(user.created_at).getUTCFullYear() : "—",
  ms: check.ms,
  checks,
};

await mkdir("assets", { recursive: true });
await mkdir("data", { recursive: true });
await writeFile(HISTORY, JSON.stringify({ checks }, null, 0) + "\n");
for (const [name, colors] of Object.entries(PALETTES)) {
  await writeFile(`assets/stats${name === "dark" ? "" : "-light"}.svg`, card(colors, data));
}

console.log(`repos=${data.repos} stars=${data.stars} since=${data.since} ok=${check.ok} ms=${check.ms} checks=${checks.length}`);
