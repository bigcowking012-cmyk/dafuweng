import { coverageChange } from "./insurance.js";
import { pictogram } from "./icons.js";
import { tuning } from "./industry.js";
import { deck } from "./deck.js";
import { fx, enabled, quiet } from "./motion.js";
import { play } from "./sound.js";

const $ = (s) => document.querySelector(s);
const bag = '[data-cmd="items"]';
const newCards = new Set();
let snapshot,
  epoch = 0;
const amount = (v) => v.toLocaleString("en-US");
const at = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
const point = (p, scale = 1, angle = 0) =>
  "translate(" +
  p.x +
  "px," +
  p.y +
  "px) translate(-50%,-50%) rotate(" +
  angle +
  "deg) scale(" +
  scale +
  ")";
function animate(node, frames, duration, delay = 0, done) {
  const token = epoch;
  node.classList.add("floating");
  node.setAttribute("popover", "manual");
  document.body.append(node);
  node.showPopover?.();
  const anim = node.animate(frames, {
    duration: duration / fx.speed,
    delay: delay / fx.speed,
    fill: "both",
    easing: "ease-in-out",
  });
  anim.onfinish = () => {
    node.remove();
    if (token === epoch) done?.();
  };
}
function bounce(el) {
  if (!el || quiet()) return;
  el.animate(
    [
      { scale: "1" },
      { scale: "1.12", offset: 0.34 },
      { scale: ".95", offset: 0.7 },
      { scale: "1" },
    ],
    { duration: 380 / fx.speed },
  );
}
export function note(msg, origin, kind = "positive", duration = 1240) {
  if (document.hidden) return;
  const node = document.createElement("div");
  node.className = "floatNote " + kind;
  node.textContent = msg;
  const safe = Math.min(innerWidth * 0.5, Math.max(110, msg.length * 8.5 + 17));
  const a = {
    x: Math.max(safe, Math.min(innerWidth - safe, origin.x)),
    y: Math.max(72, origin.y),
  };
  const dy = quiet() ? 0 : 40;
  animate(
    node,
    [
      { transform: point(a), opacity: 0 },
      {
        transform: point({ ...a, y: a.y - dy * 0.3 }),
        opacity: 1,
        offset: 0.14,
      },
      { opacity: 1, offset: 0.74 },
      { transform: point({ ...a, y: a.y - dy }), opacity: 0 },
    ],
    duration,
  );
}
export function coins(from, to, n = 4) {
  if (!enabled("coins") || document.hidden) return;
  for (let i = 0; i < n; i++) {
    const coin = document.createElement("i");
    coin.className = "flyingCoin";
    animate(
      coin,
      [
        { transform: point(from, 0.45), opacity: 0 },
        { opacity: 1, offset: 0.16 },
        {
          transform: point(
            {
              x: (from.x + to.x) / 2 + i * 6 - 12,
              y: (from.y + to.y) / 2 - 55 - i * 9,
            },
            1,
            180,
          ),
          offset: 0.5,
        },
        { transform: point(to, 0.58, 360), opacity: 0 },
      ],
      620 + i * 24,
      i * 47,
    );
  }
}
export function getBag() {
  const b = $(bag);
  if (b) b.classList.toggle("unread", !!newCards.size);
}
export function readBag() {
  for (const i of newCards)
    $('#dialog [data-card="' + i + '"]')?.classList.add("fresh");
  newCards.clear();
  getBag();
}
function burst(from, tier) {
  const colors = ["#438f8f", "#496cd0", "#ab59be"];
  for (let j = 0; j < 5 + tier * 2; j++) {
    const star = document.createElement("span");
    star.className = "sparkle";
    star.textContent = "✦";
    star.style.color = colors[tier];
    const a = j * 2.4,
      r = 64 + tier * 15;
    const end = { x: from.x + Math.cos(a) * r, y: from.y + Math.sin(a) * r };
    animate(
      star,
      [
        { transform: point(from, 0.2), opacity: 0 },
        { opacity: 1, offset: 0.22 },
        { transform: point(end, 1.25, 125), opacity: 0 },
      ],
      640,
      80,
    );
  }
}
function cardFlight(card, count, from, row, road) {
  const slot = !road && $('#dialog[open] [data-card="' + card.index + '"]');
  const el = slot || $(bag);
  if (!el || !enabled("items") || document.hidden) return;
  const to = at(el);
  const offer = $("#offer:not([hidden])");
  if (offer && !from.road) {
    const r = offer.getBoundingClientRect();
    from = { x: r.left + r.width / 2, y: r.top + 8 };
  }
  const cardNode = document.createElement("div");
  cardNode.className = "flyingCard reward" + card.tier;
  const symbol = document.createElement("b");
  symbol.innerHTML = pictogram(card.id);
  cardNode.append(symbol, card.name + (count > 1 || road ? " ×" + count : ""));
  const mid = {
    x: Math.max(90, Math.min(innerWidth - 90, from.x + row * 36)),
    y: Math.max(75, from.y - 85 - row * 30),
  };
  if (!row) burst(mid, card.tier);
  animate(
    cardNode,
    [
      { transform: point(from, 0.2, -14), opacity: 0 },
      { transform: point(mid, 1.13, 3), offset: 0.22, opacity: 1 },
      { transform: point(mid, 1), offset: 0.47 },
      {
        transform: point(
          {
            x: mid.x * 0.48 + to.x * 0.52 + 60,
            y: mid.y * 0.62 + to.y * 0.38 - 65,
          },
          0.82,
          12,
        ),
        offset: 0.75,
      },
      { transform: point(to, 0.15), opacity: 0 },
    ],
    1180 + card.tier * 165,
    row * 175,
    () => bounce(slot?.isConnected ? slot : $(bag)),
  );
}
const effects = {
  shield: "护身盾抵挡",
  free_pass: "免付",
  half_rent: "租金减免",
  double_dice: "双骰",
  mine: "地雷埋设",
  roadblock: "路障落下",
  sweeper: "清扫前路",
  buy_coupon: "购地补贴",
  building_coupon: "建设优惠",
  acceleration: "加速",
  navigation: "导航开启",
  auction_card: "拍卖锤落下",
};
function showCard({ index, count, seq }, from, row, p, dropPoint, pickup) {
  const card = deck[index];
  if (count > 0) {
    if (!$("#dialog[open][data-page=items]") && p.cards[index])
      newCards.add(index);
    getBag();
    const reward = pickup || (seq && seq === p.reward?.seq ? p.reward : null);
    if (reward && dropPoint) from = dropPoint(reward.pos);
    const fly = () => cardFlight(card, count, from, row, !!pickup);
    if (reward?.hidden && enabled("items") && !document.hidden) {
      const gift = document.createElement("div");
      gift.className = "openingGift";
      gift.innerHTML = pictogram("gift");
      animate(
        gift,
        [
          { transform: point(from, 0.85, -9) },
          { transform: point(from, 1.2, 12) },
          { transform: point(from, 1.4), opacity: 0 },
        ],
        310,
        0,
        fly,
      );
    } else fly();
    if (!row || pickup) play("item");
    if (pickup && !enabled("items")) note(card.name + " +" + count, from);
  } else if (enabled("items")) {
    const msg =
      card.id === "remote_dice"
        ? "遥控骰 · " + p.dice[0] + " 点"
        : effects[card.id] || card.name;
    note(msg, { x: from.x - 68, y: from.y - 108 }, "used", 780);
    if (
      [
        "shield",
        "insurance",
        "property_insurance",
        "teleport",
        "shuffle",
      ].includes(card.id)
    ) {
      const halo = document.createElement("div");
      halo.className = "halo";
      animate(
        halo,
        [
          { transform: point(from, 0.25), opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { transform: point(from, 1.45), opacity: 0 },
        ],
        820,
      );
    } else if (["roadblock", "mine", "auction_card"].includes(card.id)) {
      const stamp = document.createElement("b");
      stamp.className = "stamp";
      stamp.textContent = { roadblock: "挡", mine: "雷", auction_card: "拍" }[
        card.id
      ];
      animate(
        stamp,
        [
          { transform: point({ ...from, y: from.y - 110 }, 1.5), opacity: 0 },
          { transform: point(from, 0.86), offset: 0.45, opacity: 1 },
          { transform: point(from, 1), opacity: 0 },
        ],
        840,
      );
    }
    bounce($(bag));
  }
}
// Always keep the real value in the DOM. Only the overlay interpolates.
function rollMoney(el, prev, next) {
  if (!el || prev === next || quiet()) return;
  const change = next > prev ? "up" : "down";
  const old = Number(el.dataset.rolling ?? prev);
  const start = performance.now(),
    span = 380 / fx.speed;
  el.classList.add("rolling", change);
  function draw(now) {
    if (!el.isConnected) return;
    const t = Math.min(1, (now - start) / span);
    el.dataset.rolling = Math.round(next + (old - next) * (1 - t) ** 3);
    el.dataset.shown = "¥ " + amount(+el.dataset.rolling);
    if (t < 1) requestAnimationFrame(draw);
    else {
      el.classList.remove("rolling", change);
      delete el.dataset.rolling;
    }
  }
  draw(start);
}
export function feedback(
  g,
  p,
  reset,
  landing,
  position,
  dropPoint,
  pickupTiming,
) {
  const prev = snapshot;
  snapshot = {
    cash: p.cash,
    bank: p.bank,
    round: g.round,
    seq: p.cardFX?.at(-1)?.seq ?? 0,
    cover: p.cover,
    loan: p.loan,
    held: { ...p.hold },
    over: g.over,
    accident: p.accident?.id,
  };
  if (reset || !prev) {
    epoch++;
    newCards.clear();
    getBag();
    document.querySelectorAll(".floating").forEach((el) => el.remove());
    return;
  }
  const token = epoch;
  for (const index of newCards) if (!p.cards[index]) newCards.delete(index);
  getBag();
  const receipts = (p.cardFX ?? []).filter((e) => e.seq > prev.seq);
  const used = receipts.filter((e) => e.count < 0);
  for (const e of used) showCard(e, position(), 0, p);
  const gained = receipts.filter((e) => e.count > 0);
  if (gained.length) {
    gained.forEach((e, i) => {
      const pickup = pickupTiming?.(e.seq);
      const arrive = () => {
        if (token === epoch) showCard(e, position(), i, p, dropPoint, pickup);
      };
      if (
        p.serviceNotice?.day === g.round &&
        p.serviceNotice.rewardSeq === e.seq
      ) {
        document.addEventListener("serviceRead", arrive, { once: true });
        return;
      }
      const wait = pickup ? pickup.at - performance.now() : landing;
      if (wait > 0) setTimeout(arrive, wait);
      else arrive();
    });
  }
  const [cash, bank] = document.querySelectorAll("#wallet .balances b");
  rollMoney(cash, prev.cash, p.cash);
  rollMoney(bank, prev.bank, p.bank);
  if (!bank || !bank.getBoundingClientRect().width) return;
  const origin = at(bank),
    diff = p.bank - prev.bank;
  const isSettlement = !prev.over && (prev.round !== g.round || g.over);
  if (isSettlement) {
    const labels = [];
    if (prev.round % tuning.week === 0 && p.interest)
      labels.push("利息 · 存款 +" + amount(p.interest));
    if (p.dividendPaid) {
      labels.push("分红 · 存款 +" + amount(p.dividendPaid));
      coins({ x: origin.x - 110, y: origin.y + 100 }, origin);
    }
    if (p.warnings?.some((s) => s.includes("破产清算")))
      labels.push("工厂清算");
    const trades = new Set([...Object.keys(p.hold), ...Object.keys(prev.held)]);
    if ([...trades].some((k) => (prev.held[k] || 0) !== (p.hold[k] || 0)))
      labels.push("持仓更新");
    if (labels.length) note(labels.join(" · "), origin, "positive", 1630);
  } else if (
    diff &&
    diff === prev.cash - p.cash &&
    cash &&
    p.ledger?.[0]?.group === "转账"
  ) {
    const a = at(cash);
    coins(diff > 0 ? a : origin, diff > 0 ? origin : a);
  } else if (p.loan && !prev.loan) note("贷款到账", origin);
  else if (p.cover > prev.cover && p.policy?.day !== g.round)
    note(coverageChange(g.round, prev.cover, p.cover), origin, "used", 2000);
  if (p.accident && prev.accident !== p.accident.id && p.accident.covered)
    note("保险赔款已存入银行 +" + amount(p.accident.value), origin);
}
export function foldPaper(short) {
  const button = $('[data-cmd="paper"]'),
    paper = $("#dialog .paper");
  if (!paper || !button || quiet()) return;
  const from = at(paper),
    to = at(button),
    mid = { x: (from.x + to.x) / 2 + 85, y: (from.y + to.y) / 2 - 60 };
  const sheet = document.createElement("div");
  sheet.className = "foldPaper";
  sheet.innerHTML = "<b>海湾周报</b><i></i>";
  animate(
    sheet,
    [
      { transform: point(from, short ? 1 : 3.3), opacity: 0 },
      { transform: point(from, 1, -9), opacity: 1, offset: 0.25 },
      { transform: point(mid, 0.84, 14), offset: 0.62 },
      { transform: point(to, 0.16, -7) },
    ],
    short ? 270 : 600,
    0,
    () => bounce($('[data-cmd="paper"]')),
  );
}
