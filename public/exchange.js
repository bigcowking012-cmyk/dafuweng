import { valueOfLot } from "./auction.js";
import { choose } from "./deck.js";
import { policyPrices } from "./city.js";
export const clearLot = (g, t) =>
  t.price &&
  !t.sealed &&
  !t.queued &&
  !g.auctions[t.parcel] &&
  !g.players.some(
    (p) =>
      p.rentDue?.parts.some(([i]) => i === t.parcel) ||
      (p.landingReceipt &&
        t.owner === p.id &&
        p.serviceNotice?.key === p.landingReceipt &&
        p.serviceNotice.site === t.parcel),
  );

const mark = (g, t) =>
  [
    t.parcel,
    t.owner,
    t.lv,
    valueOfLot(t),
    ...g.players.map(
      (p) =>
        g.board.filter((a) => a.street === t.street && a.owner === p.id).length,
    ),
  ].join("/");
export function pairs(g, p) {
  if (g.swap || p.ready) return [];
  const homes = g.board.filter(
    (t) =>
      !t.big &&
      t.owner >= 0 &&
      !g.players[t.owner].ready &&
      t.changed !== g.round &&
      clearLot(g, t),
  );
  return homes
    .filter((t) => t.owner === p.id)
    .flatMap((a) =>
      homes
        .filter(
          (b) =>
            b.owner !== p.id &&
            b.street !== a.street &&
            b.lv === a.lv &&
            Math.min(valueOfLot(a), valueOfLot(b)) >=
              0.8 * Math.max(valueOfLot(a), valueOfLot(b)),
        )
        .map((b) => [a, b]),
    );
}
export function offer(g, options, info, now) {
  const id = choose([...new Set(options.map(([, b]) => b.owner))]);
  const lots = choose(options.filter(([, b]) => b.owner === id));
  info.partner = g.players[id];
  const ids = lots.map((t) => t.owner);
  g.swap = {
    ids,
    day: g.round,
    end: now + 10000,
    votes: ids.map((i) => (g.players[i].auto ? Math.random() < 0.5 : null)),
    sites: lots.map((t) => t.parcel),
    signature: lots.map((t) => mark(g, t)),
  };
  return `你可以用${lots[0].name}换${lots[1].name}。只有双方都同意才会交换。`;
}
export function checkSwap(g, now) {
  const s = g.swap;
  if (!s) return;
  const lots = s.sites.map((i) => g.board[i]);
  const invalid =
    now >= s.end ||
    s.day !== g.round ||
    s.votes.includes(false) ||
    s.ids.some((i) => g.players[i].ready && !g.players[i].auto) ||
    lots.some(
      (t, i) =>
        mark(g, t) !== s.signature[i] ||
        !clearLot(g, t) ||
        t.changed === g.round,
    );
  if (!invalid && !s.votes.every(Boolean)) return;
  if (!invalid) {
    lots.forEach((t, i) => {
      t.owner = s.ids[1 - i];
      t.changed = t.acquired = g.round;
      t.history = { price: valueOfLot(t) };
    });
    policyPrices(g);
  }
  const result =
    "地产互换 · " +
    (invalid
      ? s.votes.includes(false)
        ? "有人拒绝了交换，双方都保留原来的地产。"
        : now >= s.end || s.day !== g.round
          ? "确认时间已过，双方都保留原来的地产。"
          : "有人结束了行动，或地产情况发生变化。双方都保留原来的地产。"
      : lots
          .map((t) => t.name + "现在归" + g.players[t.owner].name)
          .join("，"));
  g.live.unshift(result);
  for (const i of s.ids) {
    g.players[i].notes.push(result);
    g.players[i].swapNotice = { day: g.round, result };
  }
  delete g.swap;
}
export function answerSwap(g, p, n, k, now) {
  const s = g.swap,
    index = s?.ids.indexOf(p.id) ?? -1;
  if (
    index < 0 ||
    s.end !== k ||
    now >= s.end ||
    s.votes[index] != null ||
    ![0, 1].includes(n) ||
    p.ready
  )
    return false;
  s.votes[index] = !!n;
  checkSwap(g, now);
  return true;
}
