/* Presence в Discord через Lanyard.
   Считается в GitHub Actions по расписанию, результат живёт в ветке presence:
   { online, status, lastOnline, checked, ok }. */
import { readFile, writeFile, mkdir } from "node:fs/promises";

const ID = process.env.DISCORD_ID || "";
const FILE = "data/discord.json";
const now = new Date();

let prev = {};
try {
  prev = JSON.parse(await readFile(FILE, "utf8"));
} catch {}

let next;
try {
  if (!ID) throw new Error("DISCORD_ID пуст");
  const res = await fetch(`https://api.lanyard.rest/v1/users/${ID}`, {
    headers: { "user-agent": "ynubo-presence" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`lanyard ${res.status}`);
  const body = await res.json();
  if (!body.success) throw new Error(body.error?.message || "lanyard: нет данных");

  const status = body.data.discord_status || "offline";
  const online = status !== "offline";
  next = {
    online,
    status,
    lastOnline: online
      ? now.toISOString()
      : prev.online && prev.checked
        ? prev.checked
        : prev.lastOnline || null,
    checked: now.toISOString(),
    ok: true,
  };
} catch (e) {
  console.error("presence:", e.message);
  next = {
    online: prev.online ?? false,
    status: prev.status ?? "offline",
    lastOnline: prev.lastOnline ?? null,
    checked: now.toISOString(),
    ok: false,
  };
}

await mkdir("data", { recursive: true });
await writeFile(FILE, JSON.stringify(next) + "\n");
console.log(JSON.stringify(next));
