import { setupGame as game } from "../public/game.js";
// Legacy accounting scenarios use a fixed balance independent of seat count.
export function fixedFunds(...args) {
  const g = game(...args);
  for (const p of g.players)
    Object.assign(p, { cash: 15000, bank: 12000, opening: 27000 });
  return g;
}
