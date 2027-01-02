import { post } from "./ledger.js";
// cover is the last insured game day, inclusive. A day is one round.
export const insuredDays = (today, end) => Math.max(0, end - today + 1);

export function insuranceStatus(today, end) {
  const left = insuredDays(today, end);
  if (!left) return "当前未投保";
  if (left === 1) return "今天仍有保险，今天结束时到期";
  return `还剩 ${left} 天（含今天），第 ${end} 天结束时到期`;
}

export function coverageChange(today, before, end) {
  const remaining = insuredDays(today, before);
  const days = insuredDays(today, end) - remaining;
  return remaining
    ? `人身保险续保 ${days} 天，保到第 ${end} 天`
    : `人身保险从今天起保 ${days} 天，保到第 ${end} 天`;
}

export function addCoverage(g, p, days, owner) {
  const before = p.cover;
  p.cover = Math.max(g.round - 1, before) + days;
  p.policies = (p.policies || []).filter((r) => r.end >= g.round);
  p.policies.push({
    start: p.cover - days + 1,
    end: p.cover,
    owner: owner?.id,
    name: owner?.name || "公共保险",
  });
  return coverageChange(g.round, before, p.cover);
}

export function claim(g, p, n, label) {
  const segment = p.policies?.find(
    (r) => r.start <= g.round && g.round <= r.end,
  );
  const owner = g.players[segment?.owner];
  if (owner) {
    post(g, owner, 0, -n, "私人保险赔给" + p.name + " · " + label, "保险");
    owner.notes.push(
      "私人保险 · " + p.name + "的" + label + "，从你的存款赔付 " + n + " 元。",
    );
  } else g.insurance.claims += n;
  post(g, p, 0, n, (owner?.name || "公共保险") + "赔付 · " + label, "保险");
}
