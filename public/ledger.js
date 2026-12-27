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
