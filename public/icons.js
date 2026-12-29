// Original SVG drawings. Flat facets keep their colours in the small map and
// inventory slots. No fragment IDs, so the same art can appear many times.
const ink = "#1e2949",
  white = "#fffef6",
  cream = "#fff1bb",
  red = "#ff4b51",
  cherry = "#c42352",
  coral = "#ff7a52",
  gold = "#ffbf22",
  sun = "#ffe359",
  amber = "#ef7820",
  sea = "#18cead",
  mint = "#76f4d5",
  pine = "#11877d",
  cyan = "#60dcff",
  blue = "#248be8",
  night = "#33568c",
  violet = "#8862ef",
  lilac = "#ca9fff";
const path = (d, fill, stroke = ink, width = 2.6) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const facet = (d, color) => path(d, color, "none");
const line = (d, color = ink, width = 2.5) => path(d, "none", color, width);
const shine = (d) => line(d, white, 2.3);
const circle = (x, y, r, fill, stroke = "none", s = 2.4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${s}"/>`;
const box = (x, y, w, h, r, fill, stroke = ink, s = 2.6) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${s}"/>`;
const at = (x, y, angle, body, scale = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${body}</g>`;
const star =
  path("M0-11L3-4L11-3L5 2L7 10L0 6L-7 10L-5 2L-11-3L-3-4Z", gold, ink, 2) +
  facet("M0-9L2-3L8-2L0 1L-4 6L-3 1L-8-2L-2-3Z", sun);
const coin =
  circle(0, 0, 10, gold, ink) +
  circle(0, 0, 6.5, sun, amber, 2) +
  line("M-2 3L2-3", amber, 3) +
  shine("M-7-3Q-6-6-3-7");
function die(base, face, pips) {
  return (
    box(-12, -11, 24, 25, 6, base) +
    box(-10.7, -9.7, 21.4, 18.8, 5, face, "none") +
    shine("M-8-4Q-8-7-5-7h3") +
    pips.map(([x, y]) => circle(x, y, 2.35, ink)).join("")
  );
}
const three = [
    [-5, -4],
    [0, 0],
    [5, 4],
  ],
  four = [
    [-5, -4],
    [5, -4],
    [-5, 4],
    [5, 4],
  ];
const ticket = (base, back, sign) =>
  at(
    24,
    24,
    -16,
    path(
      "M-20-12Q-20-14-18-14H18Q20-14 20-12V-5A5 5 0 0 0 20 5V12Q20 14 18 14H-18Q-20 14-20 12V5A5 5 0 0 0-20-5Z",
      base,
    ) +
      facet("M-18 8Q-3 14 18 6V12H-18Z", back) +
      shine("M-17-7V-11H-6") +
      line("M11-12v3M11-5v3M11 2v3M11 9v3", ink, 1.7) +
      sign,
    0.95,
  );
const crest = (rim, body, facetColor) =>
  path("M24 3Q34 10 42 9V21Q42 36 24 45Q6 36 6 21V9Q15 10 24 3Z", rim) +
  path(
    "M24 9Q32 14 37 14V21Q37 32 24 39Q11 32 11 21V14Q17 14 24 9Z",
    body,
    ink,
    2,
  ) +
  facet("M24 10Q31 15 36 15V21Q36 31 24 38Z", facetColor) +
  shine("M9 16v6M13 11l5-2");
const cottage =
  box(7, 19, 34, 23, 2, cream) +
  facet("M8.3 26L24 13L39.7 26V33L24 21L8.3 33Z", gold) +
  box(31, 7, 7, 13, 1, amber) +
  path("M2 22L21 6Q24 3 27 6L46 22L41 27L24 13L7 27Z", red) +
  shine("M9 20L21 10") +
  box(13, 28, 10, 14, 1, blue) +
  box(27, 28, 8, 8, 1, cyan) +
  circle(20, 35, 1.3, sun);
const gavel = at(
  25,
  18,
  39,
  box(-4, 1, 8, 31, 3, amber) +
    line("M-1 8V28", gold, 3) +
    box(-14, -7, 28, 14, 3, "#99503b") +
    box(-15, -9, 7, 18, 2, gold) +
    box(8, -9, 7, 18, 2, gold) +
    line("M-5-3h10", "#ff9663", 3) +
    shine("M-12-6v4M11-6v4"),
);
const robot = (shell, shade, eyes) =>
  box(3, 21, 42, 13, 4, shade) +
  box(7, 13, 34, 28, 9, shell) +
  facet("M9 29Q11 37 39 32Q38 40 29 40H17Q9 40 9 29Z", shade) +
  box(11, 21, 26, 13, 6, ink) +
  line("M18 26v3M30 26v3", eyes, 3.6) +
  shine("M12 18l3-2");
const graph = (down) =>
  box(4, 5, 40, 38, 6, down ? night : red) +
  box(8, 10, 32, 28, 3, down ? ink : "#ffefe0", "none") +
  line(
    "M12 32V22M18 32V17M24 32V23M30 32V17M36 32V23",
    down ? "#435782" : "#ffbfa6",
    3,
  ) +
  path(
    down
      ? "M8 17L12 12L21 21L26 16L35 24L40 19V35H24L29 30L26 26L21 31Z"
      : "M8 29L20 17L25 22L31 16L26 11H40V26L36 22L25 33L20 28L14 34Z",
    down ? mint : red,
    down ? white : ink,
    1.9,
  ) +
  shine("M9 8h7");
const features = {
  ebike:
    [11, 37]
      .map((x) => circle(x, 35, 8, ink) + circle(x, 35, 4, cream))
      .join("") +
    path(
      "M5 27Q13 19 22 28H28L25 10H31L39 26Q29 27 28 35H17Q15 25 5 27Z",
      sea,
    ) +
    box(6, 18, 15, 5, 2, coral) +
    box(21, 8, 12, 5, 2, cyan) +
    path("M31 12H45L42 22H33Z", gold) +
    shine("M35 15h6"),
  car:
    box(7, 29, 8, 13, 3, ink) +
    box(33, 29, 8, 13, 3, ink) +
    path("M3 33V22L9 19L13 9Q24 5 35 9L39 19L45 22V33Q24 39 3 33Z", gold) +
    path("M11 19L15 11H33L37 19Z", cyan) +
    shine("M19 13l-3 4") +
    circle(11, 26, 4, white, ink) +
    circle(37, 26, 4, white, ink) +
    box(18, 28, 12, 4, 2, ink),
  tiny_dice:
    at(17, 19, -16, die(blue, white, three)) +
    at(
      35,
      28,
      28,
      box(-5, -11, 10, 15, 5, gold) + circle(0, 10, 4, amber, ink),
    ) +
    circle(13, 39, 4, sea, ink),
  net:
    line("M8 41L26 21", ink, 9) +
    line("M8 41L26 21", amber, 4) +
    circle(29, 18, 15, mint, ink) +
    line(
      "M18 11L34 27M17 19L26 28M24 6L40 22M18 25L36 7M26 29L41 14",
      pine,
      1.6,
    ) +
    at(30, 17, 12, star, 0.94),
  bell:
    box(4, 34, 40, 8, 4, blue) +
    path("M7 32Q8 16 24 16T41 32Z", gold) +
    box(19, 10, 10, 6, 2, amber) +
    shine("M13 27Q15 22 20 22") +
    line("M5 9L10 14M13 4L15 9M38 15L44 9", cherry, 3),
  mail:
    box(4, 15, 40, 26, 4, cyan) +
    at(24, 15, -4, coin, 1.2) +
    path("M4 18L24 31L44 18V39H4Z", white) +
    line("M6 37L17 28M42 37L31 28", blue) +
    circle(24, 32, 5, red, ink),
  brake:
    box(20, 19, 8, 26, 2, night) +
    at(24, 19, 45, box(-14, -14, 28, 28, 4, gold)) +
    line("M24 10V28M15 19H33", ink, 5) +
    line("M4 34H14M8 40H14M34 34H44M34 40H40", cherry, 3),
  checkout:
    at(
      18,
      24,
      18,
      box(-11, -20, 22, 40, 6, sea) +
        circle(0, -10, 5, white, ink) +
        line("M-5 11H6", pine),
    ) +
    circle(33, 29, 10, sun, ink) +
    line("M33 12v4M45 17l-3 4M20 16l3 4", amber, 3) +
    box(21, 36, 24, 6, 3, coral),
  crane:
    line("M8 41V8H42M8 13L23 4L36 10", ink, 7) +
    line("M8 41V8H42", gold, 3) +
    line("M30 10V19M19 30L30 18L41 30") +
    box(20, 29, 20, 14, 2, cream) +
    path("M16 31L30 20L44 31Z", coral) +
    box(27, 34, 6, 9, 1, cyan),
  barter:
    at(15, 23, -14, box(-10, -13, 20, 26, 4, sea)) +
    at(32, 25, 12, box(-10, -13, 20, 26, 4, violet) + at(0, 0, 0, star, 0.65)) +
    path("M13 7H30V3L40 9L30 15V11H13Z", sun, ink, 1.8) +
    path("M35 37H18V33L8 39L18 45V41H35Z", sun, ink, 1.8),
  home:
    path("M5 18L18 6L31 18V29H5Z", cream) +
    path("M2 19L18 4L34 19L30 22L18 12L6 22Z", red) +
    at(
      32,
      31,
      -40,
      line("M-27 0H0M-23 1V8M-16 2V7", ink, 8) +
        line("M-27 0H0M-23 1V8M-16 2V7", gold, 4) +
        circle(0, 0, 9, gold, ink) +
        circle(0, 0, 4, ink),
    ),
  mirror:
    at(
      31,
      18,
      14,
      box(-13, -16, 26, 33, 9, lilac) +
        box(-10, -13, 20, 27, 7, cyan) +
        shine("M-6 6L6-7M2 5L6 1"),
    ) +
    at(16, 30, -11, die(violet, white, three)) +
    at(30, 18, 14, die(blue, white, four), 0.67),
  reverse:
    box(3, 28, 10, 15, 1, blue) +
    box(14, 20, 11, 23, 1, cyan) +
    box(25, 32, 18, 11, 1, sea) +
    path("M35 28V18Q35 8 22 13V20L6 11L22 2V6Q45 1 43 28Z", coral) +
    line("M18 26h3M18 32h3M7 34h2M29 37h8", white, 2),
  airdrop:
    line("M5 19L19 37M43 19L29 37M18 17L22 34M30 17L26 34") +
    path(
      "M4 21Q5 3 24 3Q43 3 44 21Q37 16 31 21Q24 16 17 21Q10 16 4 21Z",
      coral,
    ) +
    path("M17 20Q17 7 24 3Q31 7 31 20Q24 16 17 20Z", cream) +
    box(13, 29, 22, 15, 3, violet) +
    box(11, 27, 26, 6, 2, lilac) +
    box(21, 27, 6, 17, 1, gold) +
    at(40, 36, 12, star, 0.5),
  remote_dice:
    at(15, 27, -13, die(blue, white, three)) +
    at(
      35,
      28,
      10,
      box(-7, -14, 14, 28, 4, cyan) +
        facet("M-5 8Q1 9 5 5V11H-5Z", blue) +
        circle(0, -7, 3.7, red, ink, 1.8) +
        line("M-3 4H3M0 1V7"),
    ) +
    line("M31 10Q36 6 41 11M28 6Q37 0 45 7", blue, 3),
  double_dice:
    at(16, 17, -18, die(amber, sun, four)) +
    at(31, 28, 15, die(cherry, "#ff8b75", three)),
  half_rent: ticket(
    gold,
    amber,
    line("M-9 7L6-7", ink, 3.6) +
      circle(-8, -5, 3, white, ink) +
      circle(4, 5, 3, white, ink),
  ),
  turn:
    path(
      "M42 41V20C42-2 11-2 11 20H3L16 35L29 20H21C21 11 31 11 31 20V41Z",
      sea,
    ) +
    facet("M6 22L16 28L26 22L16 33ZM32.4 30L40.5 23V39.6H32.4Z", pine) +
    shine("M15 15Q17 8 24 8M29 8l2 1"),
  navigation:
    circle(24, 24, 21, amber, ink) +
    circle(24, 22, 18, gold, ink, 1.7) +
    circle(24, 22, 14, white, ink, 2) +
    line("M24 9v3M24 32v3M11 22h3M34 22h3") +
    path("M10 36L18 16L38 8L30 28Z", red) +
    path("M10 36L18 16L30 28Z", blue) +
    circle(24, 22, 3, white, ink, 2),
  parity_dice: at(
    24,
    23,
    -9,
    box(-17, -16, 34, 35, 7, violet) +
      path(
        "M-10-16H10Q17-16 17-9V8Q17 14 10 14H-10Q-17 14-17 8V-9Q-17-16-10-16Z",
        cyan,
      ) +
      facet("M-14 12L14-13Q16-12 16-9V8Q16 13 10 13H-10Z", gold) +
      line("M-14 12L14-13", ink, 2) +
      circle(-7, -6, 4, red, ink, 2) +
      circle(10, 2, 3, ink) +
      circle(2, 9, 3, ink) +
      shine("M-13-8Q-13-12-9-12h5"),
  ),
  building_coupon: ticket(
    mint,
    sea,
    at(
      -2,
      0,
      33,
      box(-2.5, -3, 5, 15, 1, amber, ink, 2) +
        path("M-10-9H4Q10-9 11-2L5-4L2-1H-10Z", cyan, ink, 2.1),
    ),
  ),
  acceleration:
    line("M4 13H12M3 20H7M36 34h7M31 40h6", coral, 3.5) +
    path("M26 3L8 27H21L16 45L41 18H28L36 3Z", gold) +
    facet("M12 25L27 5H32L23 20H36L21 37L26 25Z", sun) +
    shine("M17 21L25 10"),
  pickup: at(
    25,
    24,
    16,
    path("M6-16V3A6 6 0 0 1-6 3V-16H-17V3A17 17 0 0 0 17 3V-16Z", red) +
      facet("M-15 5Q0 23 15 5A15 15 0 0 1-15 5Z", cherry) +
      box(-17, -17, 11, 10, 2, cyan) +
      box(6, -17, 11, 10, 2, cyan) +
      shine("M-13-4v8") +
      at(0, -11, 0, coin, 0.65),
  ),
  insurance:
    crest(white, red, cherry) +
    path("M20 13H28V19H34V27H28V33H20V27H14V19H20Z", white, ink, 1.9),
  consumption_coupon: ticket(
    coral,
    cherry,
    line("M-12 6H7", ink, 3) +
      circle(-3, -7, 2.5, gold, ink, 1.8) +
      path("M-11 3A8 8 0 0 1 5 3Z", cream, ink, 2) +
      shine("M-8 0l2-2"),
  ),
  worker:
    robot(cream, amber, cyan) +
    path("M7 19C8-1 40-1 41 19Z", gold) +
    box(19, 4, 10, 15, 3, amber) +
    box(4, 16, 40, 6, 3, sun) +
    shine("M11 14l3-4M22 8v3"),
  buy_coupon: at(1, 0, 0, cottage, 0.93) + at(34, 33, 0, coin, 1.14),
  free_pass: at(
    24,
    24,
    13,
    box(-16, -20, 32, 40, 5, sea) +
      facet("M-14 14L14 2V14Q14 18 9 18H-10Q-14 18-14 14Z", pine) +
      line("M-8-14H8", ink, 3) +
      path("M-13 3L-8-2L-3 3L8-9L13-4L-3 13Z", white, ink, 2.2) +
      shine("M-13-14v6"),
  ),
  shield: crest(gold, lilac, violet) + at(24, 23, 0, star, 1.1),
  roadblock:
    box(3, 35, 42, 9, 3, cherry) +
    path("M8 37L19 7Q20 5 23 5H25Q28 5 29 7L40 37Z", coral) +
    facet("M28 10L38 35H30Z", red) +
    path("M15 18H33L36 27H12Z", white, ink, 2) +
    shine("M20 15L22 9M15 32l-1 2"),
  mine:
    line("M22 18Q20 5 35 11", ink, 4) +
    at(37, 10, 22, star, 0.83) +
    at(
      21,
      29,
      14,
      box(-6, -20, 12, 9, 2, "#869bbc") +
        circle(0, 0, 15, "#414d77", ink) +
        facet("M-13 3Q-1 10 12-5Q14 3 9 9Q-5 20-13 3Z", ink) +
        shine("M-11-3Q-10-9-5-10") +
        line("M-4-4L5 5M-4 5L5-4", red, 4),
    ),
  sweeper:
    line("M18 17L12 8M30 17L36 8") +
    circle(12, 7, 4, red, ink) +
    circle(36, 7, 4, red, ink) +
    robot(cyan, blue, sun) +
    path("M11 35Q23 40 37 35L42 41Q23 47 6 41Z", mint, ink, 2.2),
  turtle:
    circle(13, 34, 6, sea, ink) +
    circle(29, 34, 6, sea, ink) +
    circle(37, 22, 8, mint, ink) +
    circle(39, 20, 2, ink) +
    path("M4 30C5 4 32 4 34 30Z", "#95de3d") +
    facet("M7 25Q21 21 23 13Q29 15 32 27Z", pine) +
    path("M13 20L19 16L25 20L23 27H15Z", sea, ink, 2) +
    line("M13 20L9 17M25 20L29 17M19 16V12", ink, 2) +
    box(3, 27, 33, 6, 3, sun, ink, 2),
  remodel: at(0, 0, 0, cottage, 0.86) + at(11, 10, -5, gavel, 0.81),
  stay:
    circle(24, 25, 20, cherry, ink) +
    circle(24, 22, 18, red, ink) +
    facet("M9 24Q24 31 40 18Q42 32 28 38Q12 40 9 24Z", cherry) +
    box(14, 13, 7, 18, 2, cream, ink, 2) +
    box(27, 13, 7, 18, 2, cream, ink, 2) +
    shine("M11 16Q13 10 20 8"),
  emergency_withdrawal:
    box(3, 5, 42, 29, 5, blue) +
    box(5, 7, 38, 18, 3, cyan, "none") +
    shine("M8 11h9") +
    box(7, 14, 34, 7, 3, ink) +
    path("M12 18H36Q36 35 31 44H7Q12 34 12 18Z", mint) +
    facet("M13 20H34L34 23L13 25Z", pine) +
    at(22, 31, 0, coin, 0.85),
  property_insurance:
    at(1, 0, 0, cottage, 0.9) + at(18, 15, 0, crest(gold, cyan, blue), 0.64),
  boom:
    box(5, 30, 10, 12, 2, cyan) +
    box(19, 24, 10, 18, 2, sea) +
    box(33, 18, 10, 24, 2, gold) +
    path("M3 21L17 8L26 13L32 8L28 4H43V17L38 13L27 22L18 17L8 26Z", red) +
    shine("M9 21L17 13M36 23v7"),
  rent_control:
    cottage +
    at(
      24,
      30,
      -15,
      box(-21, -7, 42, 14, 3, cherry) +
        line("M-12 0H-5M5 0H12", cream, 3) +
        circle(0, 0, 10, red, ink) +
        line("M-4-4L4 4M4-4L-4 4", white, 3.5),
    ),
  demolition:
    at(
      27,
      17,
      38,
      box(-4, -4, 8, 36, 3, gold) +
        box(-5, 19, 10, 15, 3, red) +
        box(-15, -8, 30, 16, 2, night) +
        box(-9, -8, 18, 16, 1, cyan) +
        shine("M-6-4h9"),
    ) + line("M5 11l5 6M3 22l6 1M35 34l4 7M40 31l5 3", amber, 3.1),
  shuffle:
    path(
      "M4 8H11C23 8 24 28 33 28V22L45 32L33 43V37C16 37 17 17 10 17H4Z",
      gold,
    ) +
    path(
      "M4 31H9C20 31 17 10 33 10V4L45 14L33 24V18C24 18 27 40 10 40H4Z",
      cyan,
    ) +
    shine("M8 34Q17 34 20 24M28 15l4-2"),
  red_stock: graph(false),
  black_stock: graph(true),
  price_drop:
    at(0, -1, 0, cottage, 0.85) +
    path("M26 18H37V30H44L31 45L18 30H26Z", cyan) +
    facet("M22 32L31 37L40 32L31 43Z", blue) +
    shine("M29 22V28"),
  teleport:
    at(
      29,
      24,
      17,
      box(-14, -21, 28, 42, 14, lilac) +
        box(-10, -17, 20, 34, 10, violet, ink, 1.8) +
        box(-6, -13, 12, 26, 6, ink) +
        shine("M-9-13Q-6-17-3-17"),
    ) +
    path("M3 20H19V13L35 24L19 36V29H3Z", cyan) +
    shine("M7 23h12") +
    at(9, 10, -14, star, 0.49) +
    at(8, 37, 15, star, 0.42),
  equal_wealth:
    line("M24 8V40", ink, 7) +
    line("M24 8V40", gold, 3) +
    box(12, 38, 24, 6, 3, amber) +
    line("M6 13H42", ink, 6) +
    line("M6 13H42", sun, 2.3) +
    [10, 38]
      .map((x) =>
        at(
          x,
          13,
          0,
          line("M-7 15L0 1L7 15", ink, 2.1) +
            path("M-8 14H8A8 7 0 0 1-8 14Z", gold, ink, 2.2),
        ),
      )
      .join("") +
    at(24, 11, 0, coin, 0.78),
  auction_card:
    box(18, 38, 26, 6, 2, "#a04c2c") +
    box(22, 34, 18, 5, 2, gold) +
    gavel +
    line("M36 29L42 26M39 32H44", amber, 2.7),
  gift:
    box(6, 19, 36, 25, 4, red) +
    facet("M8 21H40V40Q40 42 37 42H11Q29 39 32 29H8Z", cherry) +
    path("M24 16C-6 16 12-10 24 16C38-10 54 16 24 16Z", gold) +
    line("M13 10l5 3M35 10l-5 3", amber, 3) +
    circle(24, 14, 5, sun, ink) +
    box(3, 15, 42, 10, 3, coral) +
    box(19, 15, 10, 29, 1, gold) +
    facet("M20.5 16.5H27.5V24H20.5Z", sun) +
    shine("M8 19h6M10 29v6"),
};
export const pictogram = (id) =>
  `<svg class="pict" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="translate(.48 .48) scale(.98)">${features[id]}</g></svg>`;
export const rarityNames = ["普通", "稀有", "珍贵"];
