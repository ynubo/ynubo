/* Считает строки кода по всем репозиториям владельца.
   Запускается из GitHub Actions, результат живёт в ветке code:
   { repos, lines, items, hidden, partial }. */
import { readdir, readFile, writeFile, mkdir, stat, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";

const USER = "ynubo";
const TOKEN = process.env.CODE_TOKEN || "";
const OUT = "data/code.json";
const MAX_FILE = 2 * 1024 * 1024;
const MAX_TARBALL = 80 * 1024 * 1024;

const EXT = new Set([
  ".rs", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".html", ".htm",
  ".css", ".scss", ".sass", ".less", ".py", ".sh", ".bash", ".zsh", ".fish",
  ".toml", ".yml", ".yaml", ".qml", ".c", ".h", ".cc", ".cpp", ".hpp",
  ".go", ".java", ".kt", ".kts", ".swift", ".lua", ".php", ".rb", ".sql",
  ".vue", ".svelte", ".astro", ".nix", ".zig", ".hs", ".ex", ".exs",
  ".dart", ".r", ".pl", ".vim",
]);
const SKIP = new Set([
  "node_modules", "vendor", "dist", "build", "target", ".git", "third_party",
  "deps", ".venv", "venv", "site-packages", "Pods", ".next", "out", "bin",
  "obj", "coverage", "__pycache__", ".cargo", "release", "debug",
]);

const api = (p) =>
  fetch(`https://api.github.com${p}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "ynubo-code",
      ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}),
    },
  });

async function listRepos() {
  if (TOKEN) {
    const res = await api("/user/repos?affiliation=owner&per_page=100&visibility=all&sort=pushed");
    if (!res.ok) throw new Error(`github ${res.status} при списке репозиториев`);
    return (await res.json()).map((r) => ({ full: r.full_name, name: r.name, private: r.private }));
  }
  const res = await api(`/users/${USER}/repos?per_page=100&type=owner`);
  if (!res.ok) throw new Error(`github ${res.status} при списке репозиториев`);
  return (await res.json()).map((r) => ({ full: r.full_name, name: r.name, private: false }));
}

async function countDir(dir) {
  let lines = 0, files = 0;
  async function walk(d, rel) {
    const entries = await readdir(d, { withFileTypes: true });
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      const p = path.join(d, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (SKIP.has(e.name) || e.name.startsWith(".")) continue;
        await walk(p, r);
        continue;
      }
      if (!e.isFile()) continue;
      if (!EXT.has(path.extname(e.name).toLowerCase())) continue;
      if (e.name.includes(".min.")) continue;
      const st = await stat(p);
      if (st.size > MAX_FILE || st.size === 0) continue;
      const buf = await readFile(p);
      if (buf.includes(0)) continue;
      const text = buf.toString("utf8");
      const rows = text.split("\n");
      if (rows.some((l) => l.length > 5000)) continue;
      const n = rows.reduce((s, l) => s + (l.trim() ? 1 : 0), 0);
      lines += n;
      files += 1;
    }
  }
  await walk(dir, "");
  return { lines, files };
}

async function countRepo(repo, dir) {
  const res = await api(`/repos/${repo.full}/tarball`);
  if (!res.ok) throw new Error(`${repo.full}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_TARBALL) throw new Error(`${repo.full}: слишком большой архив`);
  const tar = path.join(dir, "src.tar.gz");
  await writeFile(tar, buf);
  const src = path.join(dir, "src");
  await mkdir(src);
  execFileSync("tar", ["-xzf", tar, "-C", src, "--strip-components=1"]);
  return countDir(src);
}

const tmp = await mkdtemp(path.join(os.tmpdir(), "ynubo-code-"));
const now = new Date().toISOString();
const data = {
  checked: now,
  partial: !TOKEN,
  repos: { total: 0, public: 0, private: null },
  lines: { total: 0, public: 0, private: TOKEN ? 0 : null },
  items: [],
  hidden: TOKEN ? { repos: 0, lines: 0, files: 0 } : null,
};

try {
  const repos = await listRepos();
  data.repos.total = repos.length;
  data.repos.public = repos.filter((r) => !r.private).length;
  if (TOKEN) data.repos.private = repos.filter((r) => r.private).length;

  for (const repo of repos) {
    const dir = path.join(tmp, repo.name.replace(/[^\w.-]/g, "_"));
    try {
      await mkdir(dir);
      const { lines, files } = await countRepo(repo, dir);
      data.lines.total += lines;
      if (repo.private) {
        if (TOKEN && data.hidden) {
          data.hidden.repos += 1;
          data.hidden.lines += lines;
          data.hidden.files += files;
          data.lines.private += lines;
        }
      } else {
        data.lines.public += lines;
        data.items.push({ name: repo.name, lines, files });
      }
    } catch (e) {
      console.error("skip:", e.message);
    }
  }

  data.items.sort((a, b) => b.lines - a.lines);
} catch (e) {
  console.error("code:", e.message);
  data.error = e.message;
  process.exitCode = 1;
} finally {
  await rm(tmp, { recursive: true, force: true });
}

await mkdir("data", { recursive: true });
await writeFile(OUT, JSON.stringify(data) + "\n");
console.log(JSON.stringify({ repos: data.repos, lines: data.lines, hidden: data.hidden, partial: data.partial }));
