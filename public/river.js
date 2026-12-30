// Routes are drawn in travel order. Numbers are street IDs, not tile IDs.
import { mapleStreets, maplePrice } from "./maple.js";
const gates = [
  [14, 4, 0, "茶亭"],
  [10.5, 15, 0, "西埠"],
  [16, 28, 3, "粮仓"],
  [25, 4, 2, "北窑"],
  [33, 16, 1, "东埠"],
  [34, 28, 1, "船厂"],
];
const roadNames = [
  "龙井山坡",
  "米仓巷",
  "茶园外山道",
  "瓷坊街",
  "灯影巷",
  "窑尾半岛",
  "上塘石桥",
  "鱼灯水街",
  "乌篷渡",
];
const blocks = [
  [0, "park", 5, "fate", 1, "blank"],
  [21, "shop", 26, 23, "charge", 24],
  [4, "park", 6, "fate", 2, "plaza", "hospital", 3, "park", "blank"],
  [14, "school", 15, "park", 19, "fate", 16, "plaza", "blank"],
  [9, "shop", 12, "fate", 10, "charge", "park", "blank"],
  [
    "plaza",
    7,
    "park",
    13,
    "blank",
    17,
    "fate",
    "police",
    20,
    "park",
    18,
    "blank",
  ],
  ["blank", 11, "blank", "blank", "park", "blank"],
  ["blank", "fate", 25, "blank", "blank", "start", "blank", 8, 28],
  [22, "dock", "dock", 27, "plaza", "park", "blank"],
];
// A charge station and the night school are separated from junctions.
const routes = [
  [0, 1, [15, 8], [14, 10], [10, 11], [9, 13]],
  [1, 2, [10.4, 19], [16.5, 21], [18, 24], [16, 26]],
  [2, 0, [9, 30.5], [3, 25], [1.6, 16], [3, 7], [8, 2]],
  [3, 4, [23.7, 7], [24.8, 10], [30, 9.4], [33, 11], [33, 14]],
  [4, 5, [33.6, 19], [29.7, 21.6], [30.4, 24], [34, 25]],
  [5, 3, [41, 25], [44, 18], [42, 9], [37, 7], [34, 2], [29, 2]],
  [0, 3, [17, 3.5], [21, 3.4]],
  [1, 4, [15, 15.5], [20, 14], [24, 14.2], [29, 16.5]],
  [2, 5, [19, 28.5], [22, 28], [28, 28], [31, 29]],
];
function sample(points, count) {
  // Arc-length resampling avoids very short steps at bends.
  let len = 0,
    pts = [];
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i],
      a = points[i - 2] || p,
      b = points[i + 1] || q;
    for (let j = 0; j < 60; j++) {
      const t = j / 60,
        u = 1 - t;
      const xy = p.map(
        (v, k) =>
          v * u * u * (1 + 2 * t) +
          q[k] * t * t * (1 + 2 * u) +
          0.5 * t * u * (u * (q[k] - a[k]) - t * (b[k] - v)),
      );
      if (pts.length)
        len += Math.hypot(xy[0] - pts.at(-1)[0], xy[1] - pts.at(-1)[1]);
      pts.push([...xy, len]);
    }
  }
  return Array.from({ length: count }, (_, j) =>
    pts.find((p) => p[2] >= (len * j) / count).slice(0, 2),
  );
}

export function riverLayout({ tiles, streets, districts, roads, add }) {
  mapleStreets(streets, districts);
  Object.assign(streets[28], { d: 1 });
  for (const [x, y, d, name] of gates)
    tiles[add(x, y, d, null, 0, "fork")].name = name + "路口";
  let start;
  const docks = [];
  for (const [r, [from, to, ...controls]] of routes.entries()) {
    const path = [from];
    const steps = blocks[r].flatMap((k) =>
      typeof k === "string"
        ? [k]
        : Array.from(
            { length: streets[k].big ? 2 : k === 11 ? 3 : k === 8 ? 5 : 4 },
            (_, i) => [k, i + 1],
          ),
    );
    const first = gates[from].slice(0, 2),
      last = gates[to].slice(0, 2);
    const coords =
      r === 8
        ? [
            ...sample([first, ...controls.slice(0, 2)], 5),
            controls[1],
            ...sample([...controls.slice(2), last], 6),
          ]
        : sample([first, ...controls, last], steps.length + 1);
    for (const [i, s] of steps.entries()) {
      const [x, y] = coords[i + 1];
      const [street, n, base] = typeof s === "string" ? [null, 0, s] : s;
      const d =
        street == null
          ? gates[i < steps.length / 2 ? from : to][2]
          : streets[street].d;
      if (streets[street]?.big && n === 2) {
        path.push({ second: path.at(-1), x, y });
        continue;
      }
      const id = add(x, y, d, street, n, base),
        t = tiles[id];
      path.push(id);
      if (t.price) {
        t.price = t.base = maplePrice(t);
        t.office = {
          云台路2号: "market",
          柴窑路2号: "stock",
          绣坊街2号: "insurance",
          南仓路2号: "bank",
          长街2号: "bank",
        }[t.name];
      } else if (base === "shop")
        Object.assign(t, { office: "shop", name: "道具商城" });
      else if (base === "hospital" || base === "police")
        Object.assign(t, {
          base: "blank",
          civic: base,
          name: base === "hospital" ? "海湾医院" : "警察局",
        });
      else if (base === "school") t.name = "枫桥夜校";
      else if (base === "start") {
        start = id;
        t.name = "月洞桥 · 起点";
        t.d = 1;
      } else if (base === "dock") {
        docks.push(id);
        t.name = docks.length === 1 ? "西渡口" : "东渡口";
      } else if (base === "blank") t.name = roadNames[r];
    }
    path.push(to);
    roads.push({ path, name: roadNames[r], shortcut: r >= 6 });
  }
  return { start, docks };
}
export function ferryEdge(layout, a, b) {
  const pair = layout.docks;
  return (
    !!pair &&
    ((a === pair[0] && b === pair[1]) || (a === pair[1] && b === pair[0]))
  );
}
// Score the two banks of a street against the road and existing footprints.
export function riverPlots(roads, tiles) {
  const fronts = [],
    sites = [],
    occupied = [],
    tasks = [];
  const surface = roads.flatMap((r) => r.curve.filter((_, i) => i % 2 === 0));
  for (const road of roads) {
    for (let j = 1; j < road.path.length - 1; j++) {
      const i = road.path[j],
        t = tiles[i];
      if (
        i !== t.parcel ||
        t.base === "dock" ||
        (!t.civic && t.base === "blank")
      )
        continue;
      const other = tiles[road.path[j + (t.big ? 1 : 0)]];
      const a = tiles[road.path[j - 1]],
        b = tiles[road.path[j + (t.big ? 2 : 1)]];
      const angle = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      const x = (other.x + t.x) / 2,
        y = (other.y + t.y) / 2;
      if (t.price)
        tasks.push({
          t,
          x,
          y,
          angle,
          w: t.big ? 2.12 : 0.98,
          h: t.big ? 1.42 : 0.96,
          lot: true,
        });
      if (!t.price || t.office) {
        const front = t.office || t.civic,
          w = front
            ? t.office === "bank"
              ? 1.68
              : 1.45
            : t.base === "start"
              ? 1.68
              : 1.22;
        tasks.push({ t, x, y, angle, w, h: w * (front ? 0.72 : 5 / 6), front });
      }
    }
  }
  const sides = new Map();
  for (const task of tasks.sort((a, b) => b.w - a.w)) {
    const { t, x, y, w, h, angle, lot, front } = task;
    let best,
      score = -Infinity;
    const nearby = surface.filter(
      (p) => Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4,
    );
    for (const side of [1, -1])
      for (const bend of [0, 0.22, -0.22, 0.45, -0.45, 0.7, -0.7]) {
        const dx = side * Math.cos(angle + bend),
          dy = side * Math.sin(angle + bend);
        const base = 0.63 + (Math.abs(dx) * w) / 2 + (Math.abs(dy) * h) / 2;
        for (const extra of [0, 0.16, 0.36, 0.57]) {
          const cx = x + dx * (base + extra),
            cy = y + dy * (base + extra);
          const distance = (p) =>
            Math.hypot(
              Math.max(0, Math.abs(p.x - cx) - w / 2),
              Math.max(0, Math.abs(p.y - cy) - h / 2),
            );
          let gap = Math.min(
            ...nearby.map((p) => distance(p) - 0.55),
            cx - w / 2,
            46 - cx - w / 2,
            cy - h / 2,
            32 - cy - h / 2,
          );
          for (const p of occupied)
            gap = Math.min(
              gap,
              Math.max(
                Math.abs(p.x - cx) - (w + p.w) / 2,
                Math.abs(p.y - cy) - (h + p.h) / 2,
              ),
            );
          const merit =
            Math.min(0.1, gap) * 100 -
            extra -
            Math.abs(bend) * 1.3 +
            (lot && sides.get(t.street) === side ? 1.6 : 0);
          if (merit > score) {
            score = merit;
            best = { x: cx, y: cy, w, h, side };
          }
        }
      }
    occupied.push(best);
    if (lot) {
      t.plot = best;
      sides.set(t.street, best.side);
    } else (front ? fronts : sites).push([t.parcel, best.x, best.y, w]);
  }
  return { fronts, sites };
}
