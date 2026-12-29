// Original miniature storefronts, using the same ink and highlights as the board.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const gold = "#ffc447",
  cream = "#fff5d2",
  teal = "#31beaf",
  blue = "#6ed4f1",
  ink = "#173c54";
const path = (d, c = "none", extra = "") =>
  `<path d="${d}" fill="${c}" ${extra}/>`;
const circle = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rect = (x, y, w, h, c, r = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const group = (x, y, stuff, scale = 1, cls = "") =>
  `<g class="${cls}" transform="translate(${x} ${y}) scale(${scale})">${stuff}</g>`;
const svg = (w, h, body, cls = "finIcon") =>
  `<svg class="${cls}" aria-hidden="true" viewBox="0 0 ${w} ${h}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const coin =
  circle(0, 0, 12, gold) +
  circle(0, 0, 8, "#ffde72") +
  path("M0 -4L3 0 0 4 -3 0Z", ink);
const bank =
  path("M3 16L24 4 45 16V20H3Z", cream) +
  circle(24, 13, 3, gold) +
  repeat(4, (i) => rect(7 + i * 9, 20, 6, 18, cream, 1)) +
  rect(4, 38, 40, 5, gold, 2);
const shield =
  path("M24 3Q34 10 43 10Q43 34 24 45Q5 34 5 10Q14 10 24 3", blue) +
  path("M14 23L21 30 34 16", "none", 'stroke="#fff" stroke-width="5"');
const logos = [
  path(
    "M6 25Q-1 19 6 12Q9 8 15 9Q25 0 33 9Q49 9 42 24L40 25V39Q24 44 8 39V25Z",
    gold,
  ) + path("M12 21Q24 17 36 21M14 28V34M21 26V34"),
  rect(10, 6, 28, 28, "#e88d48", 7) +
    rect(6, 26, 36, 12, gold) +
    rect(3, 19, 9, 15, cream) +
    rect(36, 19, 9, 15, cream) +
    path("M11 39V43M37 39V43"),
  path(
    "M15 6L4 13 9 24 14 20V42H34V20L39 24 44 13 33 6Q24 16 15 6Z",
    "#ff8ca4",
  ) + path("M23 21H29V27H23Z", cream),
  path(
    "M24 44V13M24 37Q4 36 5 17Q20 17 24 37M24 29Q25 8 42 8Q45 27 24 29",
    "#8ed250",
  ) + circle(13, 10, 6, gold),
  rect(20, 25, 8, 18, "#bb8158") +
    path("M24 3L10 20H16L5 34H43L32 20H38Z", "#55c391"),
  bank,
  shield,
  rect(6, 10, 36, 32, cream, 5) +
    rect(16, 5, 16, 6, teal) +
    path("M20 14h8v8h8v8h-8v8h-8v-8h-8v-8h8Z", "#eb5750"),
  rect(6, 18, 36, 24, cream) +
    rect(12, 25, 12, 17, teal) +
    rect(28, 24, 9, 9, blue) +
    path("M4 18L9 6h30l5 12v4H4Z", gold) +
    path("M16 6l-2 15m15-15 2 15"),
];
export const badge = (k) => svg(48, 48, logos[k]);
export function purse(vault) {
  const wheel = group(
    64,
    53,
    circle(0, 0, 22, "#c5f1ec") +
      circle(0, 0, 15, teal) +
      path("M0 -20V20M-17 -10L17 10M-17 10L17 -10") +
      circle(0, 0, 7, gold),
  );
  const body = vault
    ? rect(19, 21, 96, 74, "#12687d", 12) +
      rect(15, 14, 96, 74, "#69c9bd", 12) +
      rect(23, 22, 80, 58, "#28829a", 8) +
      wheel +
      rect(21, 30, 7, 14, cream) +
      rect(21, 58, 7, 14, cream)
    : rect(13, 24, 91, 65, "#9c4b36", 10) +
      path("M24 47L39 5 96 23 85 60Z", "#9eda85") +
      path("M30 44L19 15 78 9 90 51Z", "#5dc693") +
      circle(52, 28, 10, "#cdf59b") +
      rect(13, 36, 97, 57, "#da7046", 10) +
      path(
        "M20 44H100V85H21Z",
        "none",
        'stroke="#ffcd80" stroke-dasharray="4 6"',
      ) +
      rect(77, 51, 36, 24, "#a64932", 8) +
      circle(89, 63, 5, gold);
  return svg(
    136,
    110,
    body +
      group(108, 84, coin, 1.38) +
      group(88, 92, coin, 0.92) +
      path("M121 7V21M114 14H128M10 3V11M6 7H14", "none", 'stroke="white"'),
    "moneyArt",
  );
}
const tree =
  rect(-3, -30, 6, 31, "#b48344") +
  circle(0, -33, 16, "#53a554") +
  circle(-3, -42, 13, "#9acb46") +
  path("M0 -10V-23M0 -16L7 -22");
const pine =
  rect(-3, -28, 6, 28, "#a86d48") +
  path("M0 -67L-17 -36H-11L-23 -12H23L11 -36H17Z", "#309879") +
  path("M-13 -31L0 -48 12 -31", "#82be52");
const cloud = path(
  "M0 0Q-12 -14 11 -14Q22 -42 44 -17Q63 -20 65 0Z",
  "#ffffffc9",
  'stroke="none"',
);
const shed = (c, roof) =>
  rect(0, -45, 117, 49, c) +
  path("M-6 -41V-54L24 -75 56 -54 84 -75 122 -54V-41Z", roof) +
  repeat(
    5,
    (i) =>
      rect(8 + i * 21, -32, 15, 17, blue, 2) +
      path(`M${10 + i * 21} -22l8 -8`, "none", 'stroke="white"'),
  );
const cargo = repeat(2, (j) =>
  repeat(
    3,
    (i) =>
      rect(1 + i * 16, -13 - j * 14, 16, 14, j ? gold : "#d58c48", 2) +
      path(`M${9 + i * 16} ${-12 - j * 14}v4`),
  ),
);
const truck =
  rect(-28, -25, 42, 26, cream, 4) +
  path("M14 0V-20H29L39 -8V0Z", gold) +
  path("M20 -16H27L32 -9H20Z", blue) +
  [-16, 24]
    .map((x) => circle(x, 1, 7, ink) + circle(x, 1, 3, "#cadfea"))
    .join("");
const rotor =
  circle(0, 0, 6, gold) +
  repeat(
    4,
    (i) =>
      `<g transform="rotate(${i * 90})">${path("M0 -4L0 -31H-8L-4 -8Z", cream)}</g>`,
  );
export function factoryScene(f, m) {
  const k = f.type,
    tint = [
      ["#eb7451", "#fab84a"],
      ["#d0804d", "#93b8c9"],
      ["#e77da8", "#a18ddf"],
      ["#de584c", "#87bd6b"],
      ["#548e62", "#b1784a"],
    ][k][+(f.id > 4)];
  const danger = f.stage >= 2,
    active = f.stage < 3;
  const chimney =
    rect(-7, -90, 15, 70, "#cf7254") +
    rect(-10, -95, 21, 9, cream) +
    rect(-7, -77, 15, 10, cream, 0) +
    (active
      ? `<g stroke="none" fill="white" class="steam">${circle(0, -103, 6, "#fffc")}${circle(7, -111, 8, "#fffc")}${circle(17, -117, 10, "#fffa")}</g>`
      : "");
  const shop =
    rect(-54, -67, 108, 70, cream) +
    path("M-63 -63L0 -98 63 -63V-55H-63Z", tint) +
    rect(-25, -34, 50, 38, "#475b6c") +
    repeat(3, (i) =>
      path(`M-21 ${-27 + i * 8}H21`, "none", 'stroke="#809aa6"'),
    ) +
    [-47, 28]
      .map((x) => rect(x, -40, 18, 26, danger ? "#567783" : blue))
      .join("") +
    group(-19, -83, logos[k], 0.79);
  const glass =
    path("M0 0V-23Q0 -60 55 -60Q110 -60 110 -23V0Z", "#94e7ea") +
    repeat(4, (i) => path(`M${15 + 25 * i} -46V0`)) +
    path("M0 -20H110") +
    repeat(6, (i) => circle(10 + i * 18, -8, 8, "#84c658"));
  const logs = repeat(3, (i) =>
    group(
      i * 8,
      -i * 15,
      rect(0, -14, 89 - i * 16, 16, "#af6944") +
        repeat(
          4 - i,
          (j) =>
            circle(10 + j * 18, -6, 9, "#e4b36e") +
            circle(10 + j * 18, -6, 3, "#b87847"),
        ),
    ),
  );
  const scenery = [
    group(
      344,
      110,
      rect(0, -69, 31, 69, "#fff2c9", 13) +
        rect(34, -81, 32, 81, "#f9d384", 14),
    ) + group(105, 108, shed("#f2bb64", tint), 0.87),
    group(112, 108, shed("#dfbe94", tint)) + group(346, 110, logs),
    group(110, 111, shed("#efc3cb", tint)) +
      group(
        344,
        110,
        ["#e17495", "#6bc9d2", gold]
          .map(
            (c, i) =>
              rect(i * 24, -54, 23, 55, c, 8) + rect(i * 24, -47, 23, 8, cream),
          )
          .join(""),
      ),
    group(316, 110, glass) +
      group(130, 108, glass, 0.8) +
      group(
        105,
        108,
        rect(-5, -64, 10, 64, "#cc9253") + group(0, -58, rotor, 1, "mill"),
      ),
    group(106, 111, logs) +
      group(343, 112, logs) +
      group(384, 80, rotor, 0.65, "mill"),
  ][k];
  const props = repeat(9, (i) =>
    group(
      15 + 60 * i,
      104,
      i % 3 === 0 || k === 4 ? pine : tree,
      0.82 + (i % 4) * 0.13,
    ),
  );
  const cartons = m.s > m.d || f.trend > 0 ? 2 : 1;
  return svg(
    510,
    144,
    rect(-3, -3, 516, 150, danger ? "#aac1cb" : "#8bdaf1", 0) +
      group(30, 40, cloud, 0.86) +
      group(365, 32, cloud) +
      circle(446, 38, 24, "#ffe290") +
      path(
        "M0 90Q100 20 212 86Q361 13 510 81V146H0Z",
        "#72c4a1",
        'stroke="none"',
      ) +
      rect(-3, 94, 516, 56, "#a3ce67", 0) +
      props +
      (k !== 3 ? group(170, 108, chimney, 0.88) : "") +
      scenery +
      group(272, 112, shop) +
      group(53, 113, tree, 1.2) +
      group(449, 112, pine, 1.3) +
      repeat(cartons, (i) => group(150 + i * 35, 115, cargo, 0.74)) +
      rect(-2, 119, 514, 27, "#748da0") +
      path("M0 133H510", "none", 'stroke="#fff5d2" stroke-dasharray="20 12"') +
      (active ? group(0, 132, truck, 0.87, "truck") : "") +
      (danger ? group(316, 50, circle(0, 0, 8, "#ef5339"), 1, "alarm") : ""),
    "plantArt",
  );
}

export const sea = `<svg class="finCoast" aria-hidden="true" viewBox="0 0 380 80"><circle cx="227" cy="57" r="37" fill="#ffdc80"/><path fill="#c3ebdf" opacity=".5" d="M35 76L131 39L170 56L199 42L258 66L301 47L380 79Z"/><path fill="#63c9bf" d="M5 80L100 64H317L380 80"/><path stroke="#fff8ce" fill="none" stroke-width="2" d="M137 69h23m72 5h36m13-6h21M106 24q6-8 13 0q6-8 13 0M151 34q5-6 10 0q5-6 10 0"/><path fill="#112f48" d="M248 80Q273 60 295 65L322 80Z"/><g stroke="#163c4d" stroke-linejoin="round" stroke-width="2.5"><path fill="#fff9d9" d="M272 27H292L298 68H266Z"/><path stroke="none" fill="#e76542" d="M272 35H292L294 47H270ZM268 58H296L297 67H267Z"/><path fill="#ffca54" d="M273 16H291V27H273Z"/><path fill="#e76343" d="M269 16L282 5L295 16ZM268 26H296V30H268Z"/><path fill="#fdf0c6" d="M184 62V32L164 58H198L188 39V58M159 61H202L196 67H167Z"/></g></svg>`;
