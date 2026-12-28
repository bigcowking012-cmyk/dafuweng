// Public buildings face existing promenade spaces; no extra step in the graph.
export const facilities = {
  hospital: { gate: 116, name: "海湾医院", state: "住院" },
  police: { gate: 125, name: "警察局", state: "拘留" },
};
export const nightsLeft = (g, p) =>
  p.stay
    ? Math.max(0, p.stay.until - Math.max(p.stay.entered + 1, g.round))
    : 0;
export const resting = (g, p) =>
  p.hotelDay === g.round || p.stay?.until > g.round;
export const stateName = (p) => facilities[p.stay?.type]?.state || "住宿";
export function admit(g, p, type, days) {
  const { name, gate, state } = facilities[type];
  const until = Math.max(g.round + days + 1, p.stay?.until || 0);
  p.stay = { gate, type, until, entered: g.round };
  p.pos = gate;
  p.direction = p.from = p.visit = null;
  p.managed = true;
  p.remaining = 0;
  return (
    name +
    " · " +
    state +
    days +
    "天（第" +
    (g.round + 1) +
    (days > 1 ? "～" + (until - 1) : "") +
    "天） · 第" +
    until +
    "天从门口出发"
  );
}
export function checkout(g, p) {
  if (p.stay && p.stay.until <= g.round) {
    const { gate, type } = p.stay;
    p.pos = gate;
    p.from = p.direction = null;
    p.released = { day: g.round, type };
    if (type === "hotel")
      p.checkout = {
        day: g.round,
        name: g.board[p.hotelSite]?.name || "大酒店",
      };
    p.notes.push(
      type === "hotel"
        ? "退房 · 恢复行动"
        : (type === "hospital" ? "已出院" : "已解除拘留") +
            " · 从" +
            facilities[type].name +
            "门口出发",
    );
    delete p.stay;
  }
}
