// Original 48-unit pictograms shared by the bag, shop and gain animation.
const ink = "#173552",
  gold = "#ffc03d",
  rose = "#ff6a52",
  blue = "#54c4fc",
  sea = "#36cfab",
  cream = "#fff9df",
  mauve = "#b493ff";
const path = (d, fill = "none", stroke = ink, size = 2.4) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${size}"/>`;
const dot = (x, y, r, fill, stroke = ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`;
const rect = (x, y, w, h, fill, r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${ink}" stroke-width="2.4"/>`;
const group = (tr, body) => `<g transform="${tr}">${body}</g>`;
const die = (x, y, a, color) =>
  group(
    `translate(${x} ${y}) rotate(${a})`,
    rect(-11, -11, 22, 22, color, 5) +
      dot(-5, -5, 1.5, ink) +
      dot(0, 0, 2, rose) +
      dot(5, 5, 1.5, ink),
  );
const coin = (x, y) =>
  dot(x, y, 9, gold) + path(`M${x - 3} ${y + 1}l5 -5`, cream, cream, 3);
const home =
  path("M10 21v18h28V20L24 9Z", cream) +
  path("M4 22L24 5l20 17-4 4L24 13 8 26Z", rose) +
  rect(20, 26, 8, 13, blue, 1);
const ticket = (color, sign) =>
  group(
    "rotate(-13 24 24)",
    path("M5 11H43V19Q34 24 43 29V37H5V29Q14 24 5 19Z", color) + sign,
  );
const percent =
  path("M19 29l10-10", cream, ink, 3) +
  dot(19, 19, 1.5, cream) +
  dot(29, 29, 1.5, cream);
const badge = path(
  "M24 4Q34 11 41 10V21Q41 36 24 44Q7 36 7 21V10Q15 11 24 4Z",
  blue,
);
const arrow = path("M15 24l9-11 9 11h-6v10h-6V24Z", gold);
const graph = (down) =>
  rect(4, 7, 40, 33, cream) +
  path("M11 15V34H37") +
  path(
    down ? "M12 17l8 7 6-4 10 11m-9 0h9V22" : "M12 29l9-9 5 5 10-12m-8 0h8v9",
    "none",
    down ? ink : rose,
    4,
  );
const hammer = group(
  "rotate(36 24 24)",
  rect(21, 15, 6, 29, gold, 2) +
    rect(10, 7, 28, 13, "#c37a42", 2) +
    path("M16 9v9M32 9v9", gold, gold, 3),
);
const mini = (body) => group("translate(17 16) scale(.64)", body);
const features = {
  remote_dice:
    die(17, 29, -13, cream) +
    rect(28, 17, 13, 25, blue) +
    dot(34.5, 24, 2, rose) +
    path("M31 32h7M34 29v6M28 12q6-6 12 0M24 7q10-9 20 0"),
  double_dice: die(17, 17, -16, gold) + die(30, 31, 17, cream),
  half_rent: ticket(gold, percent),
  turn: path(
    "M38 39V21C38 3 12 3 12 21H5L16 35 27 21H20C20 13 30 13 30 21V39Z",
    sea,
  ),
  navigation:
    dot(24, 24, 19, cream) +
    path("M10 38l9-20 19-9-9 20Z", rose) +
    path("M10 38l9-20 10 11Z", blue) +
    dot(24, 24, 2, cream),
  parity_dice:
    die(14, 27, 0, blue) +
    rect(23, 9, 21, 22, cream) +
    dot(29, 15, 1.5, ink) +
    dot(38, 15, 1.5, ink) +
    dot(29, 25, 1.5, ink) +
    dot(38, 25, 1.5, ink),
  building_coupon: ticket(sea, path("M15 20h18M24 16v15M17 31h14M29 20v6")),
  acceleration:
    path("M26 3L9 27h13l-4 18L40 19H26l6-16Z", gold) +
    path("M4 14h8M3 20h5M31 36h9", "none", rose, 3),
  pickup:
    path("M7 9v18a17 17 0 0034 0V9H30v18a6 6 0 01-12 0V9Z", rose) +
    path("M7 17h11M30 17h11") +
    dot(24, 7, 4, gold),
  insurance: badge + path("M20 14h8v7h7v7h-7v7h-8v-7h-7v-7h7Z", cream),
  consumption_coupon: ticket(
    rose,
    path("M15 28Q24 8 33 28ZM14 31h20M23 17h2", cream),
  ),
  worker:
    dot(24, 27, 15, "#ffce93") +
    path("M6 23q4-21 18-17 15-3 18 17H6M20 7v10m8-10v10M4 23h40", gold) +
    path("M18 29v1m12-1v1m-9 5q3 3 6 0"),
  buy_coupon: home + coin(36, 34),
  free_pass:
    rect(7, 4, 34, 40, sea, 6) + path("M14 24l7 7 14-16", "none", cream, 5),
  shield:
    badge +
    path("M24 5v37Q9 34 8 22V11Z", mauve) +
    path("M24 13l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z", gold),
  roadblock:
    path("M10 42L20 7h8l10 35Z", rose) +
    path("M16 20h16l3 10H13Z", cream) +
    rect(5, 38, 38, 6, gold, 2),
  mine:
    path("M27 16q0-10 9-9M38 4l-3 8 9-2", gold) +
    dot(21, 28, 15, "#455170") +
    dot(16, 22, 4, cream, cream) +
    path("M34 23l7 7m0-7-7 7", "none", rose, 4),
  sweeper:
    path("M24 5v11M6 29H3m39 0h3") +
    dot(24, 6, 3, rose) +
    rect(6, 13, 36, 24, blue, 8) +
    rect(11, 19, 26, 11, ink) +
    dot(18, 24, 2, gold, gold) +
    dot(30, 24, 2, gold, gold) +
    rect(9, 36, 30, 6, cream),
  turtle:
    dot(38, 21, 7, sea) +
    path("M10 29l-6 9h9l4-8m9-1 2 10h9l-6-10", sea) +
    path("M3 29q12-36 31 0Z", "#91ce45") +
    path("M14 15l-1 8 9 4 7-6M13 23l-6 1") +
    dot(39, 19, 1, ink),
  remodel: home + mini(hammer),
  stay:
    dot(24, 24, 19, rose) +
    rect(15, 14, 6, 20, cream, 1) +
    rect(27, 14, 6, 20, cream, 1),
  emergency_withdrawal:
    rect(4, 9, 40, 30, sea) +
    rect(9, 15, 30, 7, ink) +
    path("M14 19h20v24H14Z", cream) +
    coin(24, 31),
  property_insurance: home + mini(badge),
  boom:
    rect(5, 29, 9, 12, blue) +
    rect(19, 22, 9, 19, sea) +
    rect(33, 15, 9, 26, gold) +
    path("M5 22L17 9l8 5L39 4m-7 0h7v7", "none", rose, 3),
  rent_control:
    home + rect(4, 21, 40, 13, rose) + path("M13 27h22", "none", cream, 4),
  demolition:
    path("M7 39l23-26 6 5-24 26Z", gold) +
    group("rotate(38 31 15)", rect(16, 7, 29, 14, "#94b1cc", 1)) +
    path("M8 9l5 6M4 20l8 1M31 34l6 6"),
  shuffle:
    path("M4 12h7Q21 12 26 27T39 35M4 35h8Q19 35 24 22T39 12", "none", ink, 5) +
    path("M32 4l12 8-12 8ZM32 27l12 8-12 8Z", gold),
  red_stock: graph(false),
  black_stock: graph(true),
  price_drop: ticket(blue, group("rotate(180 24 24)", arrow)),
  teleport:
    dot(24, 24, 19, mauve) +
    dot(24, 24, 13, ink) +
    path("M7 24h19l-4-8 15 8-15 8 4-8Z", cream, cream, 2),
  equal_wealth:
    path("M24 5v35M14 41h20M7 13h34M13 13l-9 16h18ZM35 13l-9 16h18Z", gold) +
    dot(24, 10, 5, rose),
  auction_card: hammer + rect(18, 38, 26, 6, "#da8650", 2),
  gift:
    rect(6, 18, 36, 25, rose) +
    path("M24 16C-3 15 10-8 24 16C38-8 51 15 24 16", gold) +
    rect(3, 14, 42, 10, rose) +
    rect(20, 14, 8, 29, gold, 1),
};
export const pictogram = (id) =>
  `<svg class="pict" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${features[id]}</svg>`;
export const rarityNames = ["普通", "稀有", "珍贵"];
