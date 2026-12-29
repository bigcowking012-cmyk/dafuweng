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
const policy = (color, mark) =>
  at(
    24,
    24,
    9,
    box(-16, -20, 32, 40, 4, color) +
      box(-16, -20, 32, 35, 4, white) +
      line("M-9 8H7M-9 12H1", night, 2) +
      mark +
      circle(10, 12, 5, gold, ink, 1.8) +
      circle(10, 12, 2, amber),
  );
const houseSign = at(-14, -10, 0, cottage, 0.47);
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
    shine("M35 15h6") +
    path("M24 16L14 29H21L19 38L30 24H24Z", sun, ink, 1.8),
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
    box(5, 31, 38, 10, 3, red) +
    line("M13 36H35", white, 3),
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
    path("M22 9H35V4L45 12L35 20V15H22Z", coral, ink, 2) +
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
      34,
      23,
      -30,
      line("M-30 0H0M-25 0V6M-18 0V5", ink, 8) +
        line("M-30 0H0M-25 0V6M-18 0V5", gold, 4) +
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
    line(
      "M39 3v3M39 14v3M32 10h3M43 10h3M34 5l2 2M42 13l2 2M43 6l1-1M35 14l-1 1",
      cherry,
      2.2,
    ) +
    circle(39, 10, 3.5, sun, ink, 1.6),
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
      box(-6, -16, 12, 11, 2, gold, ink, 1.7) +
      box(-7, -18, 14, 5, 1, mint, ink, 1.6) +
      line("M0-17V-6", cherry, 3) +
      line("M-4-21L0-18L4-21", cherry, 2.7),
  ),
  insurance: policy(
    red,
    path("M-4-16H4V-10H10V-2H4V4H-4V-2H-10V-10H-4Z", red, ink, 1.8),
  ),
  consumption_coupon: ticket(
    gold,
    amber,
    box(-11, -3, 16, 12, 1, cream, ink, 2) +
      box(-8, 0, 6, 9, 1, blue, ink, 1.7) +
      path("M-11-8H5L8-2Q7 4 1 0Q-3 4-7 0Q-13 4-14-2Z", red, ink, 2) +
      facet("M-5-7H-1L0-1Q-3 2-6-1Z", white),
  ),
  worker:
    robot(cream, amber, cyan) +
    path("M7 19C8-1 40-1 41 19Z", gold) +
    box(19, 4, 10, 15, 3, amber) +
    box(4, 16, 40, 6, 3, sun) +
    shine("M11 14l3-4M22 8v3"),
  buy_coupon: ticket(mint, sea, houseSign) + at(35, 33, 0, coin, 0.98),
  free_pass:
    ticket(cyan, blue, houseSign) +
    box(26, 22, 17, 22, 7, white) +
    box(32, 28, 5, 10, 2.5, pine, pine, 1),
  shield: crest(gold, lilac, violet) + at(24, 23, 0, star, 1.1),
  roadblock:
    line("M11 40L21 9M37 40L27 9", ink, 7) +
    line("M11 40L21 9M37 40L27 9", gold, 3) +
    box(4, 37, 15, 6, 2, ink) +
    box(29, 37, 15, 6, 2, ink) +
    at(
      24,
      23,
      -12,
      box(-16, -7, 32, 14, 2, white) +
        facet("M-15 5L-9-5H-2L-8 5ZM-3 5L3-5H10L4 5ZM9 5L15-5V5Z", red),
    ) +
    box(19, 4, 10, 9, 3, coral) +
    shine("M22 7h2"),
  mine:
    line("M17 17V11Q17 4 24 4Q31 4 31 11V17", ink, 6) +
    line("M17 17V11Q17 4 24 4Q31 4 31 11V17", cyan, 2) +
    path("M3 25Q24 9 45 25V34C44 45 4 45 3 34Z", night) +
    path("M3 25L9 16C14 10 34 10 39 16L45 25C43 36 5 36 3 25Z", "#849db9") +
    path("M11 18C11 9 37 9 37 18V21C36 29 12 29 11 21Z", cherry) +
    path("M11 18C11 10 37 10 37 18C37 25 11 25 11 18Z", red, ink, 1.8) +
    shine("M16 17l6-2") +
    line("M11 34v3M37 34v3", gold, 3) +
    line("M20 37H28", cyan, 2),
  sweeper:
    line("M18 17L12 8M30 17L36 8") +
    circle(12, 7, 4, red, ink) +
    circle(36, 7, 4, red, ink) +
    robot(cyan, blue, sun) +
    at(
      32,
      34,
      18,
      box(-3, -12, 6, 14, 2, coral, ink, 2) +
        path("M-8 0H8L12 9H-12Z", gold, ink, 2) +
        line("M-4 5L-5 8M2 5V8", amber, 2) +
        box(-10, -3, 20, 6, 2, sea, ink, 2),
    ),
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
  property_insurance: policy(blue, at(-12, -17, 0, cottage, 0.5)),
  boom:
    at(0, 6, 0, cottage, 0.81) +
    path("M22 18L34 3L46 18H40V32H28V18Z", mint) +
    at(34, 34, 0, coin, 1.03),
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
    line("M7 19V9H13M18 9H24M29 9H36V14", night, 2.6) +
    at(0, 15, 0, cottage, 0.67) +
    at(
      33,
      16,
      30,
      box(-3, 1, 7, 27, 2, amber) +
        path("M-13-6H2L10-2L12 4L3 2V6H-5V2H-13Z", cyan) +
        shine("M-10-3h6"),
    ),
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
    at(0, 0, 0, cottage, 0.84) +
    at(
      31,
      33,
      -10,
      path("M-15 0L-9-10H13V10H-9Z", gold) +
        circle(-10, 0, 1.5, ink) +
        line("M-6-3L-4-5V3M-2 6L3-6M5-3Q9-7 10-3L5 4H10", ink, 2.2),
    ),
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
