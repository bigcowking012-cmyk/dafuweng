export const districts = [
  "中央商务区",
  "滨海旅游区",
  "老城生活区",
  "科技开发区",
];
export const streets = [
  [
    "金融大道",
    "中央街",
    "国际广场",
    "星光大道",
    "商贸街",
    "国际中心",
    "金融广场",
  ],
  ["滨海大道", "渔人码头", "灯塔路", "棕榈湾", "度假村", "黄金海岸", "欢乐岛"],
  ["幸福路", "美食街", "老城街", "学园路", "文化街", "市民广场", "中央公园"],
  [
    "创业大道",
    "科技园路",
    "未来大道",
    "新城街",
    "云帆路",
    "科技中心",
    "创新园",
  ],
].flatMap((list, d) =>
  list.map((name, j) => ({
    name,
    d,
    big: j >= 5,
    trait: ["商业繁荣", "海风度假", "人口密集", "发展新区"][d],
    pop: j >= 5 ? 0 : [1550, 1100, 2150, 1300][d] + j * 60,
    ec: [124, 106, 93, 98][d] + j * 2,
    type: (d + j) % 3,
  })),
);
export const businesses = [
  ["大酒店", 850, "支付住宿费，下轮正常出发。"],
  ["大商场", 420, "购物获得一件随机道具。"],
  ["建筑公司", 550, "随机升级自己在本区的一处住宅。没有合适住宅不收费。"],
  ["研究所", 380, "付费取得特殊道具。业主落脚也需付费研发。"],
  ["游乐园", 350, "买票抽奖，奖金随等级提高。"],
  ["美食城", 300, "用餐后下一次普通掷骰额外前进。"],
  ["电影院", 320, "观看一场电影，触发惊喜或小意外。"],
  ["汽车城", 480, "获得一次双骰移动机会。"],
  ["度假村", 480, "获得住宅租金减免券。"],
  ["展览馆", 350, "购票获得珍藏品，计入净资产。"],
];
export const levels = [
  "空地",
  "平房",
  "小洋楼",
  "花园别墅",
  "高级公寓",
  "摩天住宅",
];
export const powers = ["遥控骰", "双骰", "减租券"];
const types = {
  card: "机遇",
  bank: "银行",
  gift: "奖池",
  park: "公园",
  plaza: "广场",
  fork: "岔路",
  start: "起点",
};
// Roads meet only at the four gates. Coordinates describe scenery, not adjacency.
export const world = { width: 36, height: 28 };
export const tiles = [],
  neighbors = [],
  roads = [];
const gates = [
  [10, 9, 0],
  [26, 9, 1],
  [26, 19, 3],
  [10, 19, 2],
];
function add(x, y, d, street = null, number = 0, special = null) {
  const s = streets[street],
    big = !!s?.big;
  const price = !s
    ? 0
    : big
      ? 2300 + 100 * d
      : [1150, 950, 700, 800][d] + (street % 5) * 60 + number * 30;
  const name = s ? s.name + (big ? "" : number + "号") : types[special];
  neighbors.push([]);
  return (
    tiles.push({
      parcel: tiles.length,
      x,
      y,
      d,
      name,
      street,
      number,
      base: price || special,
      price,
      big,
      owner: -1,
      lv: 0,
      kind: -1,
    }) - 1
  );
}
gates.forEach(([x, y, d], i) => add(x, y, d, null, 0, i ? "fork" : "start"));

// Offsets from the north-west gate to each road's midpoint.
// Landmarks get a wider footprint between a square and a park.
const shore = [
  [-0.06, -1.19],
  [-0.4, -2.38],
  [-0.75, -3.57],
  [-0.94, -4.8],
  [-0.72, -6.55],
  [0.96, -7.55],
  [2.04, -7.82],
  [3.12, -8],
  [4.2, -8],
  [5.28, -7.77],
  [6.36, -7.6],
  [7.44, -7.5],
];
const west = [
  [-1.15, -0.24],
  [-2.3, -0.67],
  [-3.45, -1.1],
  [-4.6, -1.5],
  [-5.8, -1.75],
  [-7.57, -1.7],
  [-9.25, -1.08],
  [-9.74, 0.02],
  [-9.92, 1.12],
  [-9.76, 2.22],
  [-9.57, 3.32],
  [-9.6, 4.42],
];
const bridge = Array.from({ length: 6 }, (_, j) => [
  (16 * (j + 1)) / 13,
  0.85 * Math.sin(((j + 1) * 2 * Math.PI) / 13),
]);
// Keep an uninterrupted run of 3–5 homes, including at bends.
function half(gate, kind) {
  const [gx, gy, d] = gates[gate],
    s = d * 7,
    east = gx > 18,
    south = gy > 14;
  const order = [
    [1, 0, 3, 4, 2],
    [1, 0, 2, 3, 4],
    [3, 0, 2, 1, 4],
    [2, 1, 0, 3, 4],
  ][d];
  const street = (j, n) =>
    Array.from({ length: n }, (_, i) => [s + order[j], i + 1]);
  const layout = [
    [
      ...street(0, 3),
      "plaza",
      [s + (d === 1 ? 6 : 5)],
      "park",
      ...street(1, 5),
      east ? "card" : "bank",
    ],
    [
      ...street(2, 4),
      "park",
      [s + (d === 1 ? 5 : 6)],
      "plaza",
      ...street(3, 4),
      east !== south ? "bank" : "gift",
    ],
    ["card", ...street(4, 4), east ? "park" : "gift"],
  ][kind];
  const points = [shore, west, bridge][kind];
  return layout.map((entry, i) => {
    let [dx, dy] = points[i];
    if (kind === 0 && east) dy -= 0.9 * Math.sin((i * Math.PI) / 11);
    if (kind === 1 && south) dx -= 0.9 * Math.sin((i * Math.PI) / 11);
    const x = gx + (east ? -dx : dx);
    const y = gy + (south ? -dy : dy) * (kind === 2 && east ? -1 : 1);
    if (!Array.isArray(entry)) return add(x, y, d, null, 0, entry);
    const index = add(x, y, d, ...entry),
      t = tiles[index];
    // The street stays on the centreline. Place lots on the same side for a whole block.
    const sx = east ? -1 : 1,
      sy = south ? -1 : 1;
    let dxLot = 0,
      dyLot = 0;
    if (t.big) {
      dyLot = -1.24 * sy;
    } else if (kind === 0) {
      if (i < 3) {
        dxLot = 1.08 * sx;
        dyLot = -0.18 * sy;
      } else dyLot = 1.04 * sy;
    } else if (kind === 1) {
      if (i < 4) dyLot = 1.06 * sy;
      else dxLot = 1.08 * sx;
    } else dyLot = 1.04 * sy;
    t.plot = {
      x: x + dxLot,
      y: y + dyLot,
      w: t.big ? 2.12 : 0.98,
      h: t.big ? 1.42 : 0.96,
    };
    return index;
  });
}
function connect(name, a, b, kind) {
  const path = [a, ...half(a, kind), ...half(b, kind).reverse(), b];
  roads.push({ name, path, shortcut: kind === 2 });
}
function link(path) {
  for (let j = 1; j < path.length; j++) {
    const i = path[j - 1],
      k = path[j];
    neighbors[i].push(k);
    neighbors[k].push(i);
  }
}
connect("北岸环路", 0, 1, 0);
connect("东岸环路", 1, 2, 1);
connect("南岸环路", 2, 3, 0);
connect("西岸环路", 3, 0, 1);
connect("北湾近道", 0, 1, 2);
connect("南湾近道", 2, 3, 2);
// Preserve existing parcel IDs. Extra road positions reference the same parcel,
// so neither the economy nor an auction can count a large site twice.
export const boardSize = tiles.length;
export const parcel = (pos) => tiles[pos].parcel;
for (const road of roads) {
  road.path = road.path.flatMap((index, j) => {
    const t = tiles[index];
    if (!t.big) return [index];
    const sign = Math.sign(
      tiles[road.path[j + 1]].x - tiles[road.path[j - 1]].x,
    );
    const second = tiles.length;
    neighbors.push([]);
    tiles.push({ x: t.x + 0.54 * sign, y: t.y, parcel: index });
    t.x -= 0.54 * sign;
    return [index, second];
  });
  link(road.path);
}
export function signpost(from, to) {
  const road = roads.find(
    ({ path }) =>
      (path[0] === from && path[1] === to) ||
      (path.at(-1) === from && path.at(-2) === to),
  );
  return road
    ? road.name + " · " + (road.path.length - 1) + " 步 · " + tiles[to].name
    : tiles[to].name;
}
export function exits(p) {
  const roads = neighbors[p.pos].filter((i) => i !== p.from);
  return roads.length ? roads : neighbors[p.pos];
}
export function arrow(i, j) {
  const a = tiles[i],
    b = tiles[j];
  return Math.abs(b.x - a.x) > Math.abs(b.y - a.y)
    ? b.x > a.x
      ? "→"
      : "←"
    : b.y > a.y
      ? "↓"
      : "↑";
}
export const random = (n) => Math.floor(Math.random() * n);
export function walk(p, count) {
  let route = [];
  for (let step = 0; step < count; step++) {
    const choices = exits(p);
    const to =
      !step && choices.includes(p.direction)
        ? p.direction
        : choices[random(choices.length)];
    p.from = p.pos;
    p.pos = to;
    route.push(to);
  }
  p.direction = null;
  return route;
}
export const fee = (t) =>
  t.big
    ? t.lv === 0
      ? 0
      : Math.round(businesses[t.kind][1] * (0.7 + 0.3 * t.lv))
    : Math.round(t.price * 0.18 * [1, 1.5, 2, 3, 4, 5][t.lv]);
export function rent(t, g) {
  if (t.owner === -1) return 0;
  if (t.big) return fee(t);
  return (
    fee(t) +
    Math.round(
      g.board.reduce(
        (v, a) =>
          v +
          (a !== t && a.street === t.street && a.owner === t.owner
            ? fee(a)
            : 0),
        0,
      ) / 2,
    )
  );
}
export function upgrade(t) {
  return t.owner >= 0 && t.lv < (t.big ? 3 : 5);
}
export const cost = (t) => (t.big ? 700 * Math.max(1, t.lv) : 300 + t.lv * 100);
export function record(g, p, text) {
  p.effect = text;
  p.notes.push(text);
  g.live.unshift(p.name + " · " + text);
}
function grant(p, i, qty = 1) {
  p.cards[i] += qty;
  return powers[i] + " ×" + qty;
}
const feeNames = [
  "住宿费",
  "购物款",
  "施工费",
  "研发费",
  "游乐园门票",
  "餐费",
  "电影票",
  "汽车城消费",
  "度假费",
  "展览门票",
];
function payOwner(g, p, t, amount, label) {
  const owner = g.players[t.owner];
  p.cash -= amount;
  owner.cash += amount;
  owner.notes.push(t.name + " " + label + " +" + amount);
  g.payments.push({
    id: ++g.paymentId,
    round: g.round,
    payer: p.id,
    owner: t.owner,
    site: t.parcel,
    pos: p.pos,
    label,
    amount,
  });
  // Keep recent transfers across round changes, including timeout rolls.
  if (g.payments.length > 12) g.payments.shift();
}
function visit(g, p, t) {
  const owner = g.players[t.owner],
    k = t.kind;
  if (p === owner && k !== 3) return;
  const eligible = g.board.filter(
    (a) => a.owner === p.id && a.d === t.d && !a.big && upgrade(a),
  );
  if (k === 2 && !eligible.length)
    return record(g, p, "本区无可升级住宅 · 免收费");
  const price = fee(t);
  if (owner === p) p.cash -= price;
  else payOwner(g, p, t, price, feeNames[k]);
  let result = "";
  switch (k) {
    case 0:
      result = "住宿一晚";
      break;
    case 1:
      result = grant(p, random(3), t.lv);
      break;
    case 2: {
      const house = eligible[random(eligible.length)];
      house.lv++;
      result = house.name + " 升至 " + house.lv + " 级";
      break;
    }
    case 3:
      result = grant(p, random(2), t.lv);
      break;
    case 4: {
      const bonus = random(7) * 120 * t.lv;
      p.cash += bonus;
      result = "抽奖 +" + bonus;
      break;
    }
    case 5:
      p.bonus += t.lv + 1;
      result = "下次普通骰 +" + (t.lv + 1);
      break;
    case 6: {
      let v = random(3) ? 400 * t.lv : -100;
      p.cash += v;
      result = v > 0 ? "首映礼 +" + v : "错过末班车 −100";
      break;
    }
    case 7:
      result = grant(p, 1, t.lv);
      break;
    case 8:
      result = grant(p, 2, t.lv);
      break;
    case 9: {
      let v = (200 + random(5) * 100) * t.lv;
      p.art += v;
      result = "珍藏品 +" + v;
      break;
    }
  }
  record(g, p, businesses[k][0] + " −" + price + " · " + result);
}
export function land(g, p) {
  const t = g.board[parcel(p.pos)];
  if (t.price) {
    if (t.owner < 0) return;
    if (t.big) return t.lv > 0 ? visit(g, p, t) : undefined;
    if (t.owner === p.id) return;
    let amount = rent(t, g);
    const reduced = p.cards[2] > 0;
    if (reduced) {
      p.cards[2]--;
      amount = Math.floor(amount / 2);
    }
    const owner = g.players[t.owner];
    payOwner(g, p, t, amount, "过路费");
    record(
      g,
      p,
      (reduced ? "减租券 · " : "") + "付给 " + owner.name + " " + amount,
    );
  } else if (t.base === "card") record(g, p, "机遇 · " + grant(p, random(3)));
  else if (["park", "bank", "gift"].includes(t.base)) {
    const inc = { park: 450, bank: 500, gift: 800 }[t.base];
    p.cash += inc;
    record(g, p, t.name + " +" + inc);
  }
}
