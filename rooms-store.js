import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { shiftTimers } from "./public/snapshot.js";

// Only trusted server snapshots can restore a room. No sockets or client views on disk.
const folder = resolve(process.env.BAY_SAVE_DIR || ".bay-rooms");
const file = (code) => resolve(folder, code + ".json");
export function hasRoom(code) {
  return (
    typeof code === "string" && /^\d{6}$/.test(code) && existsSync(file(code))
  );
}
export function saveRoom(r) {
  const { code, people, mapId, seconds, limit, until, grace, g } = r;
  if (!g) return;
  const data = {
    version: 1,
    code,
    capacity: r.capacity,
    mapId,
    seconds,
    limit,
    until,
    grace,
    g,
    paused: r.paused || Date.now(),
    people: people.map(({ name, role, key }) => ({ name, role, key })),
  };
  try {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    const path = file(code);
    writeFileSync(path + ".tmp", JSON.stringify(data), { mode: 0o600 });
    renameSync(path + ".tmp", path);
    r.saveError = false;
  } catch (e) {
    if (!r.saveError) console.error("无法保存好友房", code, e.code);
    r.saveError = true;
  }
}
export function forgetRoom(code) {
  rmSync(file(code), { force: true });
}
export function restoreRoom(code, key) {
  if (!key || !hasRoom(code)) return;
  const data = JSON.parse(readFileSync(file(code), "utf8"));
  if (data.version !== 1 || data.code !== code || !data.g || !data.paused)
    throw Error("存档版本不兼容，请用原版继续或开始新局");
  if (!data.people.some((p) => p.key === key)) return;
  return { ...data, host: -1 };
}
export function resumeClock(r, now = Date.now()) {
  if (!r.paused) return;
  const elapsed = now - r.paused;
  shiftTimers(r.g, elapsed);
  if (r.until) r.until += elapsed;
  if (r.grace) r.grace += elapsed;
  r.paused = 0;
}
