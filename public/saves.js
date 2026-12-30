import { maxPlayers } from "./game.js";
import { cityFor } from "./city.js";
import { roles } from "./roles.js";
import { shiftTimers } from "./snapshot.js";

const prefix = "bay/solo/";
export const slots = ["auto", "1", "2", "3", "backup"];
const broken = "存档内容损坏或不完整，当前游戏没有改变。";

// Detect truncated files and accidental edits. This is not an anti-cheat mechanism.
function checksum(data) {
  let n = 0;
  for (let i = 0; i < data.length; i++)
    n = (Math.imul(31, n) + data.charCodeAt(i)) | 0;
  return n;
}
export function pack(g, ui, at = Date.now()) {
  const data = JSON.stringify({ at, g, ui });
  return JSON.stringify({
    game: "海湾大亨",
    version: 1,
    check: checksum(data),
    data,
  });
}
export function unpack(raw) {
  let file;
  try {
    file = JSON.parse(raw);
  } catch {
    throw Error(broken);
  }
  if (file?.game !== "海湾大亨")
    throw Error("请选择《海湾大亨》导出的单人存档。");
  if (file.version !== 1)
    throw Error("此存档版本不兼容，请用原版继续或开始新局。");
  try {
    if (typeof file.data !== "string" || checksum(file.data) !== file.check)
      throw Error();
    const save = JSON.parse(file.data, (key, value) => {
      if (
        ["__proto__", "prototype", "constructor"].includes(key) ||
        /[<>"']/.test(key) ||
        (typeof value === "string" && /[<>"']/.test(value))
      )
        throw Error();
      return value;
    });
    const { g, at, ui } = save,
      city = cityFor(g);
    if (
      !Number.isSafeInteger(at) ||
      at <= 0 ||
      !ui ||
      g.mapId !== city.mapId ||
      ![1, 2].includes(g.roadVersion ?? 1) ||
      (g.roadVersion === 2 && !city.roadVersion) ||
      !Number.isSafeInteger(g.round) ||
      g.round < 1 ||
      !Number.isSafeInteger(g.limit) ||
      g.limit < 0 ||
      !Array.isArray(g.players) ||
      g.players.length < 1 ||
      g.players.length > maxPlayers ||
      !g.players.every(
        (p, i) =>
          p.id === i &&
          p.mapId === g.mapId &&
          (p.roadVersion ?? 1) === (g.roadVersion ?? 1) &&
          Number.isInteger(p.role) &&
          roles[p.role]?.name === p.name &&
          !!p.auto === i > 0 &&
          Number.isInteger(p.pos) &&
          city.tiles[p.pos] &&
          Number.isFinite(p.cash) &&
          Number.isFinite(p.bank) &&
          [p.cards, p.route, p.receipts, p.notes].every(Array.isArray),
      ) ||
      !Array.isArray(g.board) ||
      g.board.length !== city.boardSize ||
      !g.board.every((t, i) => t.parcel === i && Number.isFinite(t.price)) ||
      !g.auctions ||
      !g.traps ||
      ![
        g.streets,
        g.stocks,
        g.firms,
        g.boxes,
        g.log,
        g.queue,
        g.live,
        g.payments,
      ].every(Array.isArray)
    )
      throw Error();
    return save;
  } catch {
    throw Error(broken);
  }
}
export function resume(raw, now = Date.now()) {
  const save = unpack(raw);
  shiftTimers(save.g, now - save.at);
  return save;
}
export function slot(id) {
  if (!slots.includes(id)) throw Error("请选择存档位");
  return localStorage.getItem(prefix + id);
}
export function storeSave(id, raw) {
  if (!slots.includes(id)) throw Error("请选择存档位");
  // Automatic rotation may only replace a backup we can still read.
  if (id === "backup" && raw && slot(id)) unpack(slot(id));
  if (raw === null) localStorage.removeItem(prefix + id);
  else localStorage.setItem(prefix + id, raw);
}
export function seat(code) {
  try {
    const raw =
      sessionStorage.getItem("bay" + code) ||
      localStorage.getItem("bay/seat/" + code);
    const s = JSON.parse(raw);
    if (s?.key && s.name) return s;
  } catch {}
}
export function keepSeat(code, name, key, day, mapId) {
  const value = JSON.stringify({ name, key, day, mapId });
  try {
    sessionStorage.setItem("bay" + code, value);
  } catch {}
  if (!day) return;
  try {
    const id = "bay/seat/" + code;
    if (localStorage.getItem(id) !== value) localStorage.setItem(id, value);
    localStorage.setItem("bay/lastRoom", code);
    return true;
  } catch {
    return false;
  }
}
export function recentRoom() {
  try {
    const id = localStorage.getItem("bay/lastRoom");
    if (/^\d{6}$/.test(id) && seat(id)) return id;
  } catch {}
}
