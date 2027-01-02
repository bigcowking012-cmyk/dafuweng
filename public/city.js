import { addCoverage } from "./insurance.js";
import { riverLayout, riverPlots } from "./river.js";
import { autumnLayout } from "./maple.js";
// Public buildings face existing promenade spaces; no extra step in the graph.
export const facilities = {
  hospital: { gate: 116, name: "海湾医院", state: "住院" },
  police: { gate: 125, name: "警察局", state: "拘留" },
};

import { post, operatingDebit } from "./ledger.js";
import { discount, take, cards, drawCard, rarity, choose } from "./deck.js";
export { powers } from "./deck.js";
// Order matches the original artwork and product IDs.
export const degrees = ["新生", "小学", "初中", "高中", "大学", "硕士", "博士"];
export const graduated = (p) => p.degree === degrees.length - 1;
export const trainingPoints = (level, die) => (die * (5 + level)) / 5;
export const addStudy = (p, points) =>
  Math.round(((p.study || 0) + points) * 5) / 5;
// The dining art atlas uses the same row (level) and column (service die).
const menu = [
  "葱油拌面 紫菜鸡蛋汤 码头卤肉饭 蛤蜊蒸蛋 家常红烧肉 海港炒饭".split(" "),
  "虾仁馄饨 葱油芋艿 萝卜炖牛腩 清蒸鲈鱼 梅干菜扣肉 海鲜砂锅".split(" "),
  "蟹粉豆腐 盐焗鸡 雪菜黄鱼 酱烧牛肋条 葱烧海参 渔家大拼盘".split(" "),
  "桂花糖藕 瑶柱上汤娃娃菜 茶香熏鸭 姜葱焗蟹 黑椒牛排 花雕醉大虾".split(" "),
  "海盐焦糖布丁 松露菌菇烩饭 蟹粉狮子头 秘制烤乳鸽 香煎银鳕鱼 海湾龙虾焗伊面".split(
    " ",
  ),
];
export const menuDish = (level, die) => menu[level - 1][die - 1];

export const serviceDiceNames = [
  "住宿骰",
  "购物骰",
  "施工骰",
  "研发骰",
  null,
  "用餐骰",
  "学习骰",
  null,
  null,
  "投保骰",
];
export const businesses = [
  [
    "大酒店",
    null,
    "1～2 点开钟点房，3～4 点住 1 天，5～6 点住 2 天。业主不用住店。",
  ],
  [
    "大商场",
    [420, 650, 950, 1300, 1750],
    "掷骰购物，必得一件道具。点数越高，越容易买到好东西。",
  ],
  [
    "建筑公司",
    null,
    "1～4 点随机精装一栋住宅，60 天内多收租。5～6 点随机升一级普通住宅，空地也能盖。没有合适的房子就不收费。",
  ],
  [
    "研究所",
    [500, 750, 1050, 1450, 1950],
    "点数越高，研发越容易成功。成功获得稀有或珍贵道具，失败也要付费。",
  ],
  [
    "游乐园",
    [650, 900, 1200, 1550, 1950],
    "访客抽奖，奖金由业主支付，也可能没中奖。",
  ],
  [
    "美食城",
    [500, 750, 1000, 1300, 1600],
    "用餐骰决定上哪道菜。餐费和下次普通掷骰多走的步数由美食城等级决定。",
  ],
  [
    "培训机构",
    null,
    "只上课，不考试。学到的点数留到夜校考试时用。博士不用再上课。",
  ],
  ["私人银行", null, "路过可存取，手续费 2.5%，自家免费。正好停下还能贷款。"],
  [
    "大澡堂",
    [200, 350, 500, 650, 800],
    "泡一次澡，遇上一件命运趣事。今天遇过命运就不再收费。",
  ],
  [
    "私人保险公司",
    null,
    "访客掷骰投保，每点保 5 天。保障期内由出单时的业主赔付。",
  ],
];
const brands =
  "潮汐 灯塔 银帆 海鸥 望海 贝壳 星港 长风 云湾 蓝湾 珊瑚 金锚 远洋 月岛"
    .split(" ")
    .map((n) => n + "银行");
export function setKind(g, t, k) {
  t.kind = k;
  delete t.brand;
  if (k === 7) {
    const free = brands.filter(
      (name) => !g.board.some((x) => x.brand === name),
    );
    t.brand = choose(free.length ? free : brands);
  }
}
export const businessName = (t) => t.brand || businesses[t.kind][0];
export function peers(g, t) {
  return t.kind === 7
    ? 0
    : g.board.reduce(
        (n, x) =>
          n +
          (x.big &&
          x.parcel !== t.parcel &&
          x.kind === t.kind &&
          x.lv &&
          x.owner >= 0
            ? x.lv
            : 0),
        0,
      );
}
export const competition = (g, t, die) =>
  Math.round(3 * (die || 3.5) * peers(g, t));
export function service(k, lv, die = 0) {
  const index = die - 1,
    roll = die || 3.5;
  const wait = 6 - lv,
    unit = 100 + 20 * lv,
    bonus = [2, 2, 3, 3, 4][lv - 1];
  const unitCost = lv * [0, 40, 30, 40, 0, 0, 0, 0, 0, 0][k],
    cost = roll * unitCost;
  const rare = 17 + lv + ([-6, -4, -2, 2, 4, 6][index] ?? 0);
  const common = 100 - rare - (lv + 1 + ([-2, -1, -1, 1, 1, 2][index] ?? 0));
  const fail = 40 + ([15, 9, 3, -3, -9, -15][index] ?? 0);
  const labRare = 100 - fail - (lv + 4 + ([-4, -3, -1, 1, 3, 4][index] ?? 0));
  const odds =
    k === 1
      ? `普通 ${common}% · 稀有 ${rare}% · 珍贵 ${100 - common - rare}%`
      : k === 3
        ? `失败 ${fail}% · 稀有 ${labRare}% · 珍贵 ${100 - fail - labRare}%`
        : undefined;
  const info = [
    "钟点房或住 1～2 天",
    odds,
    wait + " 天后交付升级",
    odds,
    "奖金 0～" + unit * 6,
    "普通骰 +" + bonus + " 步",
    "学习效率 +" +
      lv * 20 +
      "% · 每次增加 " +
      trainingPoints(lv, 1) +
      "～" +
      trainingPoints(lv, 6) +
      " 点",
    "每次存取上限 " + 5000 * lv + " 元 · 可贷 " + 5000 * (lv + 1) + " 元",
    "泡澡后遇上命运",
    "每点保 5 天 · 每天 " + (25 + 5 * lv) + " 元",
  ][k];
  const base =
    k === 7
      ? 0
      : k === 9
        ? roll * 5 * (25 + 5 * lv)
        : k === 0
          ? 100 + roll * 50 * lv
          : k === 2
            ? 200 + roll * 100 * lv
            : k === 6
              ? 200 + roll * 80 * lv
              : businesses[k][1][lv - 1];
  const price = Math.round(
    (base * (k === 1 || k === 3 ? 30 + 20 * roll : 100)) / 100,
  );
  return {
    cost,
    wait,
    unit,
    bonus,
    common,
    rare,
    labRare,
    fail,
    odds,
    price,
    info:
      (odds && !die ? "平均概率 · " : "") +
      info +
      (cost && !die ? ` · 每单成本 ${unitCost}～${unitCost * 6} 元` : ""),
  };
}
export function serviceFee(t, die = 0, coupon = false) {
  if (!t.lv) return 0;
  const amount = Math.round(
    (service(t.kind, t.lv, die).price * (t.servicePct ?? 100)) / 100,
  );
  return coupon ? Math.floor(amount / 2) : amount;
}
export function feeRange(t, coupon = false) {
  const min = serviceFee(t, 1, coupon),
    max = serviceFee(t, 6, coupon);
  return min === max ? String(min) : min + "～" + max;
}
export const decorRate = (t) =>
  t.lv && t.renovation
    ? (10 * t.renovation.level * t.renovation.die) / t.lv
    : 0;
export const decorPercent = (t) => Number(decorRate(t).toFixed(1)) + "%";
export const levels = [
  "空地",
  "平房",
  "小洋楼",
  "花园别墅",
  "高级公寓",
  "摩天住宅",
];

const types = {
  blank: "步道",
  bank: "银行",
  fate: "命运",
  park: "公园",
  plaza: "广场",
  school: "晴港夜校",
  charge: "充电站",
  fork: "岔路",
  start: "起点",
};
// Roads meet only at the four gates. Coordinates describe scenery, not adjacency.
export const world = { width: 36, height: 28 };
export const offices = {
  hospital: facilities.hospital.name,
  police: facilities.police.name,
  shop: "道具商城",
  bank: "港口银行",
  market: "工厂交易所",
  stock: "证券交易所",
  insurance: "海湾保险",
};

// Both maps keep parcel numbers and double entrances stable. Never switch a server
// room's geometry globally: the active bindings below are for the renderer only.
function buildCity(maple, rebuilt = false) {
  const districts = ["中央商务区", "滨海旅游区", "老城生活区", "科技开发区"];
  const streets = [
    [
      "金融大道",
      "中央街",
      "国际广场",
      "星光大道",
      "商贸街",
      "国际中心",
      "金融广场",
    ],
    [
      "滨海大道",
      "渔人码头",
      "灯塔路",
      "棕榈湾",
      "度假村",
      "黄金海岸",
      "欢乐岛",
    ],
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
  const leisurePlot = streets.length;
  streets.push({
    name: "海湾乐园用地",
    d: 3,
    big: true,
    trait: "湖滨休闲",
    pop: 0,
    ec: 105,
    type: 0,
  });
  const tiles = [],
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
  function link(path) {
    for (let j = 1; j < path.length; j++) {
      const i = path[j - 1],
        k = path[j];
      neighbors[i].push(k);
      neighbors[k].push(i);
    }
  }
  let river;
  if (rebuilt) river = riverLayout({ tiles, streets, districts, roads, add });
  else {
    gates.forEach(([x, y, d], i) =>
      add(x, y, d, null, 0, i ? "fork" : "start"),
    );

    // Offsets from the north-west gate to each road's midpoint.
    // Landmarks get a wider footprint between a square and a park.
    const shore = [
      [-0.04, -1.35],
      [-0.92, -2.85],
      [-1.65, -4.54],
      [-1.28, -6.42],
      [0.46, -7.1],
      [2, -7.1],
      ...Array.from({ length: 5 }, (_, j) => [3 + j, -7.1]),
    ];
    const west = [
      [-1.15, -0.24],
      [-2.3, -0.67],
      [-3.45, -1.1],
      [-4.6, -1.5],
      [-5.8, -1.75],
      [-7.58, -1.75],
      [-9.2, -1.75],
      ...Array.from({ length: 5 }, (_, j) => [-9.55, -0.58 + 1.395 * j]),
    ];
    const bridge = Array.from({ length: 5 }, (_, j) => [
      (16 * (j + 1)) / 11,
      -0.48 * Math.sin(((j + 1) * 2 * Math.PI) / 11),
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
        ],
        [
          ...street(2, 4),
          "park",
          [s + (d === 1 ? 5 : 6)],
          "plaza",
          ...street(3, 4),
          ...(east !== south ? [] : ["fate"]),
        ],
        [...street(4, 4), east ? "park" : "fate"],
      ][kind];
      const points = [shore, west, bridge][kind];
      return layout.map((entry, i) => {
        let [dx, dy] = points[i];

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
          dyLot = -1.31 * sy;
        } else if (kind === 0) {
          if (i < 3) {
            dxLot = (i === 0 ? -1.71 : -1.49) * sx;
            dyLot = (i === 0 ? -0.41 : -0.14) * sy;
          } else dyLot = 1.04 * sy;
        } else if (kind === 1) {
          if (i < 4) dyLot = 1.25 * sy;
          else dxLot = -1.08 * sx;
        } else dyLot = -1.1 * sy;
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
    connect("北岸环路", 0, 1, 0);
    connect("东岸环路", 1, 2, 1);
    connect("南岸环路", 2, 3, 0);
    connect("西岸环路", 3, 0, 1);
    connect("北湾近道", 0, 1, 2);
    connect("南湾近道", 2, 3, 2);
    // One diagonal connection, sharing both gates. Its wide plot has two entrances.
    const promenade = [0];
    for (const side of [0, 1]) {
      for (const [j, base] of [
        "blank",
        "park",
        "blank",
        "fate",
        "blank",
        "park",
      ].entries()) {
        const n = side * 6 + j,
          x = [
            10.34, 11.25, 12.4, 13.6, 14.8, 16.15, 19.85, 21.2, 22.4, 23.6,
            24.75, 25.66,
          ][n],
          y = [
            10.23, 11.28, 12.28, 13.11, 13.72, 14, 14, 14.28, 14.89, 15.72,
            16.72, 17.77,
          ][n];
        const i = add(x, y, side ? 3 : 0, null, 0, base);
        tiles[i].name =
          (side ? "湖滨步道" : "海风步道") +
          (base === "blank" ? "" : " · " + types[base]);
        promenade.push(i);
      }
      if (!side) {
        const i = add(18, 14, 3, leisurePlot);
        tiles[i].plot = { x: 18, y: 12.69, w: 2.12, h: 1.42 };
        promenade.push(i);
      }
    }
    roads.push({ name: "海湾休闲路", path: [...promenade, 2], shortcut: true });
    for (const i of [18, 63])
      Object.assign(tiles[i], { base: "charge", name: "充电站" });
    Object.assign(tiles[52], { base: "school", name: "晴港夜校" });
    for (const [key, facility] of Object.entries(facilities))
      tiles[facility.gate].civic = key;
    for (const i of [7, 123])
      Object.assign(tiles[i], {
        office: "shop",
        base: "shop",
        name: offices.shop,
      });
    for (const [name, office] of [
      ["国际广场2号", "market"],
      ["美食街2号", "stock"],
      ["棕榈湾2号", "insurance"],
      ["中央街2号", "bank"],
      ["未来大道2号", "bank"],
    ])
      tiles.find((t) => t.name === name).office = office;
    // Preserve existing parcel IDs. Extra road positions reference the same parcel,
    // so neither the economy nor an auction can count a large site twice.
    // Append new spaces after the original lots so existing parcel IDs stay stable.
    for (const road of [roads[0], roads[2]]) {
      const mid = road.path.length / 2;
      const left = tiles[road.path[mid - 1]];
      road.path.splice(mid, 0, add(18, left.y, left.d, null, 0, "park"));
    }
    if (maple) autumnLayout({ streets, districts, tiles, roads, add });
  }
  const boardSize = tiles.length;
  const parcel = (pos) => tiles[pos].parcel;

  for (const road of roads) {
    road.path = road.path.flatMap((index, j) => {
      if (rebuilt) {
        if (typeof index === "number") return [index];
        neighbors.push([]);
        return [
          tiles.push({ x: index.x, y: index.y, parcel: index.second }) - 1,
        ];
      }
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
  // Curves use the same control points for the road, the hit area and each moving pawn.
  const edges = new Map();
  for (const { path } of roads) {
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j],
        start = tiles[a],
        end = tiles[b];
      const before = tiles[path[j - 2]] || start,
        after = tiles[path[j + 1]] || end;
      const straight = parcel(a) === parcel(b);
      const one = {},
        two = {};
      for (const axis of ["x", "y"]) {
        one[axis] =
          start[axis] +
          (straight
            ? (end[axis] - start[axis]) / 3
            : (end[axis] - before[axis]) / 6);
        two[axis] =
          end[axis] -
          (straight
            ? (end[axis] - start[axis]) / 3
            : (after[axis] - start[axis]) / 6);
      }
      edges.set(a * tiles.length + b, [one, two]);
      edges.set(b * tiles.length + a, [two, one]);
    }
  }
  function roadPoint(a, b, t) {
    const [p, q] = edges.get(a * tiles.length + b),
      u = 1 - t;
    const at = (axis) =>
      u ** 3 * tiles[a][axis] +
      3 * u * u * t * p[axis] +
      3 * u * t * t * q[axis] +
      t ** 3 * tiles[b][axis];
    return { x: at("x"), y: at("y") };
  }
  for (const road of roads) {
    road.curve = [tiles[road.path[0]]];
    for (let j = 1; j < road.path.length; j++) {
      for (let step = 1; step <= 10; step++)
        road.curve.push({
          ...roadPoint(road.path[j - 1], road.path[j], step / 10),
          parcel: parcel(road.path[j - (step < 5 ? 1 : 0)]),
        });
    }
  }

  return {
    mapId: maple ? "maple" : "bay",
    name: maple ? "枫桥" : "晴港",
    ...(river ? { ...river, ...riverPlots(roads, tiles), roadVersion: 2 } : {}),
    start: river?.start ?? (maple ? 1 : 0),
    tiles,
    roads,
    neighbors,
    streets,
    districts,
    roadPoint,
    boardSize,
    parcel,
  };
}

const bay = buildCity(false),
  maple = buildCity(true),
  river = buildCity(true, true);
export function cityFor(state) {
  return state?.mapId === "maple"
    ? state.roadVersion === 2
      ? river
      : maple
    : bay;
}
export function parcel(pos, state) {
  return state ? cityFor(state).parcel(pos) : tiles[pos].parcel;
}
export const { boardSize } = bay;
export let { tiles, roads, neighbors, streets, districts, roadPoint } = bay;
export function displayCity(state) {
  ({ tiles, roads, neighbors, streets, districts, roadPoint } = cityFor(state));
}
export function signpost(from, to) {
  for (const { name, path } of roads) {
    const a = path.indexOf(from),
      b = path.indexOf(to);
    if (a < 0 || b < 0 || Math.abs(a - b) !== 1) continue;
    let end = b;
    while (
      end > 0 &&
      end < path.length - 1 &&
      neighbors[path[end]].length === 2
    )
      end += b - a;
    return (
      name +
      " · " +
      Math.abs(end - a) +
      " 步 · " +
      (roads === river.roads ? tiles[path[end]].name : tiles[to].name)
    );
  }
  return tiles[to].name;
}
export function exits(p) {
  const { neighbors } = cityFor(p);
  if (
    (p.hotelExit != null || p.forcedTurn) &&
    p.direction != null &&
    neighbors[p.pos].includes(p.direction)
  )
    return [p.direction];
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
    delete p.hotelExit;
    delete p.forcedTurn;
    p.from = p.pos;
    p.pos = to;
    route.push(to);
  }
  p.direction = null;
  return route;
}
export function fee(t) {
  if (t.big) return serviceFee(t);
  if (t.sealed) return 0;
  const base = Math.round(
    (t.price *
      18 *
      [1, 1.5, 2, 3, 4, 5][t.lv] *
      Math.min(
        17500,
        (t.boom ? 150 : t.promo ? 130 : 100) * (t.rentPct ?? 100),
      )) /
      1000000,
  );
  return Math.round((base * (100 + decorRate(t))) / 100);
}
// One rounding rule for both the charge and its per-property attribution.
export function contributors(t, g, owner = t.owner) {
  const parts = [[t.parcel, fee(t)]];
  if (t.big || owner < 0) return parts;
  let half = 0;
  for (const a of g.board) {
    if (a.parcel === t.parcel || a.street !== t.street || a.owner !== owner)
      continue;
    const before = Math.round(half);
    half += fee(a) / 2;
    parts.push([a.parcel, Math.round(half) - before]);
  }
  return parts;
}
// Nearest by road steps. Only the first hop depends on the arrival direction.
export function closestPark(p) {
  const { neighbors, tiles } = cityFor(p);
  const seen = new Set([p.pos]),
    queue = [...exits(p)];
  for (const i of queue) {
    if (seen.has(i)) continue;
    if (tiles[i].base === "park") return i;
    seen.add(i);
    for (const j of neighbors[i]) if (!seen.has(j)) queue.push(j);
  }
}
export function rent(t, g) {
  if (t.owner === -1) return 0;
  return contributors(t, g).reduce((total, [, v]) => total + v, 0);
}
export function upgrade(t) {
  return t.owner >= 0 && !t.sealed && !t.queued && t.lv < 5;
}
export const baseCost = (t) =>
  t.big ? 2100 * Math.max(1, t.lv) : 900 + t.lv * 300;
export const cost = (t) =>
  Math.round((baseCost(t) * (t.buildPct ?? 100)) / 100);
export const canImprove = (g, t) =>
  upgrade(t) && t.changed !== g.round && !g.auctions[t.parcel];
export function improve(g, t) {
  t.changed = g.round;
  if (!t.big)
    for (const p of g.players)
      if (p.serial?.id === "S16" && p.serial.day < g.round)
        p.serial.flag = true;
  t.lv++;
  if (g.policy?.id === "material_shortage") t.buildPct = 115;
  t.built = g.round;
}
export function damage(g, t, outcome = {}) {
  if (take(g.players[t.owner], "property_insurance")) {
    outcome.protectedLot = true;
    return t.name + " · 用掉一份地产保单，建筑没有降级";
  }
  t.lv--;
  if (!t.lv && t.big) setKind(g, t, -1);
  if (!t.lv) delete t.renovation;
  if (!t.lv && g.policy?.id === "material_shortage") t.buildPct = 100;
  return t.name + " 降至 " + t.lv + " 级";
}
export function policyPrices(g) {
  for (const t of g.board) {
    if (!t.price) continue;
    if (t.renovation?.until < g.round || !t.lv) delete t.renovation;
    const w = g.policy;
    t.buildPct = w?.type === "build" && (t.lv || w.pct < 0) ? 100 + w.pct : 100;
    const local = w?.district === t.d ? w : null;
    t.servicePct = local?.type === "shop" ? 100 + local.pct : 100;
    if (t.big) continue;
    t.rentPct = local?.type === "rent" ? 100 + local.pct : 100;
    const st = g.streets[t.street];
    const promo = st.promo?.[t.owner];
    t.promo = !!(promo && promo.start <= g.round && promo.end >= g.round);
    t.sealed = st.closed >= g.round;
    t.boom = st.raise?.[t.owner] >= g.round;
    t.normal ??= t.price;
    t.price = st.sale >= g.round ? Math.round(t.normal / 2) : t.normal;
  }
}
export const salePrice = (g, t) =>
  g.auctions[t.parcel]?.price ?? t.ask ?? t.price;
export const visibleOwner = (g, t) =>
  t.owner >= 0 ? t.owner : (g.auctions[t.parcel]?.members[0] ?? -1);

export function record(g, p, text, summary) {
  p.effect = text;
  p.notes.push(text);
  g.live.unshift(summary ?? `${p.name}的记录 · ${text}`);
}
const feeNames = [
  "住宿费",
  "购物款",
  "施工费",
  "研发费",
  "游乐园门票",
  "餐费",
  "培训费",
  "手续费",
  "浴资",
  "保费",
];
function payOwner(g, p, t, amount, label, parts = [[t.parcel, amount]]) {
  const total = parts.reduce((v, [, share]) => v + share, 0);
  let running = 0;
  for (const [site, share] of parts) {
    const prev = Math.round((running * amount) / total);
    running += share;
    const value = Math.round((running * amount) / total) - prev;
    if (!value) continue;
    const h = (g.board[site].history ??= {});
    h.receipts = (h.receipts || 0) + 1;
    h.income = (h.income || 0) + value;
    h.last = g.round;
  }
  const owner = g.players[t.owner];
  post(g, p, -amount, 0, t.name + " · 支付" + label, "地产");
  post(g, owner, 0, amount, t.name + " · 收到" + p.name + "的" + label, "地产");
  owner.notes.push(
    `${p.name} 在${t.name}付了 ${amount} 元${label}，钱已存入你的银行账户。`,
  );
  if (!t.big) {
    (p.rents ??= []).push({ day: g.round, id: t.owner });
    p.rents = p.rents.slice(-4);
    const s = owner.serial;
    if (s?.id === "S07" && s.street === t.street && s.day < g.round)
      s.flag = true;
  }
  g.payments.push({
    bankAfter: owner.bank,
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
const buildSites = (g, p) =>
  g.board.filter((a) => !a.big && a.owner === p.id && canImprove(g, a));
function reportJob(g, p, text, site = null) {
  if (p.workReport?.day !== g.round) p.workReport = { day: g.round, lines: [] };
  p.workReport.lines.push(text);
  (p.workReport.targets ??= []).push(site);
  record(g, p, text);
}
const homes = (g, p) =>
  g.board.filter((a) => !a.big && a.lv > 0 && a.owner === p.id);
export const hasContract = (g, p) =>
  !!(homes(g, p).length || buildSites(g, p).length);
const waitingText =
  "今天没有可以升级的普通住宅或空地。建筑公司会保留订单，每天早上再看一次，不会重复收费。";
export function deliver(g, p) {
  if (p.project != null) {
    delete p.project;
    (p.jobs ??= []).push(g.round);
  }
  while (p.jobs?.some((day) => day <= g.round)) {
    const t = choose(buildSites(g, p));
    if (!t) {
      // Explain the delay once, then keep the outstanding job in the HUD.
      if (
        p.jobs.includes(g.round) &&
        !(
          p.workReport?.day === g.round &&
          p.workReport.lines.includes(waitingText)
        )
      )
        reportJob(g, p, waitingText);
      return;
    }
    p.jobs.splice(
      p.jobs.findIndex((day) => day <= g.round),
      1,
    );
    improve(g, t);
    reportJob(
      g,
      p,
      t.lv === 1
        ? `建筑公司在${t.name}盖好了 1 级住宅，你不用再付建设费。`
        : `建筑公司把${t.name}的住宅从 ${t.lv - 1} 级升到了 ${t.lv} 级，你不用再付升级费。`,
      t.parcel,
    );
  }
}
function visit(g, p, t) {
  const k = t.kind,
    owner = g.players[t.owner],
    self = p === owner;
  if (
    k === 7 ||
    (self && (k === 0 || k === 9)) ||
    (k === 8 && p.fate?.key === "fate/" + g.round + "/" + p.id)
  )
    return;
  let pressure = 0;
  const graduate = k === 6 && graduated(p);
  const die =
    serviceDiceNames[k] && !graduate && (k !== 2 || hasContract(g, p))
      ? 1 + random(6)
      : 0;
  const { cost, bonus, unit, wait, common, rare, labRare, fail, odds } =
    service(k, t.lv, die);
  const home = k === 2 && die > 0 && die <= 4 ? choose(homes(g, p)) : null;
  const noOrder = k === 2 && (die <= 4 ? !home : !buildSites(g, p).length);
  // Freeze the illustration with the transaction, before any upgrade or reconnect.
  const dish = k === 5 ? menuDish(t.lv, die) : undefined;
  const hotelScene = k === 0 ? (random(2) ? "room" : "lobby") : undefined;
  let prizeCard;
  function outcome(headline, result, payment, extra = "", paid = 0) {
    const text = [
      die ? `${serviceDiceNames[k]} ${die} 点。` : "",
      dish,
      result,
      payment,
    ]
      .filter(Boolean)
      .join("　");
    const seq = (p.serviceNotice?.seq ?? 0) + 1;
    const key = "visit/" + g.round + "/" + t.parcel + "/" + seq;
    if (p.roll && !p.auto) p.landingReceipt = key;
    p.serviceNotice = {
      site: t.parcel,
      key,
      seq,
      day: g.round,
      level: t.lv,
      dish,
      hotelScene,
      die,
      paid,
      pressure,
      cost: noOrder ? 0 : cost,
      title: businesses[k][0],
      target: home?.parcel,
      rewardSeq: prizeCard ? p.cardFX.at(-1).seq : undefined,
      items: prizeCard ? [prizeCard.id] : [],
      odds,
      name: t.name,
      kind: k,
      headline,
      result,
      payment,
      extra,
      text,
    };
    const name = `${t.name}的${businesses[k][0]}`;
    record(
      g,
      p,
      `${name} · ${text}`,
      paid
        ? `${p.name}在${name}付给${owner.name} ${paid} 元${feeNames[k]}。`
        : `${p.name}停在了${name}。`,
    );
    // Keep the controls short. The full receipt stays in the personal log.
    p.effect = prizeCard
      ? ["普通", "稀有", "珍贵"][prizeCard.tier] + " · " + result
      : k === 3
        ? result
        : headline;
  }
  if (graduate)
    return outcome(
      "博士毕业了",
      "你已经取得最高学历，不用再上课。",
      "未收培训费。",
    );
  if (noOrder)
    return outcome(
      "建筑公司没有接单",
      !die
        ? "你还没有普通住宅或普通地皮。"
        : die <= 4
          ? "抽到了精装，但你没有建好的普通住宅。"
          : "抽到了升级，但你没有能升级的普通住宅或地皮。",
      "没有收施工费，也没有使用消费券。",
    );
  const coupon = !self && take(p, "consumption_coupon");
  const price = self ? 0 : serviceFee(t, die, coupon);
  if (price) payOwner(g, p, t, price, feeNames[k]);
  operatingDebit(g, owner, cost, t.name + " · 经营成本");
  if (!(self && k === 4)) pressure = competition(g, t, die);
  if (pressure) {
    operatingDebit(g, owner, pressure, t.name + " · 竞争成本");
    owner.notes.push(
      t.name + " · 竞争成本 −" + pressure + " 元，已从存款中扣除。",
    );
  }
  let headline,
    result,
    extra = "",
    prize = 0;
  if (k === 0) {
    const nights = Math.floor((die - 1) / 2);
    headline = nights ? `入住酒店 ${nights} 天` : "钟点房 · 短暂休息";
    result = `明天（第 ${g.round + 1} 天）照常移动。`;
    if (nights) {
      p.hotelDay = g.round + 1;
      p.hotelSite = t.parcel;
      p.stay = {
        type: "hotel",
        gate: p.pos,
        from: p.from,
        direction: p.direction,
        entered: g.round,
        until: g.round + nights + 1,
      };
      result = `从明天起住 ${nights} 天，期间不能移动。第 ${p.stay.until} 天从酒店门口出发。`;
      extra = "住店期间仍能收租、交易股票和使用非移动道具。";
    }
    extra = "1～2 点开钟点房，3～4 点住 1 天，5～6 点住 2 天。" + extra;
  } else if (k === 1 || k === 3) {
    const tier = k === 1 ? rarity(common, rare) : rarity(fail, labRare);
    if (k === 3 && !tier) {
      headline = "研究所公布了实验结果";
      result = "研发失败，未获得道具。";
      if (self) result = "研发失败了，这次没有获得道具。";
    } else {
      const card = drawCard(p, tier);
      headline = k === 1 ? "你领到了一件道具" : "研发成功了";
      result = `${card.name} ×1`;
      prizeCard = card;
    }
  } else if (k === 2 && die <= 4) {
    const old = home.renovation;
    const strong = old?.until >= g.round && old.level * old.die > t.lv * die;
    home.renovation = {
      ...(strong ? old : { level: t.lv, die }),
      until: g.round + 59,
    };
    headline = "精装完工 · " + home.name;
    result = `本栋租金 +${decorPercent(home)}，有效至第 ${g.round + 59} 天。`;
    extra =
      (strong ? "保留原来的高档装修，期限已刷新。" : "") +
      "住宅等级变化时，租金加成也会调整。";
  } else if (k === 2) {
    (p.jobs ??= []).push(g.round + wait);
    headline = "施工队已接单";
    result = `第 ${g.round + wait} 天，施工队会从你的普通住宅和空地中随机挑一处升 1 级。你不用再付升级费。`;
    extra =
      "如果那天没有能升级的住宅或空地，订单会保留。等有地可建时，施工队会自动开工。";
  } else if (k === 4) {
    prize = self ? 0 : random(7) * unit;
    operatingDebit(g, owner, prize, "游乐园发放奖金");
    post(g, p, prize, 0, "游乐园奖金", "地产");
    headline = self
      ? "欢迎回到自家游乐园"
      : prize
        ? "你的门票中奖了"
        : "这次没中奖";
    result = self
      ? "业主不能参加抽奖。"
      : prize
        ? `你领到了 ${prize} 元奖金。扣掉门票后，你的现金${price === prize ? "没有变化" : (price > prize ? "少了 " : "多了 ") + Math.abs(price - prize) + " 元"}。`
        : "门票已经用过了，这次没有奖金。";
  } else if (k === 8) {
    headline = "大澡堂 · 泡个热水澡";
    result = "擦干头发，看看今天遇到了什么事。";
  } else if (k === 9) {
    addCoverage(g, p, die * 5, owner);
    headline = "私人保险公司 · " + t.lv + " 级";
    result =
      "投保 " +
      die * 5 +
      " 天，第 " +
      (p.cover - die * 5 + 1) +
      "～" +
      p.cover +
      " 天由" +
      owner.name +
      "负责赔付。";
  } else if (k === 6) {
    const points = trainingPoints(t.lv, die);
    p.study = addStudy(p, points);
    headline = "培训结束 · 学习进度 +" + points + " 点";
    result = "已累计 " + p.study + " 点。去夜校就能参加升学考试。";
  } else if (k === 5) {
    p.bonus += bonus;
    headline = dish;
    result = `下次掷普通骰子，多走 ${bonus} 步。`;
    extra = "先用遥控骰不会消耗这次奖励。";
  }
  const payment = self
    ? cost
      ? `你是业主，免付服务费。经营成本 ${cost} 元已从你的存款中扣除。`
      : "你是这里的业主，不用付费。"
    : `${coupon ? `消费券省了 ${serviceFee(t, die) - price} 元。` : ""}已付 ${price} 元${feeNames[k]}，现金转入「${owner.name}」的存款账户。`;
  if (cost || k === 4 || pressure) {
    const net = price - prize - cost - pressure;
    const ledger =
      (pressure ? "竞争成本 −" + pressure + " 元。" : "") +
      `${cost ? `经营成本为 ${cost} 元` : prize ? `发放奖金 ${prize} 元` : "本次结算"}，你的存款${net === 0 ? "没有变化" : (net > 0 ? "增加了 " : "减少了 ") + Math.abs(net) + " 元"}。`;
    if (!self) owner.notes.push(t.name + " · " + ledger);
    if (price) g.payments.at(-1).ledger = ledger;
  }
  outcome(
    headline,
    result,
    payment + (self && pressure ? "竞争成本 −" + pressure + " 元。" : ""),
    extra,
    price,
  );
  return k === 8;
}
export function land(g, p) {
  const t = g.board[parcel(p.pos, p)];
  if (t.price) {
    if (t.owner < 0) return;
    if (t.big) {
      // Capture the level on arrival. Construction is a later, separate action.
      if (t.lv) return visit(g, p, t);
      return;
    }
    if (t.owner === p.id) return;
    const amount = rent(t, g);
    if (!amount) return record(g, p, "这里已被查封，你不用交过路费。");
    p.rentDue = { amount, parts: contributors(t, g), end: p.landedAt + 8500 };
    if (!p.cards[cards.free_pass]) resolveRent(g, p, false);
  } else if (t.base === "park") {
    post(g, p, 450, 0, "公园补贴");
    record(g, p, "公园 +450");
  }
}
export function resolveRent(g, p, use) {
  const due = p.rentDue;
  if (!due) return false;
  const t = g.board[parcel(p.pos, p)];
  p.rentDue = null;
  const free = use && take(p, "free_pass"),
    reduced = !free && take(p, "half_rent");
  const amount = free ? 0 : reduced ? discount(due.amount) : due.amount;
  const bankAfter = g.players[t.owner].bank + amount,
    after = p.cash - amount;
  p.rentSlip = {
    key: "rent/" + g.round + "/" + p.id,
    day: g.round,
    owner: t.owner,
    site: t.parcel,
    parts: due.parts,
    total: due.amount,
    amount,
    before: p.cash,
    after,
    bankAfter,
    bankBefore: bankAfter - amount,
    card: free ? "免租券" : reduced ? "减租券" : "",
    large: amount >= 1500 || (p.cash >= 0 && after < 0),
    atBank: t.office === "bank",
  };
  if (free) record(g, p, "你用免租券省下了过路费 " + due.amount + " 元。");
  else {
    if (amount) payOwner(g, p, t, amount, "过路费", due.parts);
    record(
      g,
      p,
      (reduced ? `减租券帮你省下了 ${due.amount - amount} 元。` : "") +
        (amount
          ? `你向${g.players[t.owner].name}支付了 ${amount} 元过路费，已从现金中扣除。`
          : "这次不用交过路费。"),
    );
  }
  return true;
}

// Price the common expensive stops, not a hypothetical worst-case route.
export function cashReserve(g, p) {
  const fees = g.board
    .filter(
      (t) => t.price && t.owner >= 0 && t.owner !== p.id && (!t.big || t.lv),
    )
    .map((t) => (t.big ? serviceFee(t) : rent(t, g)))
    .filter((v) => v > 0)
    .sort((a, b) => a - b);
  return Math.max(
    5000,
    1000 * Math.ceil((fees[Math.ceil(0.75 * fees.length) - 1] || 0) / 500),
  );
}
