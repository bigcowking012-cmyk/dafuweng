// Only movement and advancing the sample day are shortcuts. All property
// actions use the same parcel IDs and settlement code as the main game.
import {
  game,
  act,
  expire,
  upgradeOpen,
  purchaseOpen,
} from "../public/game.js";
import { cost, rent, land } from "../public/city.js";
export const front = [15, 16, 17, 21, 22, 23];
export const points = [
  { x: 188, y: 196 },
  { x: 188, y: 344 },
  { x: 188, y: 490 },
  ...front.map((site, i) => ({ x: 340 + i * 152, y: 490, site })),
  { x: 1252, y: 490 },
  { x: 1252, y: 344 },
  { x: 1252, y: 196 },
];
export const start = 3;
export function street() {
  const g = game(["钱多多", "海湾邻居"]),
    p = g.players[0];
  const lots = front.map((id) => g.board[id]);
  lots.forEach((t, i) => {
    t.lv = i;
    t.owner = i === 0 ? -1 : [3, 5].includes(i) ? 1 : 0;
  });
  // Only the active player takes turns. The second seat supplies rental examples.
  g.players[1].ready = true;
  let at = start;
  function arrive(index) {
    if (!points[index]) return;
    if (index !== at) g.round++;
    at = index;
    const old = p.cash;
    Object.assign(p, {
      pos: points[at].site ?? 0,
      roll: 1,
      ready: false,
      managed: false,
      declined: false,
      landedAt: Date.now(),
    });
    if (points[at].site != null) land(g, p);
    return old - p.cash;
  }
  arrive(start);
  function offer() {
    const t = g.board[p.pos];
    if (purchaseOpen(g, p))
      return { op: "buy", label: "购买地皮", amount: t.price };
    if (upgradeOpen(g, p))
      return {
        op: "build",
        label: t.lv ? "升级住宅" : "建造住宅",
        amount: cost(t),
      };
  }
  function confirm(op) {
    if (offer()?.op !== op || !act(g, p, { op, round: g.round })) return false;
    if (op === "buy") {
      act(g, p, { op: "ready", round: g.round });
      expire(g);
    }
    return true;
  }
  function roll(n) {
    const last = points.length - 1;
    // Turn back at the ends of the waterfront.
    const step = at === last ? -1 : at === 0 ? 1 : Math.random() < 0.5 ? -1 : 1;
    return Array.from(
      { length: n },
      (_, i) => last - Math.abs(last - Math.abs(at + step * (i + 1))),
    );
  }
  return {
    g,
    p,
    lots,
    arrive,
    offer,
    confirm,
    roll,
    get at() {
      return at;
    },
    get current() {
      return g.board[p.pos];
    },
    rent: (t) => rent(t, g),
  };
}
