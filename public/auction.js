import { cashReserve } from "./city.js";
export function compensation(value) {
  const pct = 90 + Math.floor(Math.random() * 21);
  return { pct, base: Math.floor((value * pct) / 100) };
}
import { post } from "./ledger.js";
// Public sales of developed properties run between the ordinary sealed bids and day close.
import { choose } from "./deck.js";
export const valueOfLot = (t) => t.price + t.lv * (t.big ? 700 : 350);
export const previewMs = 5000;
export const callMs = 5000;
export const sources = {
  vacant_land_auction: "闲置土地拍卖",
  debt_purchase: "财务困难强制收购",
  city_expropriation: "城市征收",
  citywide_expropriation: "全城征收",
  forced_auction: "强制拍卖",
  auction_card: "拍卖卡",
};
export const candidates = (g, exclude = -1) =>
  g.board.filter(
    (t) =>
      t.lv > 0 &&
      t.owner >= 0 &&
      t.owner !== exclude &&
      !t.queued &&
      !g.auctions[t.parcel],
  );
export function enqueue(
  g,
  source,
  p,
  pool = candidates(g, source === "auction_card" ? p.id : -1),
) {
  if (!pool.length) return "";
  const targets =
    source === "citywide_expropriation"
      ? g.players
          .map((q) => choose(pool.filter((t) => t.owner === q.id)))
          .filter(Boolean)
      : [choose(pool)];
  const seized =
    source === "city_expropriation" || source === "citywide_expropriation";
  g.queue.push(
    targets.map((t, index) => {
      t.queued = true;
      const value = valueOfLot(t);
      return {
        id: ++g.lotId,
        ordinal: index + 1,
        total: targets.length,
        trigger: p?.id,
        source,
        site: t.parcel,
        owner: t.owner,
        seized,
        value,
        ...(seized ? compensation(value) : { base: value }),
      };
    }),
  );
  const message =
    targets.map((t) => t.name).join("、") + " 将在今天结束时公开拍卖";
  g.saleNotice = {
    id: g.lotId,
    day: g.round,
    message:
      (p
        ? p.name + (source === "auction_card" ? " 使用" : " 触发命运 · ")
        : "") +
      sources[source] +
      " · " +
      message,
  };
  return message;
}
export const eligible = (s, id) =>
  id !== s.owner || (s.seized && s.source !== "debt_purchase");
export function buyDistressed(g) {
  const lots = [];
  for (const p of g.players) {
    if (p.cash + p.bank >= 0) continue;
    const t = choose(
      g.board.filter(
        (t) =>
          t.price && t.owner === p.id && !t.queued && !g.auctions[t.parcel],
      ),
    );
    if (!t) continue;
    const value = valueOfLot(t);
    lots.push({
      source: "debt_purchase",
      site: t.parcel,
      owner: p.id,
      value,
      ...compensation(value),
      id: ++g.lotId,
      seized: true,
    });
  }
  if (!lots.length) return false;
  lots.forEach((s, i) => {
    s.ordinal = i + 1;
    s.total = lots.length;
    g.board[s.site].queued = true;
  });
  g.queue.push(lots);
  return true;
}
export const minimum = (s) => (s.leader == null ? s.base : s.high + 100);
export const reserved = (g, p) => (g.sale?.leader === p.id ? g.sale.high : 0);
export function bidPublic(g, p, { op, n, k }, now) {
  const s = g.sale;
  if (
    !s ||
    s.preparing ||
    s.id !== k ||
    now >= s.next + (2 - s.calls) * callMs ||
    !eligible(s, p.id) ||
    s.passed.includes(p.id) ||
    p.id === s.leader
  )
    return false;
  if (op === "drop") {
    s.passed.push(p.id);
    return true;
  }
  if (
    op !== "raisePublic" ||
    !Number.isSafeInteger(n) ||
    n < minimum(s) ||
    n > p.cash
  )
    return false;
  if (!(s.bidders ??= []).includes(p.id)) s.bidders.push(p.id);
  Object.assign(s, { leader: p.id, high: n, calls: 0, next: now + callMs });
  return true;
}
// The whole batch is compensated before any of its lots is offered.
export function beginSale(g, now) {
  if (g.sale || !g.queue.length) return;
  const batch = g.queue[0];
  for (const s of batch)
    if (s.seized && !s.paid) {
      const t = g.board[s.site],
        owner = g.players[s.owner];
      const why =
        (s.source === "debt_purchase" ? "市里收购地产" : "征收补偿") +
        " " +
        s.pct +
        "%";
      post(g, owner, 0, s.base, t.name + " · " + why, "地产");
      delete t.acquired;
      delete t.changed;
      t.owner = -1;
      delete t.history;
      t.boom = false;
      t.ask = s.base;
      s.paid = true;
      owner.notes.push(t.name + " " + why + " · 存款 +" + s.base);
      g.live.unshift(
        `市里收回了${t.name}，按估价的 ${s.pct}% 补偿，${s.base} 元已存入 ${owner.name} 的银行账户`,
      );
    }
  const s = batch.shift();
  if (!batch.length) g.queue.shift();
  g.sale = {
    ...s,
    leader: null,
    high: 0,
    calls: 0,
    passed: [],
    bidders: [],
    preparing: true,
    next: now + previewMs,
  };
}
export function tickSale(g, now) {
  const s = g.sale;
  if (!s || now < s.next) return;
  if (s.preparing) {
    s.preparing = false;
    s.next += callMs;
    if (now < s.next) return;
  }
  // Each bot has a fixed ceiling. It cannot outbid itself or bid on its own forced sale.
  for (const p of g.players) {
    if (!p.auto || !eligible(s, p.id) || p.id === s.leader) continue;
    const n = minimum(s);
    if (
      n <= p.cash - cashReserve(g, p) &&
      n <= s.value * (1 + 0.05 * ((p.id + s.id) % 4)) &&
      bidPublic(g, p, { op: "raisePublic", n, k: s.id }, now)
    )
      return;
  }
  while (s.calls < 3 && now >= s.next) {
    s.calls++;
    s.next += callMs;
  }
  if (s.calls < 3) return;
  const t = g.board[s.site],
    seller = g.players[s.owner],
    buyer = g.players[s.leader];
  delete t.queued;
  if (buyer) {
    post(g, buyer, -s.high, 0, t.name + " · 竞拍购入", "地产");
    buyer.wonLot = { day: g.round, name: t.name };
    if (!s.seized && seller)
      post(g, seller, 0, s.high, t.name + " · 拍卖成交", "地产");
    t.owner = buyer.id;
    t.history = { price: s.high };
    delete t.ask;
    t.acquired = t.changed = g.round;
  }
  const result =
    t.name +
    " · 三次落槌 · " +
    (buyer
      ? `${buyer.name} 花了 ${s.high} 元现金买下这块地，` +
        (s.seized || !seller
          ? "拍卖款归市里"
          : `钱已存入 ${seller.name} 的银行账户`)
      : "流拍，" +
        (!seller
          ? "仍为无主地"
          : s.seized
            ? "这块地暂时归市里"
            : seller.name + " 保留产权"));
  if (s.source === "debt_purchase")
    g.closing.stories.push(
      seller.name +
        " · " +
        t.name +
        " 估值 " +
        s.value +
        "，按估价的 " +
        s.pct +
        "% 收购，存款 +" +
        s.base +
        " · " +
        result,
    );
  g.live.unshift(result);
  for (const p of g.players)
    p.notes.push(
      (!buyer || !eligible(s, p.id)
        ? ""
        : p === buyer
          ? "中标 · "
          : "未中标 · ") + result,
    );
  g.saleResult = {
    site: s.site,
    amount: s.high,
    source: s.source,
    id: s.id,
    leader: s.leader,
    owner: s.owner,
    seized: s.seized,
    pct: s.pct,
    base: s.base,
    result,
  };
  g.sale = null;
  beginSale(g, now);
}
