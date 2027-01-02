import { setKind } from "./city.js";
import {
  powered,
  chargeSteps,
  gearTargets,
  gearEnabled,
  useGear,
} from "./gear.js";
import { resting } from "./stays.js";
import { post } from "./ledger.js";
import { enqueue, candidates } from "./auction.js";
import {
  plannable,
  cards,
  deck,
  movement,
  choose,
  take,
  give,
} from "./deck.js";
import {
  walk,
  cityFor,
  record,
  damage,
  improve,
  canImprove,
  businesses,
  policyPrices,
  random,
} from "./city.js";
import { removeDrop, openBox, insureFree } from "./encounters.js";
import { spendable } from "./economy.js";
import { advance, enterOffice } from "./visits.js";

export function targets(g, p, id) {
  const other = gearTargets(g, p, id);
  if (other) return other;
  const owned = (t) => t.owner === p.id;
  switch (id) {
    case "worker":
      return g.board
        .filter((t) => owned(t) && !t.big && canImprove(g, t))
        .map((t) => t.parcel);
    case "remodel":
      return g.board
        .filter(
          (t) =>
            owned(t) && t.big && t.lv && !t.queued && t.changed !== g.round,
        )
        .map((t) => t.parcel);
    case "pickup":
      return g.boxes.filter(
        (i) => i === p.pos || cityFor(g).neighbors[p.pos].includes(i),
      );
    case "boom":
      return [
        ...new Set(
          g.board.filter((t) => owned(t) && !t.big).map((t) => t.street),
        ),
      ];
    case "price_drop":
      return g.streets.flatMap((s, i) => (s.big ? [] : [i]));
    case "red_stock":
    case "black_stock":
      return g.stocks.map((_, i) => i);
    case "demolition":
      return g.board
        .filter((t) => !t.big && !t.queued && t.lv && t.owner >= 0 && !owned(t))
        .map((t) => t.parcel);
    case "rent_control": {
      const streets = new Set(
        g.board
          .filter((t) => !t.big && t.owner >= 0 && !owned(t))
          .map((t) => t.street),
      );
      const count = (i) =>
        g.board.filter((t) => t.street === i && owned(t)).length;
      const min = Math.min(...Array.from(streets, count));
      return [...streets].filter((i) => count(i) === min);
    }
  }
}
export function reserve(g, p, op, n, k, now) {
  if (p.ready || p.remaining || p.choice || p.rentDue) return false;
  if (op === "cancelPlan") {
    if (!p.planned || p.planned.at !== n) return false;
    delete p.planned;
    return true;
  }
  if (
    !p.roll ||
    p.stay ||
    !plannable.includes(k) ||
    !available(g, p, deck[cards[k]]) ||
    (k === "parity_dice" && ![0, 1].includes(n))
  )
    return false;
  p.planned = { id: k, n: k === "parity_dice" ? n : null, at: now };
  return true;
}
function reverseTarget(p) {
  const { neighbors, tiles } = cityFor(p),
    paths = neighbors[p.pos];
  if (p.forcedTurn && paths.includes(p.forcedTurn.original))
    return p.forcedTurn.original;
  if (paths.includes(p.from) && p.from !== p.direction) return p.from;
  if (!paths.includes(p.direction)) return null;
  const a = tiles[p.pos],
    b = tiles[p.direction];
  const dot = (i) =>
    (tiles[i].x - a.x) * (b.x - a.x) + (tiles[i].y - a.y) * (b.y - a.y);
  return paths.filter((i) => dot(i) < 0).sort((i, j) => dot(i) - dot(j))[0];
}
export function available(g, p, c) {
  if (p.choice || !c || !p.cards[c.index] || p.ready || p.rentDue || g.over)
    return false;
  const id = c.id;
  if (!gearEnabled(g, p, id)) return false;
  if (id === "turn") return !p.stay && !p.remaining && reverseTarget(p) != null;
  if (id === "sweeper" && resting(g, p)) return false;
  if (
    p.stay &&
    ["shuffle", "mine", "roadblock", "pickup", "sweeper"].includes(id)
  )
    return false;
  if (id === "shuffle" && !g.players.some((q) => q !== p && !q.stay))
    return false;
  if (id === "auction_card" && !candidates(g, p.id).length) return false;
  if (movement.includes(id)) {
    if (resting(g, p) || p.planned) return false;
    if (p.roll && !p.remaining)
      return (
        !p.stay && plannable.includes(id) && !(p.nav && id === "navigation")
      );
    if (
      p.roll ||
      (p.turtle === g.round && !(id === "navigation")) ||
      (p.nav && id === "navigation")
    )
      return false;
    if (id === "home") return targets(g, p, id).length > 0;
    return true;
  }
  if (p.remaining || c.timing === "自动" || id === "free_pass") return false;
  if (["mine", "roadblock"].includes(id))
    return Object.keys(g.traps).length < 4 && !g.traps[p.pos];
  if (id === "emergency_withdrawal") return spendable(g, p) > 0;
  return targets(g, p, id)?.length !== 0;
}
export function useCard(g, p, n, k, now = Date.now(), locked = 0) {
  const { tiles } = cityFor(g);
  const c = Number.isInteger(n) && deck[n];
  if (!available(g, p, c)) return false;
  if (movement.includes(c.id)) return false;
  if (k != null && !Number.isSafeInteger(k)) return false;
  const id = c.id,
    day = g.round,
    options = targets(g, p, id);
  let target = k,
    detail = "";
  if (["demolition", "rent_control"].includes(id)) target = choose(options);
  if (id === "remodel") target = Math.floor(k / 10);
  if (id === "crane") target = Math.floor(k / g.board.length);
  if (options && !options.includes(target)) return false;
  const t = g.board[target],
    s = g.streets[target];
  switch (id) {
    case "turn": {
      const target = reverseTarget(p),
        paths = cityFor(p).neighbors[p.pos];
      const original =
        p.direction ??
        (paths.length === 2 ? paths.find((i) => i !== target) : null);
      p.forcedTurn = { original };
      p.direction = target;
      detail = "已掉头，下次向" + tiles[target].name + "走";
      break;
    }
    case "sweeper": {
      const route = walk({ ...p }, 9);
      let cleared = 0;
      const steps = route.map((pos) => {
        const trap = g.traps[pos],
          drop = removeDrop(g, pos);
        if (trap) delete g.traps[pos];
        cleared += Number(!!trap) + Number(!!drop);
        return { pos, trap, drop };
      });
      const runs = (g.sweeps ??= []);
      runs.push({
        seq: (g.sweepSeq = (g.sweepSeq || 0) + 1),
        start: p.pos,
        who: p.id,
        steps,
      });
      if (runs.length > 12) runs.shift();
      detail = `向前走了 9 格，踢飞了 ${cleared} 件东西。`;
      break;
    }
    case "auction_card":
      detail = enqueue(g, id, p);
      if (!detail) return false;
      break;
    case "worker":
      improve(g, t);
      detail = t.name + " 升至 " + t.lv + " 级";
      break;
    case "remodel": {
      const kind = k % 10;
      if (!Number.isSafeInteger(k) || kind === t.kind || !businesses[kind])
        return false;
      setKind(g, t, kind);
      t.changed = day;
      detail = t.name + " 改为" + businesses[kind][0];
      break;
    }
    case "insurance":
      detail = insureFree(g, p);
      break;
    case "pickup":
      openBox(g, p, target);
      detail = tiles[target].name;
      break;
    case "mine":
    case "roadblock":
      g.traps[p.pos] = id;
      detail = `你把${c.name}放在了${tiles[p.pos].name}。`;
      break;
    case "turtle":
      for (const q of g.players) if (q !== p) q.slowDay = day + 1;
      detail = "其他玩家明天走 1 步";
      break;
    case "emergency_withdrawal":
      if (!Number.isSafeInteger(k) || k < 1 || k > spendable(g, p))
        return false;
      post(g, p, k, -k, "应急取款", "转账");
      detail = `你从银行取出了 ${k} 元现金。`;
      break;
    case "demolition":
      detail = damage(g, t);
      break;
    case "boom":
    case "rent_control":
      g.deferred.push({ id, target, user: p.id });
      detail = `第 ${day + 1}～${day + 7} 天，${id === "boom" ? `你在${s.name}的住宅基础租金提高 50%。` : `${s.name}的住宅都不能收租或升级。`}`;
      break;
    case "shuffle":
      g.deferred.push({
        id,
        user: p.id,
        target: choose(g.players.filter((q) => q !== p && !q.stay)).id,
      });
      detail = "今天结束时和随机一位玩家换位置";
      break;
    case "equal_wealth":
      g.deferred.push({ id });
      detail = "今天结束时按财力出钱，再由大家平分";
      break;
    case "red_stock":
    case "black_stock":
      g.stocks[k].pending =
        (g.stocks[k].pending || 0) + (id === "red_stock" ? 10 : -10);
      detail = `明天收盘时，${g.stocks[k].name}的涨跌幅会在原来基础上${id === "red_stock" ? "增加" : "减少"} 10 个百分点。`;
      break;
    case "price_drop":
      s.sale = day + 2;
      policyPrices(g);
      detail = s.name + " 地价减半至第 " + s.sale + " 天";
      break;
    default:
      detail = useGear(g, p, id, k, now, locked);
      if (!detail) return false;
  }
  if (id !== "net") take(p, id);

  record(g, p, c.name + " · " + detail);
  return true;
}

export function move(g, p, n, id, now) {
  if (p.choice || p.roll || resting(g, p)) return false;

  if (p.planned && id == null && n == null && p.turtle !== g.round) {
    const plan = p.planned;
    delete p.planned;
    if (available(g, p, deck[cards[plan.id]])) {
      id = plan.id;
      n = plan.n;
    } else p.planned = plan;
  }
  if (id == null && n != null) id = n === 7 ? "double_dice" : "remote_dice";
  if (
    id != null &&
    (!movement.includes(id) || !available(g, p, deck[cards[id]]))
  )
    return false;
  if (id === "home" && !targets(g, p, id).includes(n)) return false;
  if (id === "remote_dice" && (!Number.isInteger(n) || n < 1 || n > 6))
    return false;
  if (id === "parity_dice" && ![0, 1].includes(n)) return false;
  if (id) {
    take(p, id);
    record(g, p, "使用" + deck[cards[id]].name);
  }
  if (id === "mirror") {
    const face = 1 + random(6);
    p.choice = { id, options: [face, 7 - face], end: now + 5000 };
    return true;
  }
  return launch(g, p, n, id, now);
}
export function resolveChoice(g, p, i, now) {
  const q = p.choice;
  if (!q || (i !== 0 && i !== 1)) return false;
  const n = q.options[i];
  delete p.choice;
  if (q.id === "mirror") return launch(g, p, n, "mirror", now);
  give(p, n);
  record(g, p, "交换获得" + deck[n].name);
  return true;
}
function launch(g, p, n, id, now) {
  const { tiles, neighbors } = cityFor(g);
  const fixed = p.turtle === g.round;
  const vehicle = !id && powered(g, p);
  p.rolledAt = now;
  p.moveId = id || "";
  if (["teleport", "home"].includes(id)) {
    delete p.hotelExit;
    delete p.forcedTurn;
  }
  if (id === "teleport" || id === "stay" || id === "home") {
    p.roll = 1;
    if (id !== "stay") {
      p.pos =
        id === "home"
          ? n
          : choose(tiles.map((_, i) => i).filter((i) => i !== p.pos));
      p.from = choose(neighbors[p.pos]);
      p.direction =
        id === "home" && neighbors[p.pos].includes(p.direction)
          ? p.direction
          : choose(neighbors[p.pos].filter((i) => i !== p.from));
      if (p.from === p.direction)
        p.from = neighbors[p.pos].find((i) => i !== p.direction);
      p.managed = true;
      p.teleported = true;
      p.landedAt = now;
      record(g, p, "传送至" + tiles[p.pos].name + " · 不触发落脚");
    } else {
      advance(g, p, now);
      if (!p.stay && !p.visit) enterOffice(p, tiles[p.pos].office || null);
    }
    return true;
  }

  p.nav ||= id === "navigation";
  p.controlled = id === "remote_dice";
  const die = () => 1 + random(6);
  p.dice =
    id === "tiny_dice"
      ? [1 + random(3)]
      : p.controlled || id === "mirror"
        ? [n]
        : id === "double_dice" || vehicle === "car"
          ? [die(), die()]
          : id === "parity_dice"
            ? [2 * random(3) + (n ? 1 : 2)]
            : [die()];
  const ordinary =
    !p.controlled &&
    p.dice.length === 1 &&
    !["tiny_dice", "mirror", "parity_dice"].includes(id) &&
    !fixed;
  const raw = p.dice.reduce((a, b) => a + b);
  p.roll = fixed
    ? 1
    : Math.max(
        1,
        raw +
          (vehicle === "ebike" ? 3 : 0) +
          chargeSteps(g, p) +
          (ordinary ? p.bonus : 0) +
          (id === "acceleration" ? 2 : 0) -
          (p.slow || 0),
      );
  delete p.charge;
  p.boost = p.roll - raw;
  if (ordinary) {
    p.bonus = 0;
    p.ride = false;
  }
  if (!fixed) p.slow = 0;
  p.remaining = p.roll;
  advance(g, p, now);
  return true;
}

export function equalWealth(ps, g) {
  const weights = ps.map((p) => Math.max(0, p.cash + p.bank));
  const total = weights.reduce((a, b) => a + b, 0);
  if (!total) return "大家都没有多余的钱，这次不分了";
  const pool = Math.min(ps.length * 2000, total);
  const amounts = weights.map((w) => Math.floor((pool * w) / total));
  const order = ps
    .map((p) => p.id)
    .sort(
      (a, b) =>
        ((pool * weights[b]) % total) - ((pool * weights[a]) % total) || a - b,
    );
  for (const i of order.slice(0, pool - amounts.reduce((a, b) => a + b, 0)))
    amounts[i]++;
  return ps
    .map((p, i) => {
      const pay = amounts[i],
        credit = Math.floor(pool / ps.length) + (i < pool % ps.length ? 1 : 0);
      const cash = Math.min(pay, Math.max(0, p.cash));
      if (g) post(g, p, credit - cash, cash - pay, "均富分配");
      else {
        p.cash += credit - cash;
        p.bank -= pay - cash;
      }
      const msg = `交出 ${pay} 元，分到 ${credit} 元，${pay === credit ? "收支相抵" : (credit > pay ? "多了 " : "少了 ") + Math.abs(credit - pay) + " 元"}。`;
      p.notes.push("均富 · " + msg);
      return p.name + " " + msg;
    })
    .join(" ｜ ");
}
export function resolveCards(g, log) {
  g.announcements = [];
  for (const { id, target, user } of g.deferred) {
    if (id === "equal_wealth") {
      const msg = "均富 · " + equalWealth(g.players, g);
      g.announcements.push(msg);
      log.unshift(msg);
    } else if (id === "shuffle") {
      const a = g.players[user],
        b = g.players[target];
      if (a.stay || b.stay) {
        give(a, cards.shuffle);
        a.notes.push("有人已经住进建筑，换位取消，换位卡已退回");
        continue;
      }
      for (const k of ["pos", "from", "direction", "forcedTurn"])
        [a[k], b[k]] = [b[k], a[k]];
      log.unshift(a.name + " 与 " + b.name + " 交换位置");
    } else if (id === "boom") {
      (g.streets[target].raise ??= {})[user] = g.round + 7;
    } else if (id === "rent_control") g.streets[target].closed = g.round + 7;
  }
  g.deferred = [];
  for (const p of g.players) {
    p.turtle = p.slowDay;
    p.slowDay = null;
    p.teleported = false;
    p.moveId = "";
  }
}
