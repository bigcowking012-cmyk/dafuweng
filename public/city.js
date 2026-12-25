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
  fork: "岔路",
  start: "起点",
};
export const tiles = [];
function add(x, y, street, number, special) {
  const s = streets[street];
  const price = s
    ? s.big
      ? 2300 + 100 * s.d
      : [1150, 950, 700, 800][s.d] + (street % 5) * 60 + number * 30
    : 0;
  const name = s ? s.name + (s.big ? "" : number + "号") : types[special];
  tiles.push({
    x,
    y,
    name,
    street,
    number,
    base: price || special,
    price,
    big: !!s?.big,
    d: s?.d ?? (y > 7 ? 2 : 0) + (x > 9 ? 1 : 0),
    owner: -1,
    lv: 0,
    kind: -1,
  });
}
// Four rows of junctions. An edge groups four homes under a single street id.
add(6, 5, null, 0, "start");
for (let y = 0; y < 4; y++)
  for (let x = 0; x < 4; x++) {
    if (x === 1 && y === 1) continue;
    add(x * 6, y * 5, null, 0, x % 3 === 0 && y % 3 === 0 ? "gift" : "fork");
  }
const horizontal = [
  [0, 1, 7],
  [2, 8, 9],
  [14, 15, 21],
  [16, 22, 23],
];
const plazas = [
  [5, null, 12],
  [6, 13, null],
  [null, 19, 26],
  [20, null, 27],
];
for (let row = 0; row < 4; row++)
  for (let col = 0; col < 3; col++) {
    let n = 0;
    for (let i = 1; i <= 5; i++) {
      const extra = i === (col === 1 ? 3 : col === 0 ? 1 : 5);
      add(
        col * 6 + i,
        row * 5,
        extra ? plazas[row][col] : horizontal[row][col],
        extra ? 0 : ++n,
        "card",
      );
    }
  }
const vertical = [
  [3, 4, 10, 11],
  [null, null, null, null],
  [17, 18, 24, 25],
];
for (let row = 0; row < 3; row++)
  for (let col = 0; col < 4; col++)
    for (let i = 1; i <= 4; i++)
      add(
        col * 6,
        row * 5 + i,
        vertical[row][col],
        i,
        ["card", "park", "bank", "gift"][(i + col) % 4],
      );
export const neighbors = tiles.map((a) =>
  tiles.flatMap((b, i) =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1 ? [i] : [],
  ),
);
export function exits(p) {
  const roads = neighbors[p.pos].filter((i) => i !== p.from);
  return roads.length ? roads : neighbors[p.pos];
}
export function arrow(i, j) {
  const a = tiles[i],
    b = tiles[j];
  return b.x > a.x ? "→" : b.x < a.x ? "←" : b.y > a.y ? "↓" : "↑";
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
    ? Math.round(businesses[t.kind][1] * (0.7 + 0.3 * t.lv))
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
export const cost = (t) => (t.big ? 700 * t.lv : 300 + t.lv * 100);
export function record(g, p, text) {
  p.effect = text;
  p.notes.push(text);
  g.live.unshift(p.name + " · " + text);
}
function grant(p, i, qty = 1) {
  p.cards[i] += qty;
  return powers[i] + " ×" + qty;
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
  p.cash -= price;
  if (owner !== p) {
    owner.cash += price;
    owner.notes.push(businesses[k][0] + " 收入 +" + price);
  }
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
  const t = g.board[p.pos];
  if (t.price) {
    if (t.owner < 0) return;
    if (t.big) return visit(g, p, t);
    if (t.owner === p.id) return;
    let amount = rent(t, g);
    const reduced = p.cards[2] > 0;
    if (reduced) {
      p.cards[2]--;
      amount = Math.floor(amount / 2);
    }
    const owner = g.players[t.owner];
    p.cash -= amount;
    owner.cash += amount;
    owner.notes.push(t.name + " 收租 +" + amount);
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
