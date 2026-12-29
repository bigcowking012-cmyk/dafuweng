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

export function addCoverage(g, p, days) {
  const before = p.cover;
  p.cover = Math.max(g.round - 1, before) + days;
  return coverageChange(g.round, before, p.cover);
}
