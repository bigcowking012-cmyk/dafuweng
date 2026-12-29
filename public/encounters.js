import { reserved, loseVehicle } from "./gear.js";
import { post } from "./ledger.js";
import { enqueue, candidates, valueOfLot } from "./auction.js";
import {
  cards,
  deck,
  choose,
  rarity,
  take,
  give,
  drawCard,
  fates,
} from "./deck.js";
import {
  record,
  canImprove,
  improve,
  damage,
  neighbors,
  tiles,
} from "./city.js";
import { assets, held } from "./economy.js";
import { pairs, offer, clearLot } from "./exchange.js";
import { admit, resting } from "./stays.js";
import { tell } from "./stories.js";
import { news } from "./story-data.js";

const accidents = {
  fall: ["意外摔伤", 300],
  crash: ["交通事故", 800],
  mine: ["地雷", 800],
  bomb: ["炸弹致伤", 600],
};
export function hurt(g, p, type, id, source = "road") {
  if (!accidents[type] || p.injuries.includes(id)) return;
  p.injuries.push(id);
  const [name, normal] = accidents[type];
  const value = source === "city" ? (type === "fall" ? 1000 : 2000) : normal;
  const blocked = take(p, "shield");
  const covered = p.cover >= g.round;
  let result = "护身盾挡下" + name + " · 净损失 0";
  if (source === "fate") p.hurtDay = g.round;
  if (!blocked) {
    p.accident = { id, covered, value, source };
    if (source === "fate")
      result = admit(g, p, "hospital", type === "fall" ? 1 : 2) + " · 免费";
    else {
      post(g, p, -value, 0, name);
      result = name + " · 现金 −" + value;
    }
    if (covered) {
      post(g, p, 0, value, "保险赔付 · " + name);
      g.insurance.claims += value;
      result +=
        " · 赔付入存款 +" + value + (source === "fate" ? "" : " · 净损失 0");
    } else if (source === "fate") result += " · 未投保";
  }
  if (!blocked && p.vehicle && ["mine", "crash"].includes(type)) {
    result += " · " + loseVehicle(g, p);
    if (source === "road") p.wreck = { day: g.round, result };
  }
  if (source === "road") record(g, p, result);
  return { blocked, covered: covered && !blocked, result };
}
export function insureFree(g, p) {
  p.cover = Math.max(p.cover, g.round - 1) + 10;
  return "保障延至第 " + p.cover + " 天";
}
export function openBox(g, p, pos) {
  const i = g.boxes.indexOf(pos);
  if (i < 0) return false;
  g.boxes.splice(i, 1);
  const id = g.drops?.[pos]?.card;
  if (g.drops?.[pos]?.until && g.airdrop) {
    g.airdrop.items = g.airdrop.items.filter((x) => x.pos !== pos);
    if (!g.airdrop.items.length) delete g.airdrop;
  }
  const drop = g.drops?.[pos] || { card: null };
  if (g.drops) delete g.drops[pos];
  const card = id ? deck[cards[id]] : drawCard(p);
  if (id) give(p, card.index);
  p.reward = {
    day: g.round,
    kind: card.index,
    pos,
    hidden: !id,
    seq: p.cardFX.at(-1).seq,
  };
  // A visual receipt never restores a collectible to the authoritative board.
  const pickups = (g.pickups ??= []);
  pickups.push({
    id: (g.pickupSerial = (g.pickupSerial || 0) + 1),
    day: g.round,
    who: p.id,
    pos,
    drop,
    seq: p.reward.seq,
    step: p.remaining ? p.route.length : null,
  });
  if (pickups.length > 24) pickups.shift();
  record(g, p, (id ? "捡到" : "打开神秘礼包 · ") + card.name + " +1");
  return true;
}

function nearby(g, start) {
  let layer = [start];
  const seen = new Set(layer);
  for (let i = 0; i <= 3; i++) {
    const hazards = layer.filter((k) => g.traps[k]);
    if (hazards.length) return hazards;
    layer = [...new Set(layer.flatMap((k) => neighbors[k]))].filter(
      (k) => !seen.has(k),
    );
    layer.forEach((k) => seen.add(k));
  }
  return [];
}
const ratio = (n, percent, cap) =>
  Math.min(cap, Math.floor((Math.max(0, n) * percent) / 100));
const stops = new Set([
  "port_trespass",
  "forged_permit",
  "smuggling_arrest",
  "fall",
  "crash",
]);
const lotFates = [
  "city_expropriation",
  "citywide_expropriation",
  "forced_auction",
  "vacant_land_auction",
];
function effects(g, p, key, info, now) {
  const day = g.round,
    own = g.board.filter((t) => t.owner === p.id && clearLot(g, t));
  const homes = own.filter((t) => !t.big),
    shops = own.filter((t) => t.big && t.lv);
  const can = (t) => canImprove(g, t);
  const selected = (list, action) =>
    list.length && (() => action(choose(list)));
  function upgrade(t) {
    info.siteName = t.name;
    improve(g, t);
    return t.name + " · 免费 " + (t.lv - 1) + " → " + t.lv + " 级";
  }
  const other = g.players.filter((q) => q !== p);
  const heldCards = p.cards.flatMap((n, i) =>
    Array(
      Math.max(
        0,
        n -
          reserved(p, deck[i].id) -
          Number(
            p.reward?.day === day &&
              p.reward.pos === p.pos &&
              p.reward.kind === i,
          ),
      ),
    ).fill(i),
  );
  const investment = assets(g).reduce(
    (s, [i, f]) => s + (p.hold[i] || 0) * f.price,
    0,
  );
  const tax = ratio(p.cash, 3, 900),
    charge = ratio(p.bank, 2, 600),
    award = ratio(investment, 3, 900);
  const loss = Math.min(p.bank, award);
  const save = Math.min(ratio(p.cash, 20, 2000), p.cash - 500);
  const withdraw =
    p.cash >= 0 ? Math.min(1500 - p.cash, ratio(p.bank, 20, 2000)) : 0;
  const together = [...new Set(homes.filter(can).map((t) => t.street))].filter(
    (i) =>
      g.board.some(
        (t) => t.street === i && t.owner !== p.id && can(t) && clearLot(g, t),
      ),
  );
  const promo = [...new Set(homes.map((t) => t.street))].filter(
    (i) =>
      Math.max(
        g.streets[i].raise?.[p.id] || 0,
        g.streets[i].promo?.[p.id]?.end || 0,
      ) <
      day + 3,
  );
  const tradable = g.stocks
    .map((_, i) => "s" + i)
    .filter((k) => held(g, k) < 20);
  const dup = deck.filter(
    (c) => heldCards.filter((i) => i === c.index).length > 1,
  );
  const candidatesSwap = pairs(g, p);
  const week = Math.ceil(day / 7);
  const auctionPool = candidates(g).filter((t) => clearLot(g, t));
  const affordable = (t) =>
    g.players.some((q) => q.id !== t.owner && q.cash >= valueOfLot(t));
  const lots = {
    city_expropriation: auctionPool,
    citywide_expropriation:
      new Set(auctionPool.map((t) => t.owner)).size > 1 ? auctionPool : [],
    forced_auction: auctionPool.filter(affordable),
    vacant_land_auction: g.board.filter(
      (t) =>
        t.owner === -1 && !t.lv && !t.ask && clearLot(g, t) && affordable(t),
    ),
  };
  const injury = (type) => {
    const { blocked, covered, result } = hurt(g, p, type, key, "fate");
    Object.assign(info, { blocked, covered });
    return result;
  };
  const transfer =
    (cash, bank = 0) =>
    () => {
      post(
        g,
        p,
        cash,
        bank,
        "命运 · " + info.name,
        cash === -bank ? "转账" : "其他",
      );
      return [
        ["现金", cash],
        ["存款", bank],
      ]
        .filter(([, n]) => n)
        .map(([k, n]) => k + (n > 0 ? " +" : " −") + Math.abs(n))
        .join(" · ");
    };
  const grant = (id) => () => give(p, cards[id]) + " +1";
  const pool = {
    found_cash: transfer(500),
    bonus: transfer(800),
    tax_refund: transfer(1200),
    inheritance: transfer(1800),
    jackpot: transfer(3000),
    deposit_bonus: charge && transfer(0, charge),
    bank_fee: charge && transfer(0, -charge),
    investment_subsidy: award && transfer(0, award),
    investment_loss: loss > 0 && transfer(0, -loss),
    renovation: selected(homes.filter(can), upgrade),
    business_renovation: selected(shops.filter(can), upgrade),
    rare_card: () => drawCard(p, 1).name + " +1",
    insurance_gift: () => insureFree(g, p),
    travel_bonus:
      !p.ride &&
      (() => {
        p.bonus += 2;
        p.ride = true;
        return "下次普通骰 +2 步";
      }),
    fine: transfer(-500),
    repair: transfer(-600),
    dinner: transfer(-Math.min(800, 300 + other.length * 100)),
    cash_tax: tax && transfer(-tax),
    property_damage: selected(
      homes.filter((t) => t.lv),
      (t) => damage(g, t, info),
    ),
    equipment_damage: selected(
      shops.filter((t) => t.lv >= 2),
      (t) => damage(g, t, info),
    ),
    lost_card: selected(heldCards, (i) => {
      take(p, deck[i].id);
      return deck[i].name + " −1";
    }),
    fall: () => injury("fall"),
    crash: () => injury("crash"),
    traffic_delay:
      !p.slow &&
      (() => {
        p.slow = 2;
        return "下次移动 −2 步，至少 1 步";
      }),
    save_cash: save > 0 && transfer(-save, save),
    pocket_money: withdraw > 0 && transfer(withdraw, -withdraw),
    ordinary_day: () => "平安无事 · 无收支",
    found_item: () => {
      const fresh = deck.filter((c) => !c.tier && !p.cards[c.index]);
      return (
        (fresh.length ? give(p, choose(fresh).index) : drawCard(p, 0).name) +
        " +1"
      );
    },
    shopping_discount:
      g.board.some((t) => t.owner >= 0 && t.owner !== p.id && t.big && t.lv) &&
      grant("consumption_coupon"),
    lost_wallet:
      p.cash >= 2 &&
      (() =>
        transfer(-Math.min(choose([300, 600, 900]), Math.floor(p.cash / 2)))()),
    construction_gift: own.some((t) => t.lv < 5) && grant("building_coupon"),
    street_cleanup: selected(nearby(g, p.pos), (i) => {
      const name = g.traps[i] === "mine" ? "地雷" : "路障";
      delete g.traps[i];
      return tiles[tiles[i].parcel].name + " · 清除" + name;
    }),
    neighbor_gift: selected(other, (q) => {
      info.partner = q;
      const a = drawCard(p, 0),
        b = drawCard(q, 0);
      info.partnerResult = "邻里联欢 · " + b.name + " +1";
      q.notes.push(info.partnerResult);
      info.public = p.name + " 和 " + q.name + " 各得一件普通道具";
      return "与" + q.name + "同桌 · " + a.name + " +1";
    }),
    port_trespass: () => admit(g, p, "police", 1),
    forged_permit: () => admit(g, p, "police", 2),
    smuggling_arrest: () => admit(g, p, "police", 3),
    loan_relief:
      p.loan?.amount > 0 &&
      (() => {
        const n = Math.min(500, p.loan.amount);
        p.loan.amount -= n;
        if (!p.loan.amount) p.loan = null;
        return "减免 " + n + " · 尚需偿还 " + (p.loan?.amount || 0);
      }),
    hardship_aid:
      p.cash + p.bank + investment < 3000 &&
      p.aidWeek !== week &&
      (() => {
        p.aidWeek = week;
        return transfer(1200)();
      }),
    item_exchange: selected(dup, (c) => {
      const next = choose(deck.filter((a) => a.tier === c.tier && a !== c));
      take(p, c.id);
      give(p, next.index);
      return c.name + " → " + next.name;
    }),
    neighborhood_build: selected(together, (i) => {
      const sites = g.board.filter(
        (t) => t.street === i && can(t) && clearLot(g, t),
      );
      const id = choose([
        ...new Set(sites.map((t) => t.owner).filter((n) => n !== p.id)),
      ]);
      const works = (n) => upgrade(choose(sites.filter((t) => t.owner === n)));
      const a = works(p.id),
        b = works(id);
      g.players[id].notes.push("邻里共建 · " + b);
      return a + "，" + b;
    }),
    street_promotion: selected(promo, (i) => {
      const s = g.streets[i];
      (s.promo ??= {})[p.id] = { start: day + 1, end: day + 3 };
      info.street = i;
      info.streetName = s.name;
      return (
        s.name +
        " · 第" +
        (day + 1) +
        "～" +
        (day + 3) +
        "天自有住宅基础租金 +30%"
      );
    }),
    business_inspection: selected(
      shops,
      (t) => t.name + " · " + transfer(0, -200 * t.lv)(),
    ),
    stock_award: selected(tradable, (k) => {
      const f = g.stocks[Number(k.slice(1))];
      p.hold[k] = (p.hold[k] || 0) + 1;
      f.issued = Math.max(f.issued, held(g, k));
      p.stockSerial++;
      info.stock = k;
      return f.name + " +1 份（5%） · 市值 " + f.price + " · 免手续费";
    }),
    property_swap:
      candidatesSwap.length && (() => offer(g, candidatesSwap, info, now)),
    bay_postcard:
      !(p.postcard >= day) &&
      (() => {
        p.postcard = day + 5;
        return "第" + (day + 1) + "～" + p.postcard + "天停在公园额外 +350";
      }),
    ferry_notice:
      !p.nav &&
      (() => {
        p.nav = true;
        return "下次途中遇岔路可选方向";
      }),
    lighthouse_relay:
      other.length &&
      !g.relay &&
      (() => {
        g.relay = { start: day + 1, end: day + 5, visits: [] };
        return (
          "第" +
          (day + 1) +
          "～" +
          g.relay.end +
          "天，两人停在不同城区住宅，全员获得道具"
        );
      }),
  };
  if (p.stay || p.released?.day === day)
    for (const id of stops) delete pool[id];
  if (g.fateSaleDay !== day)
    for (const id of lotFates)
      if (lots[id].length)
        pool[id] = () => {
          g.fateSaleDay = day;
          return enqueue(g, id, p, lots[id]);
        };
  return pool;
}
// Fixed slots cap interrupted turns even when very few properties are owned.
export function fate(g, p, now = Date.now()) {
  const key = "fate/" + g.round + "/" + p.id;
  if (p.fate?.key === key) return;
  const info = { site: p.pos },
    pool = effects(g, p, key, info, now),
    tier = rarity(70, 25);
  if (p.vehicle && tier === 1 && Math.random() < 0.16) {
    const bike = p.vehicle.id === "ebike",
      lost = Math.random() < 0.25;
    const [title, body] = lost
      ? bike
        ? [
            "一模一样的车",
            "早市散场，棚里只剩儿童三轮车。车筐里压着纸条，「骑到家才发现钥匙没用上。」",
          ]
        : ["车跟船走了", "你下船买了份鱼丸，回来时汽车已坐上开往邻岛的渡轮。"]
      : bike
        ? ["车篮里的谢礼", "帮花店捎了一束花，回来时车篮里多了一张消费券。"]
        : [
            "临时婚车",
            "新人赶不上登记，你顺路捎了他们一程，收到一包喜糖和一个红包。",
          ];
    const result = lost
      ? loseVehicle(g, p)
      : bike
        ? "获得消费券一张"
        : "现金 +300";
    if (!lost) {
      if (bike) give(p, cards.consumption_coupon);
      else post(g, p, 300, 0, title);
    }
    const f = (p.fate = {
      key,
      vehicle: bike ? "ebike" : "car",
      id: lost ? "vehicle_loss" : "vehicle_gift",
      name: title,
      title,
      body,
      result,
      day: g.round,
      tier,
      tone: lost ? 1 : 0,
    });
    (p.journal ??= []).unshift({ ...f });
    p.journal.length = Math.min(32, p.journal.length);
    p.effect = title + " · " + result;
    p.notes.push("命运 · " + p.effect);
    p.lastFate = p.pos;
    return;
  }
  const list = fates.filter((e) => e.tier === tier),
    direct = choose(list);
  const event = pool[direct.id]
    ? direct
    : choose(list.filter((e) => pool[e.id] && !stops.has(e.id)));
  info.name = event.name;
  const cashBefore = p.cash;
  let result = pool[event.id]();
  if (event.id === "cash_tax")
    result += " · 按现金 " + cashBefore + " 的 3%，上限 900";
  if (event.id === "shopping_discount")
    result += " · 抵商业服务费，商城购物除外";
  if (event.id === "rare_card")
    result += " · " + deck[p.cardFX.at(-1).index].description;
  const f = (p.fate = {
    ...event,
    key,
    day: g.round,
    result,
    blocked: info.blocked,
    covered: info.covered,
    protectedLot: info.protectedLot,
  });
  const story = tell(g, p, f, info);
  f.name = story.title;
  f.body = story.body;
  f.story = story.story;
  f.part = story.part;
  p.notes.push("命运 · " + f.name + " · " + result);
  p.effect = f.name + " · " + result;
  if (
    [
      "neighbor_gift",
      "neighborhood_build",
      "street_cleanup",
      "lighthouse_relay",
      "property_swap",
      ...lotFates,
    ].includes(f.id)
  )
    g.live.unshift(info.public || p.name + " · " + event.name + " · " + result);
}
export function progress(g, p, t) {
  if (g.round <= p.postcard && t.base === "park") {
    delete p.postcard;
    post(g, p, 350, 0, "海湾明信片");
    record(g, p, "公园盖章成功 · 现金额外 +350");
  }
  const r = g.relay;
  if (!r || r.start > g.round || g.round > r.end || !t.price || t.big) return;
  if (!r.visits.some((v) => v.id === p.id && v.d === t.d))
    r.visits.push({ id: p.id, d: t.d });
  if (r.visits.some((v) => v.id !== p.id && v.d !== t.d)) {
    for (const q of g.players)
      q.notes.push("灯塔亮了 · " + drawCard(q, 0).name + " +1");
    g.live.unshift("点亮灯塔 · 接力成功，全员各获一件普通道具");
    delete g.relay;
  }
}

export function cityEncounter(g) {
  if (g.checked === g.round) return;
  g.checked = g.round;
  if (Math.random() >= 0.03) return;
  const p = choose(
    g.players.filter((q) => !q.stay && !resting(g, q) && q.hurtDay !== g.round),
  );
  if (!p) return;
  const tone = rarity(40, 40);
  const buildings = g.board.filter((t) => t.owner === p.id && t.lv > 0);
  const ids = [
    ["civic_award", "neighborhood_gift", "bank_draw", "transit_gift"],
    [
      "fall",
      "crash",
      "lost_wallet",
      ...(buildings.length ? ["property_service"] : []),
    ],
    [
      ...(p.cash > 0 ? ["cash_to_bank"] : []),
      ...(p.bank > 0 ? ["bank_to_cash"] : []),
    ],
  ][tone];
  const id = choose(ids);
  if (!id) return;
  const n = news[id],
    key = "city/" + g.round + "/" + p.id;
  let blocked = false,
    covered = false,
    lot = "",
    result = "";
  function money(c, b) {
    post(g, p, c, b, n.title, c === -b ? "转账" : "其他");
    return [
      c && "现金 " + (c > 0 ? "+" : "") + c,
      b && "存款 " + (b > 0 ? "+" : "") + b,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  switch (id) {
    case "civic_award":
      result = money(2000, 0);
      break;
    case "neighborhood_gift":
      result = drawCard(p, 1).name + "、" + drawCard(p, 0).name + " 各 +1";
      break;
    case "bank_draw":
      result = money(0, 1500);
      break;
    case "transit_gift":
      result =
        give(p, cards.remote_dice) +
        "、" +
        give(p, cards.double_dice) +
        " 各 +1";
      break;
    case "fall":
    case "crash":
      ({ result, blocked, covered } = hurt(g, p, id, key, "city"));
      break;
    case "lost_wallet":
      result = money(-1500, 0);
      break;
    case "property_service": {
      const t = choose(buildings);
      lot = t.name;
      result = money(0, -(300 * t.lv + 500));
      break;
    }
    case "cash_to_bank":
    case "bank_to_cash": {
      const v =
        id === "cash_to_bank"
          ? Math.min(3000, p.cash)
          : -Math.min(3000, p.bank);
      result = money(-v, v);
      break;
    }
  }
  const card = {
    key,
    id,
    tone,
    title: n.title,
    story: n.id,
    blocked,
    covered,
    body: blocked
      ? p.name + " 及时用护身盾避开了险情。"
      : n.body.replaceAll("{楼名}", lot).replaceAll("{玩家}", () => p.name),
    day: g.round,
    role: p.role,
    player: p.name,
    result,
  };
  (g.headlines ??= []).unshift(card);
  g.headlines.length = Math.min(g.headlines.length, 12);
  g.live.unshift("海湾快讯 · " + p.name + " · " + n.title + " · " + result);
  p.notes.push(n.title + " · " + result);
  return card;
}
