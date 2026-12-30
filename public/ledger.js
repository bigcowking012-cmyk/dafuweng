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
// Basis points, like stockRates. Keep the existing rounding on net proceeds.
export const factorySellRate = 500;
export const proceeds = (n, price) =>
  Math.floor(n * price * (1 - factorySellRate / 10000));
export function receipt(g, p, f, filled, amount, fee, rate) {
  const rows = (p.fills ??= []);
  rows.unshift({
    stock: !Number.isInteger(f.id),
    day: g.round,
    name: f.name,
    filled,
    amount,
    fee,
    rate: rate ?? (filled < 0 ? factorySellRate : 0),
  });
  if (rows.length > 40) rows.pop();
}
export const stocksOnly = (g) => g.stocks.map((f, i) => ["s" + i, f]);
export const spendable = (g, p) => Math.max(0, p.bank);
export function operatingDebit(g, owner, value, label) {
  post(g, owner, 0, -value, label, "地产");
}
