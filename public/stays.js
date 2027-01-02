import { cityFor, facilities } from "./city.js";
export { facilities };
export const nightsLeft = (g, p) =>
  p.stay
    ? Math.max(0, p.stay.until - Math.max(p.stay.entered + 1, g.round))
    : 0;
export const resting = (g, p) =>
  p.hotelDay === g.round || p.stay?.until > g.round;
export const stateName = (p) => facilities[p.stay?.type]?.state || "住宿";
export function admit(g, p, type, days) {
  const { name, state } = facilities[type];
  const gate =
    g.board.find((t) => t.civic === type)?.parcel ?? facilities[type].gate;
  const until = Math.max(g.round + days + 1, p.stay?.until || 0);
  p.stay = { gate, type, until, entered: g.round };
  p.pos = gate;
  delete p.forcedTurn;
  p.direction = p.from = p.visit = null;
  p.managed = true;
  p.remaining = 0;
  return `你要在${name}${state} ${days} 天，期间不能移动。第 ${until} 天从${name}门口出发。`;
}

export function checkout(g, p) {
  if (p.stay && p.stay.until <= g.round) {
    const { gate, type } = p.stay;
    p.pos = gate;
    if (type === "hotel") {
      const { neighbors, tiles } = cityFor(g),
        links = neighbors[gate],
        from = p.stay.from ?? p.from;
      p.from = links.includes(from) ? from : null;
      const options = links.filter((i) => i !== p.from);
      const straight = (i) => {
        if (p.from == null) return 0;
        const a = tiles[p.from],
          b = tiles[gate],
          c = tiles[i];
        return (
          ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)) /
          Math.hypot(c.x - b.x, c.y - b.y)
        );
      };
      p.direction = options.includes(p.stay.direction)
        ? p.stay.direction
        : (options.sort((a, b) => straight(b) - straight(a))[0] ?? links[0]);
      p.hotelExit = g.round;
    } else p.from = p.direction = null;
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
