import { pictogram } from "./icons.js";
import { cast } from "./actors.js";

// The sheet is only decorative. Headings, countdowns and amounts stay in the DOM.
export const scenes = [
  "auction",
  "sealed",
  "won",
  "refund",
  "weekly",
  "podium",
];
export function panorama(name) {
  const index = scenes.indexOf(name);
  if (index < 0) return "";
  return `<div class="panorama" data-scene="${name}" style="--col:${(index % 2) * 100}%;--row:${Math.floor(index / 2) * 50}%" aria-hidden="true"></div>`;
}

// A small, reusable harbor stage for the cast and personal event vignettes.
export function bay(dusk = false) {
  const light = dusk ? "#ffd8ac" : "#fffcda",
    shade = dusk ? "#6e709c" : "#4cb8c7";
  return `<svg class="stageBay" viewBox="0 0 480 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
 <circle cx="310" cy="90" r="73" fill="${light}" opacity=".44"/>
 <circle cx="310" cy="90" r="61" fill="${light}"/>
 <path d="M-6 73Q5 52 27 62C40 35 75 37 81 54Q95 48 102 65Q123 63 133 73M350 60Q350 46 374 48C388 20 419 24 425 43Q450 39 450 54Q465 49 480 60" fill="white" opacity=".8"/>
 <path d="M0 93Q46 74 91 92T200 103T309 107Q379 65 480 85V135H0Z" fill="${shade}"/>
 <g fill="${dusk ? "#495985" : "#309da0"}"><path d="M0 110L85 98L146 111L238 121L330 108L480 94V134H0Z"/>
 ${[9, 42, 73, 88, 114, 339, 372, 410, 442, 456].map((x, i) => `<path d="M${x} 117v-${16 + (i % 3) * 10}h${12 + (i % 4) * 4}V117Z"/>`).join("")}</g>
 <path d="M0 121H480V190H0Z" fill="${dusk ? "#43639a" : "#299ebf"}"/>
 <path d="M0 136Q48 123 133 137T333 145T490 133V190H0Z" fill="${dusk ? "#5494b3" : "#43d2d5"}"/>
 <path stroke="${light}" stroke-width="3" d="M0 121h480M20 147h31m5 0h9m100 11h36m102-29h50m14 7h76m-99 34h43m50-9h17M80 176h32" opacity=".75" stroke-linecap="round"/>
 <g stroke="#245274" stroke-width="3" stroke-linejoin="round">
 <path fill="#84c074" d="M340 126l29-15 24 2 16-9 31 3 29 19Z"/>
 <path fill="#fff4d1" d="M397 114l7-60h17l7 60Z"/>
 <path fill="#f16a55" stroke="none" d="M404 61l18 8 1 11-21-9Zm-3 22 24 10 1 11-26-11Z"/>
 <path fill="#ffd252" d="M403 54V39h19v15Z"/><path fill="#ed5e48" d="M398 39l14-12 15 12Z"/>
 <path stroke-width="5" d="M398 55h29M412 105v7"/>
 <path fill="#f16d48" d="M50 140h56l-10 10H58Z"/><path fill="#fff9d7" d="M81 86l-26 48h26ZM87 97l17 37H87Z"/>
 <path fill="none" stroke-linecap="round" d="M132 42q9-4 14 4 6-10 16-8M180 56q6-3 12 3 3-7 10-6"/>
 </g></svg>`;
}

export const emblem = {
  city_expropriation: "demolition",
  citywide_expropriation: "demolition",
  forced_auction: "auction_card",
  found_cash: "coins",
  bonus: "coins",
  tax_refund: "coins",
  inheritance: "coins",
  jackpot: "coins",
  deposit_bonus: "coins",
  investment_subsidy: "red_stock",
  renovation: "remodel",
  rare_card: "gift",
  insurance_gift: "insurance",
  travel_bonus: "acceleration",
  found_item: "gift",
  shopping_discount: "consumption_coupon",
  lost_wallet: "bill",
  pocket_money: "coins",
  construction_gift: "building_coupon",
  street_cleanup: "sweeper",
  neighbor_gift: "gift",
  port_trespass: "roadblock",
  loan_relief: "coins",
  hardship_aid: "coins",
  business_renovation: "remodel",
  investment_loss: "black_stock",
  item_exchange: "shuffle",
  neighborhood_build: "worker",
  street_promotion: "boom",
  business_inspection: "tools",
  forged_permit: "roadblock",
  stock_award: "red_stock",
  equipment_damage: "tools",
  smuggling_arrest: "roadblock",
  vacant_land_auction: "auction_card",
  property_swap: "shuffle",
  bay_postcard: "navigation",
  ferry_notice: "navigation",
  lighthouse_relay: "gift",
  civic_award: "coins",
  neighborhood_gift: "gift",
  bank_draw: "coins",
  transit_gift: "double_dice",
  property_service: "tools",
  cash_to_bank: "coins",
  bank_to_cash: "coins",
  fine: "bill",
  repair: "tools",
  dinner: "meal",
  cash_tax: "bill",
  bank_fee: "bill",
  property_damage: "leak",
  lost_card: "lost",
  fall: "aid",
  crash: "aid",
  traffic_delay: "roadblock",
  save_cash: "coins",
  ordinary_day: "navigation",
};
const coin = `<circle r="17" fill="#ea872b"/><circle cy="-2" r="16" fill="#ffda4d"/><circle cy="-2" r="12" fill="#ffa925" stroke="#ffeb82"/><path d="M-5-8l5 6 5-6M0-2v8m-5-6H5M-5 4H5" fill="none" stroke="#904224"/>`;
const drawings = {
  coins: `<g transform="translate(30 27) rotate(15) scale(.78)">${coin}</g><g transform="translate(17 31) scale(.82)">${coin}</g><g transform="translate(23 17) scale(.83)">${coin}</g>`,
  bill: `<path fill="#fff9da" d="M6 5h30v37l-5-3-5 3-5-3-5 3-5-3-5 3Z"/><path d="M12 12h17M12 19h8m-8 7h6"/><g transform="translate(32 30) scale(.75)">${coin}</g>`,
  aid: '<rect x="16" y="5" width="16" height="11" rx="4" fill="#60cbeb"/><rect x="3" y="12" width="42" height="30" rx="6" fill="#fff7d6"/><path fill="#ed4b44" stroke="none" d="M20 16h8v7h7v8h-7v7h-8v-7h-7v-8h7Z"/>',
  tools:
    '<path fill="#91e1ff" d="M8 35l17-16q-5-16 11-15l-5 7 6 6 7-6q0 14-13 13L15 42Q5 47 8 35Z"/><circle cx="13" cy="37" r="2" fill="white"/>',
  meal: '<path fill="#ffd784" d="M3 23h42Q35 45 24 40Q9 41 3 23Z"/><path fill="#ed5e48" d="M5 29h38l-6 7H11Z"/><path fill="none" d="M14 18q-4-4 0-10M24 18q-4-4 0-10M34 18q-4-4 0-10"/>',
  leak: '<path fill="#fff4dc" d="M9 21h29v20H9Z"/><path fill="#ff7c52" d="M3 21L23 4l20 17-4 5-16-13L7 26Z"/><path fill="#3ccafb" d="M33 21q-19 22 0 23 19-1 0-23Z"/>',
  lost: '<path fill="#fff3ae" d="M6 8l27-3 5 35-28 3Z"/><path fill="none" d="M17 17c-1-11 19-7 12 2q-6 4-5 7m0 5v1"/><path d="M1 22h8M4 29h10"/>',
};
// Indices refer to the 4 x 10 atlas produced by scripts/art-pack.mjs.
// A shared scene never determines a payout, injury or character.
const scenesByStory = {
  city_expropriation: 29,
  citywide_expropriation: 29,
  forced_auction: 29,
  found_cash: 14,
  bonus: 10,
  tax_refund: 36,
  inheritance: 12,
  jackpot: 8,
  deposit_bonus: 36,
  investment_subsidy: 37,
  renovation: 38,
  rare_card: 39,
  insurance_gift: 2,
  travel_bonus: 3,
  fine: 31,
  repair: 15,
  dinner: 19,
  cash_tax: 8,
  bank_fee: 9,
  property_damage: 7,
  lost_card: 39,
  fall: 30,
  crash: 30,
  traffic_delay: 3,
  save_cash: 36,
  ordinary_day: 22,
  found_item: 39,
  shopping_discount: 39,
  lost_wallet: 6,
  pocket_money: 9,
  construction_gift: 38,
  street_cleanup: 23,
  neighbor_gift: 22,
  port_trespass: 31,
  loan_relief: 36,
  hardship_aid: 8,
  business_renovation: 38,
  investment_loss: 37,
  item_exchange: 39,
  neighborhood_build: 38,
  street_promotion: 39,
  business_inspection: 39,
  forged_permit: 31,
  stock_award: 37,
  equipment_damage: 15,
  smuggling_arrest: 31,
  vacant_land_auction: 29,
  property_swap: 28,
  bay_postcard: 27,
  ferry_notice: 14,
  lighthouse_relay: 27,
  vehicle_loss_ebike: 32,
  vehicle_loss_car: 33,
  vehicle_gift_ebike: 34,
  vehicle_gift_car: 35,
};
for (const [group, ids] of Object.entries({
  N: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  S: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
  A: [13, 7, 9, 37, 22, 27, 36, 12, 36, 37, 37, 29],
  B: [10, 10, 14, 23, 13, 6, 30, 31, 31, 31, 27, 14],
  C: [14, 19, 38, 7, 21, 22, 0, 19, 9, 38, 19, 38],
  D: [1, 30, 18, 23, 18, 39, 16, 39, 15, 29, 38, 38],
  E: [19, 28, 27, 19, 39, 28, 16, 3, 3, 17, 39, 18],
}))
  ids.forEach((scene, i) => {
    scenesByStory[group + String(i + 1).padStart(2, "0")] = scene;
  });
const followups = {
  S01: ["navigation", "gift"],
  S02: ["meal", "bill"],
  S03: ["mail", "lost"],
  S04: ["gift", "mail"],
  S05: ["lost", "navigation"],
  S06: ["tools", "worker"],
  S07: ["stay", "mail"],
  S08: ["mirror", "parity_dice"],
  S09: ["acceleration", "bill"],
  S10: ["meal", "net"],
  S11: ["lost", "mail"],
  S12: ["coins", "mail"],
  S13: ["stay", "home"],
  S14: ["navigation", "shield"],
  S15: ["lost", "home"],
  S16: ["double_dice", "gift"],
  S17: ["mail", "lost"],
};
export function illustration(event) {
  const vehicle = event.id === "vehicle_loss" || event.id === "vehicle_gift";
  const key = vehicle
    ? event.id + "_" + event.vehicle
    : event.story?.startsWith("F_")
      ? event.id
      : (event.story ?? event.id);
  const scene = event.blocked
    ? event.id === "fall"
      ? 4
      : 5
    : event.protectedLot
      ? 28
      : scenesByStory[key];
  const item = event.blocked
    ? "shield"
    : event.protectedLot
      ? "property_insurance"
      : event.covered
        ? "insurance"
        : vehicle
          ? event.id === "vehicle_loss"
            ? event.vehicle
            : "gift"
          : (followups[key]?.[event.part - 2] ?? emblem[event.id]);
  return { scene, item };
}
export function storyBackdrop(scene) {
  if (!Number.isInteger(scene)) return "";
  return `<div class="storyScene" data-scene="${scene}" aria-hidden="true" style="background-position:${((scene % 4) * 100) / 3}% ${(Math.floor(scene / 4) * 100) / 9}%"></div>`;
}
export function fateArt(event) {
  const { scene, item } = illustration(event);
  const symbol = drawings[item]
    ? `<svg viewBox="0 0 48 48" stroke="#203451" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${drawings[item]}</svg>`
    : pictogram(item);
  return `<div aria-hidden="true" class="fateArt">${storyBackdrop(scene) || bay(event.tone === 1)}<canvas width="256" height="288"></canvas><i>${symbol}</i></div>`;
}
export function drawReaction(canvas, role, tone) {
  canvas
    .getContext("2d")
    .drawImage(cast[role]("down", ["happy", "sad", "idle"][tone]), 0, 0);
}
