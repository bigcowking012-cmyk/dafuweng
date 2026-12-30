import { deliver } from "./city.js";
import { finishLanding } from "./game.js";
// Only wall clocks pause. In-game dates (loans, insurance, stories) are unchanged.
export function shiftTimers(g, elapsed) {
  for (const a of Object.values(g.auctions)) a.end += elapsed;
  if (g.sale) g.sale.next += elapsed;
  if (g.swap) g.swap.end += elapsed;
  for (const p of g.players) {
    if (p.project != null) deliver(g, p);
    if (p.choice) p.choice.end += elapsed;
    if (p.rentDue) p.rentDue.end += elapsed;
    if (p.navEnd) p.navEnd += elapsed;
    if (p.landedAt) p.landedAt += elapsed;
    if (p.rolledAt) p.rolledAt += elapsed;
    if (!g.over) finishLanding(g, p, Date.now());
  }
}
