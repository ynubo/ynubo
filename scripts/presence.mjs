/* Presence в Discord через Lanyard.
   Считается в GitHub Actions по расписанию, результат живёт в ветке presence:
   { online, status, lastOnline, checked, ok, spotify, activities }. */
import { readFile, writeFile, mkdir } from "node:fs/promises";

const ID = process.env.DISCORD_ID || "";
const FILE = "data/discord.json";
const now = new Date();

let prev = {};
try {
  prev = JSON.parse(await readFile(FILE, "utf8"));
} catch {}

const cleanActivity = a => ({
  name: a.name ?? null,
  type: a.type ?? 0,
  details: a.details ?? null,
  state: a.state ?? null,
  application_id: a.application_id ?? null,
  assets: a.assets
    ? {
        large_image: a.assets.large_image ?? null,
        large_text: a.assets.large_text ?? null,
        small_image: a.assets.small_image ?? null,
        small_text: a.assets.small_text ?? null,
      }
    : null,
  timestamps: a.timestamps
    ? { start: a.timestamps.start ?? null, end: a.timestamps.end ?? null }
    : null,
});

const cleanSpotify = s =>
  s
    ? {
        song: s.song ?? null,
        artist: s.artist ?? null,
        album: s.album ?? null,
        album_art_url: s.album_art_url ?? null,
        track_id: s.track_id ?? null,
        timestamps: s.timestamps
          ? { start: s.timestamps.start ?? null, end: s.timestamps.end ?? null }
          : null,
      }
    : null;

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

  const data = body.data;
  const status = data.discord_status || "offline";
  const online = status !== "offline";
  const activities = Array.isArray(data.activities)
    ? data.activities.filter(a => a && a.type !== 4).slice(0, 4).map(cleanActivity)
    : [];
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
    // активности держим только пока человек реально в сети
    spotify: online ? cleanSpotify(data.spotify) : null,
    activities: online ? activities : [],
  };
} catch (e) {
  console.error("presence:", e.message);
  next = {
    online: prev.online ?? false,
    status: prev.status ?? "offline",
    lastOnline: prev.lastOnline ?? null,
    checked: now.toISOString(),
    ok: false,
    spotify: null,
    activities: [],
  };
}

await mkdir("data", { recursive: true });
await writeFile(FILE, JSON.stringify(next) + "\n");
console.log(JSON.stringify(next));
