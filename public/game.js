import { setKind, cashReserve } from "./city.js";
import { bankQuote, borrow, repay, transferFunds } from "./banking.js";
import { cityEncounter } from "./encounters.js";
import { openDay, models } from "./gear.js";
import { newWeek } from "./seasons.js";
import { letters } from "./stories.js";
import { checkout, resting } from "./stays.js";
import { checkSwap, answerSwap } from "./exchange.js";
import { post } from "./ledger.js";
import {
  previewMs,
  buyDistressed,
  valueOfLot,
  bidPublic,
  beginSale,
  tickSale,
  reserved,
} from "./auction.js";
import {
  canImprove,
  deliver,
  improve,
  resolveRent,
  policyPrices,
  salePrice,
} from "./city.js";
import { cards, take, give, discount, shopPrices, deck } from "./deck.js";
import {
  resolveChoice,
  reserve,
  move,
  useCard,
  resolveCards,
} from "./actions.js";
import { interest, tuning } from "./industry.js";
import {
  factoryQuote,
  factoryTrade,
  bankNeed,
  needsCorrection,
  spendable,
  coverDebt,
  assets,
  stockQuote,
  stockTrade,
  goods,
  market,
  held,
  factory,
  capacity,
  stocks,
  economy,
} from "./economy.js";
import { buyItem, advance, insure, refill, closeDay } from "./visits.js";
export { goods, market, held, factory, capacity };
import {
  cityFor,
  parcel,
  random,
  exits,
  record,
  businesses,
  cost,
} from "./city.js";
export const maxPlayers = 8;
export const defaultDays = 300,
  extensionDays = 50;
export const joinSeconds = 10,
  bidSeconds = 20;
const openingCash = 15000,
  openingBank = 12000;
export function balances(g, p) {
  const property = g.board.reduce(
    (v, t) => v + (t.owner === p.id ? valueOfLot(t) : 0),
    0,
  );
  const shares = assets(g).reduce(
    (v, [k, f]) => v + f.price * (p.hold[k] || 0),
    0,
  );
  const pending = g.auctions[parcel(p.pos, p)]?.members.includes(p.id)
    ? salePrice(g, g.board[parcel(p.pos, p)])
    : 0;
  return {
    现金: p.cash,
    存款: p.bank,
    地产: property,
    持股: shares,
    贷款: -(p.loan?.amount || 0),
    竞购预付: pending,
  };
}
export const worth = (g, p) =>
  Object.values(balances(g, p)).reduce((sum, n) => sum + n, 0);
export function game(...args) {
  const g = setupGame(...args);
  cityEncounter(g);
  return g;
}
// Prepare the board separately so fixtures can arrange an exact opening state.
export function setupGame(
  names,
  limit = defaultDays,
  roles = [],
  map = "bay",
  roadVersion = map === "maple" ? 2 : 1,
) {
  const { mapId, tiles, streets, start, boardSize } = cityFor({
    mapId: map,
    roadVersion,
  });
  const base = Math.floor(36000 / names.length),
    remainder = 36000 % names.length;
  const first = remainder ? random(names.length) : 0;
  // Rotate the second pool so the same seat never loses both remainder yuan.
  const extra = (id) =>
    base + Number((id + names.length - first) % names.length < remainder);
  const players = names.map((name, id) => ({
    id,
    name,
    role: roles[id] ?? id,
    pos: start,
    mapId,
    roadVersion,
    from: null,
    direction: null,
    cash: openingCash + extra(id),
    bank: openingBank + extra(id + 1),
    hold: {},
    basis: {},
    visit: null,
    remaining: 0,
    cover: 0,
    loan: null,
    injuries: [],
    roll: 0,
    dice: [],
    controlled: false,
    boost: 0,
    ready: false,
    stockSerial: 0,
    cards: [1, 0, 0],
    bonus: 0,
    route: [],
    notes: [],
    effect: "",
    managed: false,
    opening: openingCash + openingBank + extra(id) + extra(id + 1),
    receipts: [],
  }));
  const g = {
    players,
    mapId,
    roadVersion,
    stocks: stocks(),
    boxes: [],
    traps: {},
    deferred: [],
    imports: [],
    vacant: {},
    announcements: [],
    insurance: { premiums: 0, claims: 0 },
    board: tiles.slice(0, boardSize).map((t) => ({ ...t })),
    streets: streets.map((s) => ({ ...s })),
    nextFirm: goods.length,
    firms: goods.map((_, k) => factory(k)),
    auctions: {},
    queue: [],
    lotId: 0,
    sale: null,
    paymentId: 0,
    payments: [],
    round: 1,
    limit,
    live: [],
    log: [
      "停在岔路口，下次出发前可以选路。途中经过岔路口，系统会随机选路。",
      "想自己选点数，先点「道具」，再选「遥控骰」。",
    ],
    over: false,
  };
  refill(g);
  return g;
}
export function nextDay(g) {
  g.round++;
  if (g.relay?.end < g.round) delete g.relay;
  newWeek(g);
  policyPrices(g);
  for (const p of g.players) {
    checkout(g, p);
    if (p.stay?.type === "hotel" && p.stay.until > g.round)
      p.hotelDay = g.round;
    letters(g, p);
    deliver(g, p);
  }
  openDay(g);
  refill(g);
  cityEncounter(g);
}
export function extend(g, round) {
  if (!g.over || g.final || !g.limit || g.round !== round) return false;
  g.limit += extensionDays;
  g.over = false;
  nextDay(g);
  return true;
}
export function locked(g, p) {
  if (g.sale) return reserved(g, p);
  const a = g.auctions[parcel(p.pos, p)];
  return a?.offers[p.id] != null
    ? a.offers[p.id] - salePrice(g, g.board[parcel(p.pos, p)])
    : 0;
}
export const buyRebate = (price) =>
  Math.min(price, Math.max(1000, Math.floor(price / 2)));
function commitSale(g, i, a) {
  const t = g.board[i],
    best = Math.max(...a.members.map((id) => a.offers[id] ?? a.price));
  const tied = a.members.filter((id) => (a.offers[id] ?? a.price) === best);
  const winner = g.players[tied[random(tied.length)]];
  t.owner = winner.id;
  t.history = { price: best };
  delete t.ask;
  t.acquired = g.round;
  t.changed = g.round;
  for (const id of a.subsidies) {
    const q = g.players[id];
    if (q === winner) {
      const back = buyRebate(best);
      post(g, q, back, 0, t.name + " · 购地补贴", "地产");
      record(g, q, "购地补贴已到账，你拿回了 " + back + " 元现金。");
    } else {
      give(q, cards.buy_coupon);
      record(g, q, "你没买到这块地，购地补贴券已退回道具栏。");
    }
  }
  if (!t.lv) setKind(g, t, -1);
  winner.managed = true;
  post(g, winner, a.price - best, 0, t.name + " · 竞购补扣", "地产");
  for (const id of a.members)
    if (id !== winner.id) {
      const loser = g.players[id];
      post(g, loser, a.price, 0, t.name + " · 竞购退款", "地产");
      record(
        g,
        loser,
        "你没买到" + t.name + "，预付的 " + a.price + " 元现金已退回。",
      );
    }
  record(
    g,
    winner,
    "购入 " +
      t.name +
      (t.lv ? " · 保留 " + t.lv + " 级" : t.big ? "地皮" : "") +
      " · 现金 −" +
      best,
  );
  if (a.members.length > 1)
    for (const id of a.members) {
      g.players[id].receipts.push({
        key: [g.round, i, a.end].join("/"),
        name: t.name,
        winner: winner.name,
        won: winner.id === id,
        coupon: a.subsidies.includes(id),
        rebate:
          winner.id === id && a.subsidies.includes(id) ? buyRebate(best) : 0,
        price: best,
        base: a.price,
      });
    }
  delete g.auctions[i];
  policyPrices(g);
}
export function expire(g, now = Date.now()) {
  checkSwap(g, now);
  if (g.sale) return tickSale(g, now);
  for (const p of g.players) {
    if (p.choice?.end <= now) resolveChoice(g, p, 0, now);
    if (p.rentDue?.end <= now) resolveRent(g, p, false);
    if (p.navEnd <= now && p.visit === "navigate") {
      delete p.navEnd;
      p.nav = false;
      advance(g, p, now);
    }
    finishLanding(g, p, now);
  }
  const done = g.players.every((p) => p.ready && !p.remaining);
  for (const [i, a] of Object.entries(g.auctions)) {
    if (a.phase === "join" && (done || now >= a.end)) {
      if (a.members.length === 1) {
        commitSale(g, i, a);
        continue;
      }
      a.phase = "prepare";
      a.end = Math.min(now, a.end) + previewMs;
    }
    if (a.phase === "prepare" && now >= a.end) {
      a.phase = "bid";
      a.end += bidSeconds * 1000;
      for (const id of a.members) {
        const p = g.players[id];
        if (p.auto)
          a.offers[id] =
            a.price +
            Math.min(random(6) * 100, Math.max(0, p.cash - cashReserve(g, p)));
      }
    }
    if (
      a.phase === "bid" &&
      (now >= a.end || a.members.every((id) => a.offers[id] != null))
    )
      commitSale(g, i, a);
  }
}
// Cash is checked separately so an eligible visitor can see the shortfall.
export function purchaseOpen(g, p, now = Date.now()) {
  const t = g.board[parcel(p.pos, p)],
    a = g.auctions[parcel(p.pos, p)];
  return !!(
    p.roll &&
    !p.stay &&
    !p.remaining &&
    !p.ready &&
    !p.managed &&
    !g.over &&
    t.price &&
    !t.queued &&
    t.owner < 0 &&
    (!a || (a.phase === "join" && now < a.end && !a.members.includes(p.id)))
  );
}
// A completed exchange can be reopened without granting a fresh trading quota.
export function officePending(p) {
  return (
    !p.remaining &&
    !p.officeDone &&
    ["bank", "market", "stock", "insurance"].includes(p.visit)
  );
}
export function upgradeOpen(g, p) {
  const t = g.board[parcel(p.pos, p)];
  return !!(
    p.roll &&
    !p.stay &&
    !p.remaining &&
    !g.over &&
    !p.ready &&
    !p.managed &&
    !p.choice &&
    !p.rentDue &&
    !p.landingReceipt &&
    !officePending(p) &&
    t.owner === p.id &&
    t.acquired !== g.round &&
    !(t.big && !t.lv && p.moveId === "stay") &&
    canImprove(g, t)
  );
}
export function bankPending(g, p, now = Date.now()) {
  return (
    p.visit === "bank" &&
    !p.remaining &&
    (!!p.rentDue || (!p.declined && purchaseOpen(g, p, now)))
  );
}
// A hotel guest can regain their move after sunset. The calendar must not
// rewind on early checkout, even when restoring the game on another client.
export function nightReached(g) {
  return (
    g.nightDay === g.round ||
    g.over ||
    g.players.every(
      (p) => !p.remaining && (p.roll > 0 || resting(g, p) || p.ready),
    )
  );
}

export const buildCost = (p, t) =>
  p.cards[cards.building_coupon] ? discount(cost(t)) : cost(t);
// Only ownership or rent can delay a facility. A pending bid already counts
// as a decision. Insurance is automatic, including for a cash-poor buyer.
export function propertyPending(g, p, now = Date.now()) {
  if (!officePending(p)) return false;
  if (p.rentDue) return true;
  if (p.declined || !purchaseOpen(g, p, now)) return false;
  return (
    p.visit !== "insurance" || p.cash >= salePrice(g, g.board[parcel(p.pos, p)])
  );
}
export function finishLanding(g, p, now, force = false) {
  if (p.remaining || p.rentDue || p.visit !== "insurance") return;
  if (!force && propertyPending(g, p, now)) return;
  if (purchaseOpen(g, p, now)) p.declined = p.managed = true;
  insure(g, p);
}
export function act(g, p, a, now = Date.now()) {
  const ok = applyAction(g, p, a, now);
  if (ok && a.op !== "drive") finishLanding(g, p, now);
  return ok;
}
function applyAction(g, p, a, now) {
  if (!p || g.over || a.round !== g.round) return false;
  const { op, n, k } = a;
  if (op === "drive" && p.vehicle && (n === 1 || n === 0)) {
    p.drive = !!n;
    return true;
  }
  if (g.sale) return bidPublic(g, p, a, now);
  if (op === "readLanding") {
    if (!p.landingReceipt || n !== p.landingReceipt) return false;
    delete p.landingReceipt;
    return true;
  }
  if (p.landingReceipt && !["bid", "swap", "choose"].includes(op)) return false;
  if (p.choice)
    return (
      op === "choose" &&
      p.choice.end > now &&
      p.choice.end === k &&
      resolveChoice(g, p, n, now)
    );
  if (!p.ready && !p.roll && !p.stay) {
    if (
      op === "skin" &&
      p.vehicle &&
      Number.isInteger(n) &&
      models[p.vehicle.id][n]
    ) {
      p.vehicle.skin = n;
      return true;
    }
  }
  const pending = bankPending(g, p, now) || propertyPending(g, p, now);
  if (pending && !["buy", "decline", "rent", "bid"].includes(op)) return false;
  if (!p.ready && !p.remaining && op === "unnet" && p.net) {
    p.net = false;
    return true;
  }
  if (
    op !== "bid" &&
    p.visit === "bank" &&
    !pending &&
    needsCorrection(p) &&
    bankNeed(g, p, locked(g, p)).need
  ) {
    const due = bankNeed(g, p, locked(g, p));
    if (
      op !== "transfer" ||
      !due.need ||
      Math.sign(n) !== Math.sign(due.transfer)
    )
      return false;
  }

  if (op === "swap") return answerSwap(g, p, n, k, now);
  if (
    op === "leaveExchange" &&
    officePending(p) &&
    !p.ready &&
    (p.visit === "market" || p.visit === "stock") &&
    n === p.pos &&
    k === p.visit
  ) {
    p.officeDone = true;
    return true;
  }
  if (
    op === "leaveBank" &&
    p.visit === "bank" &&
    !p.remaining &&
    n === p.bankSerial
  ) {
    p.visit = null;
    return true;
  }
  if (
    op === "decline" &&
    (purchaseOpen(g, p, now) || upgradeOpen(g, p)) &&
    k === p.pos
  ) {
    if (p.declined) return false;
    p.declined = true;
    if (officePending(p)) p.managed = true;
    return true;
  }
  if (
    op === "ready" &&
    (officePending(p) ||
      (!p.declined && (purchaseOpen(g, p, now) || upgradeOpen(g, p))))
  )
    return false;
  if (resting(g, p) && op === "ready" && !p.ready) {
    p.ready = true;
    return true;
  }
  if (resting(g, p) && !["card", "stockTrade"].includes(op)) return false;
  const coupon = n === 1 && (op === "buy" || op === "build");
  const cardId = op === "buy" ? "buy_coupon" : "building_coupon";
  if (coupon && !p.cards[cards[cardId]]) return false;
  const t = g.board[parcel(p.pos, p)],
    sale = g.auctions[parcel(p.pos, p)];
  const first = t.big && !t.lv;
  if (
    op === "build" &&
    (first ? !Number.isInteger(k) || !businesses[k] : k != null)
  )
    return false;
  if (op === "bid") {
    if (
      !sale ||
      sale.phase !== "bid" ||
      now >= sale.end ||
      !sale.members.includes(p.id) ||
      sale.offers[p.id] != null ||
      !Number.isSafeInteger(n) ||
      n < salePrice(g, t) ||
      n > salePrice(g, t) + Math.max(0, p.cash)
    )
      return false;
    sale.offers[p.id] = n;
    return true;
  }
  if (p.ready) return false;
  if (p.rentDue)
    return (
      op === "rent" &&
      now < p.rentDue.end &&
      (n === 1 || n === 0) &&
      resolveRent(g, p, n === 1)
    );
  if (op === "reserve" && purchaseOpen(g, p, now) && !p.declined) return false;
  if (op === "reserve" || op === "cancelPlan")
    return reserve(g, p, op, n, k, now);
  if (op === "card") {
    const lateExit = n === cards.checkout && nightReached(g);
    const used = useCard(g, p, n, k, now, locked(g, p));
    if (used && lateExit) g.nightDay = g.round;
    return used;
  }
  if (p.visit === "navigate") {
    if (
      op !== "navigate" ||
      now >= p.navEnd ||
      !exits(p).includes(n) ||
      k !== p.pos
    )
      return false;
    p.direction = n;
    p.nav = false;
    delete p.navEnd;
    advance(g, p, now);
    return true;
  }
  if (op === "resume" && p.remaining && n === p.pos) {
    if (p.nav && exits(p).length > 1) {
      p.visit = "navigate";
      p.navEnd = now + 10000;
    } else advance(g, p, now);
    return true;
  }
  if (op === "buyItem") return buyItem(g, p, n, k, locked(g, p));

  if (op === "loan" || op === "repay") {
    if (k !== p.bankSerial || a.revision !== p.bankRevision) return false;
    if (!(op === "loan" ? borrow(g, p, n, a.term) : repay(g, p, locked(g, p))))
      return false;
    p.bankRevision++;
    return true;
  }
  if (p.remaining && !["factoryTrade", "stockTrade", "transfer"].includes(op))
    return false;
  if (op === "direction" && exits(p).length > 1 && exits(p).includes(n)) {
    p.direction = n;
    return true;
  }
  if (op === "roll")
    return move(g, p, n, typeof k === "string" ? k : null, now);
  if (op === "ready" && p.roll) {
    p.ready = true;
    p.visit = null;
  } else if (
    op === "buy" &&
    purchaseOpen(g, p, now) &&
    p.cash >= salePrice(g, t)
  ) {
    const auction = (g.auctions[parcel(p.pos, p)] ??= {
      phase: "join",
      price: salePrice(g, t),
      subsidies: [],
      end: now + joinSeconds * 1000,
      members: [],
      offers: {},
    });
    if (coupon) {
      take(p, cardId);

      record(g, p, "预留购地补贴券");
      auction.subsidies.push(p.id);
    }
    auction.members.push(p.id);

    post(g, p, -salePrice(g, t), 0, t.name + " · 购地预付", "地产");
    p.deal = {
      day: g.round,
      seq: (p.deal?.seq ?? 0) + 1,
      site: t.parcel,
      op,
      amount: auction.price,
    };
    p.managed = true;
    record(
      g,
      p,
      "你已为" +
        t.name +
        "预付 " +
        salePrice(g, t) +
        " 元现金，等待确认是否有人一起买。",
    );
  } else if (op === "build" && upgradeOpen(g, p)) {
    const amount = coupon ? discount(cost(t)) : cost(t);
    if (p.cash < amount) return false;
    if (first) setKind(g, t, k);
    const news = t.big
      ? !t.lv
        ? t.name +
          businesses[t.kind][0] +
          "开业，" +
          [
            "早餐面包订单送到食品厂",
            "商场迎来服装品牌入驻",
            "新店开始采购设备",
          ][Math.min(t.kind, 2)]
        : null
      : t.name + "装修新居，带动" + goods[g.streets[t.street].type] + "消费";
    if (news) g.live.unshift(news);
    if (coupon) {
      take(p, cardId);

      record(g, p, "使用建设券");
    }
    improve(g, t);
    post(g, p, -amount, 0, t.name + " · 建设", "地产");
    const history = (t.history ??= {});
    history.spent = (history.spent || 0) + amount;
    p.deal = {
      day: g.round,
      seq: (p.deal?.seq ?? 0) + 1,
      site: t.parcel,
      op,
      amount,
    };
    p.managed = true;
    record(g, p, `${t.name}已升到 ${t.lv} 级，你付了 ${amount} 元现金。`);
  } else if (!Number.isSafeInteger(n)) return false;
  else if (
    op === "transfer" &&
    p.visit === "bank" &&
    n &&
    ((k == null && !p.privateBank) || k === p.bankSerial) &&
    ((a.revision == null && !p.privateBank) || a.revision === p.bankRevision) &&
    transferFunds(g, p, n, locked(g, p))
  ) {
    p.bankRevision = (p.bankRevision || 0) + 1;

    if (!bankNeed(g, p, locked(g, p)).need) {
      if (p.remaining) advance(g, p, now);
      else p.visit = null;
    }
  } else if (op === "factoryTrade") return factoryTrade(g, p, a);
  else if (op === "stockTrade") return stockTrade(g, p, a);
  else return false;
  return true;
}
export function autoFinish(g, p, now = Date.now(), allowGrace = false) {
  if (p.choice) resolveChoice(g, p, 0, now);
  if (resting(g, p)) return;
  if (!p.roll) act(g, p, { op: "roll", round: g.round }, now);
  if (p.choice) resolveChoice(g, p, 0, now);
  if (p.visit === "bank" && p.remaining) coverDebt(g, p, locked(g, p));
  if (p.visit === "navigate") p.nav = false;
  if (p.remaining) advance(g, p, now, true);
  resolveRent(g, p, false);
  if (p.visit === "bank") coverDebt(g, p, locked(g, p));
  delete p.navEnd;
  if (allowGrace && propertyPending(g, p, now)) return;
  finishLanding(g, p, now, true);
  if (!allowGrace) delete p.landingReceipt;
  p.visit = null;
}
export function bot(g, p, now = Date.now()) {
  p.auto = true;

  if (resting(g, p)) {
    p.ready = true;
    return;
  }
  const play = (op, n, k) => act(g, p, { round: g.round, op, n, k }, now);
  const reserve = cashReserve(g, p),
    goal = Math.max(12000, 2 * reserve);
  const accessible = () => p.cash - locked(g, p);
  function useBank() {
    const q = bankQuote(p, locked(g, p));
    const amount =
      p.bank < 0
        ? Math.min(-p.bank, q.depositMax)
        : -Math.min(q.withdrawMax, Math.max(0, goal - p.cash));
    return (
      amount &&
      act(
        g,
        p,
        {
          round: g.round,
          op: "transfer",
          n: amount,
          k: p.bankSerial,
          revision: p.bankRevision,
        },
        now,
      )
    );
  }
  function invest(factory) {
    const pool = factory ? g.firms : g.stocks;
    const key = (f) => (factory ? f.id : "s" + pool.indexOf(f));
    const buffer = reserve + Math.max(0, goal - p.cash);
    const sell = p.bank < 0 || (p.cash < reserve && p.bank < buffer);
    const candidates = pool.filter((f) =>
      sell
        ? p.hold[key(f)] > 0
        : p.cash >= reserve && p.bank - buffer >= Math.ceil(f.price * 1.03),
    );
    if (!candidates.length) return;
    const f = candidates[random(candidates.length)];
    act(
      g,
      p,
      {
        round: g.round,
        op: factory ? "factoryTrade" : "stockTrade",
        k: key(f),
        n: sell ? -1 : 1,
        ...(factory ? factoryQuote(p, f) : stockQuote(g, p, f)),
      },
      now,
    );
  }
  if (p.cash < reserve && exits(p).length > 1) {
    const { tiles, neighbors } = cityFor(p);
    const way = exits(p).find((i) => {
      let prev = p.pos;
      for (let d = 0; d < 5; d++) {
        if (tiles[i].office === "bank") return true;
        const path = neighbors[i].filter((j) => j !== prev);
        if (path.length !== 1) break;
        prev = i;
        i = path[0];
      }
    });
    if (way != null) play("direction", way);
  }
  const start = p.pos,
    route = [];
  if (p.cards[cards.insurance] && p.cover < g.round)
    play("card", cards.insurance);
  if (p.cards[cards.sweeper] && Object.keys(g.traps).length)
    play("card", cards.sweeper);
  if (!p.vehicle)
    for (const id of ["car", "ebike"])
      if (p.cards[cards[id]] && play("card", cards[id], random(4))) break;
  if (!p.vehicle && p.cards[cards.double_dice] && p.turtle !== g.round)
    play("roll", 7);
  else play("roll");
  do {
    route.push(...p.route);
    if (p.visit === "bank" && p.remaining && useBank()) continue;
    if (!p.remaining) {
      if (p.rentDue) play("rent", Number(p.rentDue.amount >= 500));
      if (purchaseOpen(g, p, now)) {
        const t = g.board[parcel(p.pos, p)],
          nearby =
            !t.big &&
            g.board.some((x) => x.street === t.street && x.owner === p.id);
        const floor = nearby || g.round <= 10 ? 0.8 * reserve : reserve;
        if (
          accessible() - salePrice(g, t) < floor ||
          !play("buy", Number(!!p.cards[cards.buy_coupon]))
        )
          play("decline", 0, p.pos);
      }
    }
    if (p.visit === "market") invest(true);
    if (p.visit === "shop") {
      const slot = p.shelf.findIndex(
        (item) =>
          !item.sold &&
          shopPrices[deck[item.index].id] <= accessible() - reserve,
      );
      if (slot >= 0) play("buyItem", slot, p.shopSerial);
    }
    if (p.visit === "stock") invest(false);
    if (!p.remaining) break;
    if (p.visit === "navigate") play("navigate", exits(p)[0], p.pos);
    else play("resume", p.pos);
  } while (true);
  p.route = route;
  p.segmentStart = start;
  if (p.visit === "bank") {
    useBank();
    if (p.visit === "bank") play("leaveBank", p.bankSerial);
  } else if (p.visit === "market" || p.visit === "stock") {
    play("leaveExchange", p.pos, p.visit);
  }
  const t = g.board[parcel(p.pos, p)];
  if (
    upgradeOpen(g, p) &&
    (accessible() - buildCost(p, t) < reserve ||
      !play(
        "build",
        Number(!!p.cards[cards.building_coupon]),
        t.big && !t.lv ? random(businesses.length) : null,
      ))
  )
    play("decline", 0, p.pos);
  play("ready");
}
export function view(g, id) {
  const auctions = {};
  for (const [i, a] of Object.entries(g.auctions))
    auctions[i] = {
      phase: a.phase,
      price: a.price,
      end: a.end,
      members: a.members,
      subsidies: a.subsidies?.includes(id) ? [id] : [],
      offers: a.offers[id] == null ? {} : { [id]: a.offers[id] },
    };
  return {
    ...g,
    swap: g.swap?.ids.includes(id)
      ? {
          ...g.swap,
          votes: undefined,
          voted: g.swap.votes[g.swap.ids.indexOf(id)] != null,
        }
      : undefined,
    closing: undefined,
    deferred: undefined,
    auctions,
    payments: g.payments.map((e) =>
      e.owner === id || !e.ledger ? e : { ...e, ledger: undefined },
    ),
    players: g.players.map((p, i) => {
      if (i === id) return p;
      const {
        serial,
        journal,
        readStories,
        rents,
        lastTrip,
        fate,
        rentSlip,
        exam,
        planned,
        reward,
        effect,
        cards,
        cardFX,
        shelf,
        shopSerial,
        warnings,
        policy,
        eventNotices,
        serviceNotice,
        landingReceipt,
        workReport,
        choice,
        stockSerial,
        openingLots,
        factorySerial,
        factoryUsed,
        basis,
        notes,
        policies,
        privateBank,
        ledger,
        fills,
        investments,
        totalInterest,
        weeklyIncome,
        report,
        receipts,
        ...shown
      } = p;
      return shown;
    }),
  };
}
export const aid = { weeks: 12, cash: 1000 };
// Shuffle before the stable sort so tied seats have equal access to the cutoff.
export function supportWinner(players, score) {
  const order = players.map((p) => ({ p, value: score(p) }));
  for (let i = order.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const k = Math.floor(order.length / 2);
  const pool = order.sort((a, b) => b.value - a.value).slice(order.length - k);
  let ticket = random((k * (k + 1)) / 2);
  return pool.find((_, i) => (ticket -= i + 1) < 0)?.p;
}
function targetedAid(g, log) {
  const n = g.players.length;
  if (n < 2) return;
  const count = Math.floor(n / 4) + Number(random(4) < n % 4);
  const tenant = count ? supportWinner(g.players, (p) => worth(g, p)) : null;
  const receiver = supportWinner(g.players, (p) => p.cash);
  const cash = 100 * n;
  if (tenant) {
    give(tenant, cards.half_rent, count);
    tenant.notes.push("城市扶持 · 获得减租券 ×" + count);
    tenant.weeklyIncome.vouchers = count;
    log.unshift(tenant.name + "领取了 " + count + " 张减租券。");
  }
  post(g, receiver, cash, 0, "城市现金扶持");
  receiver.notes.push("城市扶持 · 现金 +" + cash);
  receiver.weeklyIncome.grant = cash;
  log.unshift(receiver.name + "领到现金扶持 " + cash + " 元。");
  return { count, tenant: tenant?.id, receiver: receiver.id, cash };
}
export function publishWeek(g, log) {
  if (g.paper?.day === g.round || g.closing?.day === g.round) return;
  const day = g.round,
    week = day / tuning.week,
    subsidy = week <= aid.weeks ? aid.cash : 0;
  if (subsidy)
    log.unshift(
      "城市扶持补贴 · 每人现金 +" +
        subsidy +
        " · 第 " +
        week +
        "/" +
        aid.weeks +
        " 周",
    );
  for (const p of g.players) {
    post(g, p, subsidy, 0, "城市扶持补贴");
    if (subsidy) p.notes.push("城市扶持补贴 · 现金 +" + subsidy);
    const degree = p.degree || 0,
      education = degree * 100;
    if (education) {
      post(g, p, education, 0, "学历补贴");
      p.notes.push("学历补贴 · 现金 +" + education);
    }
    p.weeklyIncome = {
      degree,
      education,
      day,
      subsidy,
      interest: p.interest,
      dividend: p.dividendPaid,
      detail: p.notes.filter((s) => s.includes("周分红")),
    };
  }
  const homes = g.board.filter((t) => t.price && !t.big);
  const average = Math.round(
    homes.reduce((v, t) => v + t.price, 0) / homes.length,
  );
  const featured = g.firms
    .filter((f) => f.weekly?.day === day)
    .sort(
      (a, b) =>
        b.stage - a.stage ||
        Math.abs(b.weekly.average) - Math.abs(a.weekly.average),
    )[0];
  const stock = [...g.stocks].sort(
    (a, b) => Math.abs(b.change) - Math.abs(a.change),
  )[0];
  const change = average - (g.paper?.average ?? average);
  const stories = [
    "住宅均价 " +
      average +
      " 元" +
      (week > 1
        ? " · 较上周 " + (change > 0 ? "+" : "") + change + " 元"
        : "") +
      " · 已经盖好的住宅 " +
      homes.filter((t) => t.lv).length +
      " 栋",
  ];
  if (featured)
    stories.push(
      featured.name +
        " · " +
        featured.weekly.headline +
        " · " +
        featured.weekly.reason,
    );
  if (stock)
    stories.push(
      stock.name +
        " · " +
        stock.news +
        " · 今日 " +
        (stock.change > 0 ? "+" : "") +
        stock.change +
        " 元，报 " +
        stock.price,
    );
  const urgent = log.find((x) => x.includes("破产") || x.includes("清算"));
  if (urgent) stories.unshift(urgent);
  for (const n of g.headlines || [])
    if (n.day > day - 7)
      stories.push(n.title + " · " + n.player + " · " + n.result);
  const support = week > aid.weeks ? targetedAid(g, log) : undefined;
  g.closing = { day, week, stories, average, featured: featured?.id, support };
}
export function settle(g, now = Date.now()) {
  if (g.sale || g.over || Object.keys(g.auctions).length) return;
  const ps = g.players;
  if (g.swap) checkSwap(g, Infinity);
  if (g.closing) return finalize(g, g.live);
  for (const p of ps) autoFinish(g, p, now);
  if (g.queue.length) {
    for (const p of ps) p.ready = true;
    beginSale(g, now);
    return;
  }
  closeDay(g);
  const { streets } = cityFor(g);
  const weekClose = g.round % tuning.week === 0;
  const log = [...g.live],
    notes = ps.map((p) => p.notes);
  g.live = [];
  for (const [i, s] of g.streets.entries()) {
    const lv = g.board.reduce((sum, t) => sum + (t.street === i ? t.lv : 0), 0);
    s.pop = streets[i].pop + (s.big ? 0 : lv * 90);
    s.ec = streets[i].ec + lv * 3 + random(9) - 4;
  }
  for (const t of g.board)
    if (t.price) {
      const s = g.streets[t.street],
        base = streets[t.street];
      t.normal =
        Math.round(
          (t.base *
            (1 +
              0.4 * ((s.big ? 1 : s.pop / base.pop) - 1) +
              0.4 * (s.ec / base.ec - 1))) /
            10,
        ) * 10;
      t.price = t.normal;
    }
  policyPrices(g);
  for (const p of ps) {
    p.warnings = [];
    p.eventNotices = [];
  }
  economy(g, log, notes);

  resolveCards(g, log);
  for (const p of ps) interest(g, p);
  if (weekClose) {
    publishWeek(g, log);
    if (buyDistressed(g)) {
      g.live = log;
      for (const p of ps) p.ready = true;
      beginSale(g, now);
      return;
    }
  }
  finalize(g, log);
}
// Debt auctions resume here, never at the economic close.
function finalize(g, log) {
  if (g.closing) {
    g.paper = g.closing;
    delete g.closing;
  }
  g.live = [];
  for (const p of g.players) {
    p.report = p.notes;
    p.delta = worth(g, p) - p.opening;
    p.opening = worth(g, p);
    p.notes = [];
    delete p.shelf;
    delete p.landingReceipt;
    delete p.officeDone;
    p.declined = false;
    p.managed = false;
    p.effect = "";
    p.route = [];
    p.roll = 0;
    p.dice = [];
    p.controlled = false;
    p.boost = 0;
    p.ready = false;
  }
  g.log = [
    "第 " +
      g.round +
      " 轮结算 · " +
      (log.length ? log.length + " 项动态" : "风平浪静"),
    ...log,
    ...g.log,
  ].slice(0, 55);
  if (g.endRequested) {
    g.over = true;
    g.final = true;
  } else if (g.round === g.limit) g.over = true;
  else nextDay(g);
  if (g.final) finishStories(g);
}
export function finishStories(g) {
  if (!g.over) return;
  g.final = true;
  for (const p of g.players) letters(g, p, true);
}
