// Record the exact account legs at the point of settlement, not snapshot differences.
export function post(g, p, cash, bank, label, group = "其他") {
  if (!cash && !bank) return;
  p.cash += cash;
  p.bank += bank;
  entry(g, p, cash, bank, label, group);
}
export function entry(g, p, cash, bank, label, group) {
  const list = (p.ledger ??= []);
  list.unshift({ day: g.round, label, cash, bank, group });
  if (list.length > 100) list.pop();
}
export function account(p, k) {
  return ((p.investments ??= {})[k] ??= { paid: 0, returned: 0, dividends: 0 });
}
export const proceeds = (n, price) => Math.floor(n * price * 0.95);
export function receipt(g, p, f, want, filled, amount, reason = "") {
  const rows = (p.fills ??= []);
  rows.unshift({
    instant: Number.isInteger(f.id),
    day: g.round,
    name: f.name,
    want,
    filled,
    amount,
    reason,
  });
  if (rows.length > 40) rows.pop();
}
export const stocksOnly = (g) => g.stocks.map((f, i) => ["s" + i, f]);
export const reserve = (g, p) =>
  stocksOnly(g).reduce(
    (v, [k, f]) => v + Math.max(0, p.orders[k] || 0) * f.price,
    0,
  );

export const spendable = (g, p) => Math.max(0, p.bank - reserve(g, p));
// Release only whole buy units required to cover a withdrawal or an operating debit.
export function buyCuts(g, p, need = 0) {
  let short = reserve(g, p) + need - Math.max(0, p.bank);
  const cuts = [];
  const buys = stocksOnly(g)
    .filter(([k]) => p.orders[k] > 0)
    .sort(([a, f], [b, h]) => p.orders[b] * h.price - p.orders[a] * f.price);
  for (const [k, f] of buys) {
    if (short <= 0) break;
    const n = Math.min(p.orders[k], Math.ceil(short / f.price));
    cuts.push({ k, name: f.name, n });
    short -= n * f.price;
  }

  return cuts;
}
export function trimBuys(p, cuts, reason) {
  for (const { k, n, name } of cuts) {
    p.orders[k] -= n;
    p.notes.push(reason + " · 撤销 " + name + " 买入 " + n + " 份");
  }
  return !!cuts.length;
}
export function operatingDebit(g, owner, value, label) {
  if (!value) return;
  post(g, owner, 0, -value, label, "地产");
  if (owner.bank < reserve(g, owner))
    trimBuys(owner, buyCuts(g, owner), "经营支出占用预留");
}
