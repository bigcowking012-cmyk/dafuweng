import { post } from "./ledger.js";

export const terms = [7, 14, 21];
export const loanLimit = (p) => 5000 * (1 + (p.privateBank?.level || 1));
export function bankQuote(p, locked = 0, n = 0) {
  const b = p.privateBank,
    paid = b && b.owner !== p.id;
  const cap = b ? 5000 * b.level : Infinity;
  const limit = (v) =>
    Math.min(cap, Math.max(0, Math.floor(paid ? (v * 40) / 41 : v)));
  const fee = paid ? Math.ceil(Math.abs(n) / 40) : 0;
  return {
    depositMax: limit(p.cash - locked),
    withdrawMax: limit(p.bank),
    cap,
    fee,
    cash: p.cash - n - (n > 0 ? fee : 0),
    bank: p.bank + n - (n < 0 ? fee : 0),
  };
}
function credit(g, b, n, label) {
  if (!n || b?.owner == null) return;
  const owner = g.players[b.owner];
  post(g, owner, 0, n, b.name + " · " + label, "地产");
  owner.notes.push(b.name + " · " + label + "，存款增加 " + n + " 元。");
}
export function transferFunds(g, p, n, locked) {
  const q = bankQuote(p, locked, n);
  if (!Number.isSafeInteger(n) || !n || n > q.depositMax || -n > q.withdrawMax)
    return false;
  post(g, p, -n, n, n > 0 ? "存入银行" : "提取现金", "转账");
  if (q.fee) {
    post(
      g,
      p,
      n > 0 ? -q.fee : 0,
      n < 0 ? -q.fee : 0,
      p.privateBank.name + " · 手续费",
      "转账",
    );
    credit(g, p.privateBank, q.fee, p.name + "的存取手续费");
  }
  return true;
}
export const interest = (principal, days) =>
  Math.ceil((principal * days) / 350);
export function earlyPrice(g, l) {
  const days = Math.max(1, Math.min(l.term, g.round - l.issued));
  return Math.max(0, l.amount - l.interest + interest(l.principal, days));
}
export function borrow(g, p, n, term) {
  if (
    p.visit !== "bank" ||
    p.remaining ||
    p.loan ||
    !Number.isSafeInteger(n) ||
    n % 1000 ||
    n < 1000 ||
    n > loanLimit(p) ||
    !terms.includes(term)
  )
    return false;
  const fee = interest(n, term);
  p.loan = {
    name: p.privateBank?.name || "中立银行",
    owner: p.privateBank?.owner,
    principal: n,
    issued: g.round,
    due: g.round + term,
    interest: fee,
    amount: n + fee,
    term,
  };
  post(g, p, n, 0, p.loan.name + " · 贷款到账", "贷款");
  p.notes.push(
    "贷款到账 " +
      n +
      " 元，第 " +
      p.loan.due +
      " 天还 " +
      p.loan.amount +
      " 元。",
  );
  return true;
}
export function repay(g, p, locked, automatic = false) {
  const l = p.loan;
  if (!l || (!automatic && p.visit !== "bank")) return false;
  const n = automatic ? l.amount : earlyPrice(g, l);
  if (!automatic && n > Math.max(0, p.cash - locked)) return false;
  post(
    g,
    p,
    -n,
    0,
    l.name + (automatic ? " · 自动偿还贷款" : " · 提前还清贷款"),
    "贷款",
  );
  credit(
    g,
    l,
    Math.floor(Math.max(0, n - l.principal) / 2),
    p.name + "的贷款利息分成",
  );
  p.notes.push(l.name + "已从你的现金中扣除 " + n + " 元，贷款还清了。");
  p.loan = null;
  return true;
}
