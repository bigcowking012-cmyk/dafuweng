// Original low-resolution illustrations. Draw at native resolution, then enlarge with nearest neighbour.
let ctx, seed;
const ink = "#293d53",
  white = "#fffbe7",
  light = "#fff1c4",
  red = "#f46849",
  gold = "#ffbb36",
  brown = "#883f38",
  blue = "#3984bb";
export const colors = [
  "#ff754a",
  "#3899ec",
  "#22b88c",
  "#ab79e4",
  "#ee709c",
  "#e5a920",
];
function use(c, w, h) {
  c.width = w;
  c.height = h;
  ctx = c.getContext("2d");
  seed = 77;
}
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function line(x, y, X, Y, c, w = 1) {
  let n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
  for (let i = 0; i <= n; i++)
    rect(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, w, w, c);
}
function circle(x, y, r, c, ry = r) {
  for (let j = -ry; j <= ry; j++) {
    let t = Math.floor(Math.sqrt(1 - (j * j) / (ry * ry)) * r);
    rect(x - t, y + j, 2 * t + 1, 1, c);
  }
}
function rng(n) {
  seed = (seed * 16807) % 2147483647;
  return Math.floor((n * seed) / 2147483647);
}
function flag(x, y, h) {
  rect(x, y, 1, h, ink);
  rect(x + 1, y, 10, 6, brown);
  rect(x + 1, y, 9, 5, red);
  rect(x + 1, y, 2, 4, "#ff9871");
}
function tower(x, y) {
  rect(x - 10, y - 3, 21, 4, ink);
  for (let i = 0; i < 27; i++) {
    let w = 6 + Math.floor(i / 10);
    rect(x - w, y - 29 + i, 2 * w + 1, 1, ink);
    rect(x - w + 1, y - 29 + i, 2 * w - 1, 1, i % 14 < 7 ? white : red);
    rect(x + w - 4, y - 29 + i, 4, 1, i % 14 < 7 ? "#f2c493" : "#b94235");
  }
  rect(x - 1, y - 19, 3, 5, ink);
  rect(x - 9, y - 32, 19, 4, ink);
  rect(x - 6, y - 41, 13, 10, ink);
  rect(x - 4, y - 39, 9, 6, gold);
  rect(x - 3, y - 39, 3, 5, white);
  rect(x, y - 51, 1, 9, ink);
  for (let j = 0; j < 7; j++) {
    rect(x - j - 1, y - 48 + j, 3 + 2 * j, 1, ink);
    rect(x - j, y - 47 + j, j * 2 + 1, 1, red);
  }
}
function tree(x, y, k = 1) {
  rect(x - 1, y - 7, 3, 8, "#72464a");
  circle(x, y - 9, 5 * k, "#1b7562", 7 * k);
  circle(x - 1, y - 11, 4 * k, "#41b967", 5 * k);
  circle(x - 2, y - 13, 2 * k, "#9bdf59", 3 * k);
}
function block(x, y, w, h, c, shade, window) {
  rect(x, y - h, w, h, c);
  rect(x + w - 5, y - h, 5, h, shade);
  rect(x + 2, y - h - 2, w - 5, 2, c);
  for (let i = 3; i < h - 3; i += 5)
    for (let j = 2; j < w - 6; j += 4)
      rect(x + j, y - h + i, 2, 3, rng(5) ? window : "#ffedac");
}
function cloud(x, y, w) {
  for (let i = 0; i < w; i++) {
    const z = Math.floor(
      Math.sin((i / w) * Math.PI) *
        (0.5 + Math.sin(i * 0.22) * 0.2 + Math.sin(i * 0.125) * 0.3) *
        w *
        0.22,
    );
    rect(x + i, y - z, 1, z + 2, "#d7f4f6");
    rect(x + i, y - z, 1, Math.max(1, z - 2), white);
  }
  rect(x - 5, y + 1, w + 12, 1, white);
}
function gull(x, y) {
  for (const s of [-1, 1]) {
    line(x, y, x + 3 * s, y - 3, ink);
    line(x + 3 * s, y - 3, x + 6 * s, y - 3, ink);
  }
}
function boat(x, y, k) {
  line(x, y - 28 * k, x, y, ink, k);
  for (let i = 0; i < 21 * k; i++) {
    rect(
      x + 2 * k,
      y - 24 * k + i,
      1 + Math.floor(i * 0.55),
      1,
      i > 15 * k ? red : white,
    );
    rect(
      x - 2 * k - Math.floor(i * 0.43),
      y - 24 * k + i,
      1 + Math.floor(i * 0.43),
      1,
      light,
    );
  }
  for (let j = 0; j < 5 * k; j++)
    rect(x - 15 * k + j, y + j, 33 * k - 2 * j, 1, j < 2 * k ? white : ink);
  rect(x - 10 * k, y + 6 * k, 22 * k, k, "#1e88a4");
}
function town(c) {
  use(c, 448, 256);
  for (let j = 0; j < 145; j++)
    rect(
      0,
      j,
      448,
      1,
      [
        "#50bcf4",
        "#60c7fb",
        "#73d2ff",
        "#87dcff",
        "#9de4ff",
        "#b7efff",
        "#ccf2fb",
      ][Math.floor(j / 21)],
    );
  circle(236, 65, 27, "#ffefac");
  circle(236, 64, 24, "#fff6cb");
  for (let i = 0; i < 8; i++) cloud(rng(440) - 40, 32 + rng(65), 40 + rng(93));
  cloud(248, 74, 79);
  cloud(135, 63, 48);
  for (let i = 0; i < 448; i++) {
    let h =
      21 + Math.round(8 * Math.sin(i / 30) + 6 * Math.sin(i / 15) + rng(3));
    rect(i, 137 - h, 1, h, "#80cbd9");
  }
  for (let i = 0; i < 55; i++) {
    let x = rng(460) - 10,
      h = 10 + rng(23) + (x < 160 || x > 315 ? rng(26) : 0);
    block(x, 137, 10 + rng(14), h, "#95d2e1", "#70bddd", "#76b8d7");
  }
  // Suspension bridge across the shipping channel
  for (let x = 134; x <= 328; x++) {
    let t = (x - 182) / 105,
      y =
        x < 182
          ? 74 + (182 - x) * 0.92
          : x > 287
            ? 74 + (x - 287) * 1.04
            : 74 + Math.sin(Math.PI * t) * 36;
    if (x % 6 === 0) line(x, y, x, 121, "#bc6c53");
    rect(x, y, 2, 2, "#d45643");
    rect(x, y - 1, 1, 1, light);
  }
  rect(138, 120, 197, 6, "#a33e3b");
  rect(138, 120, 197, 2, "#ff9c59");
  for (let x of [182, 287]) {
    rect(x - 4, 70, 8, 72, "#b44140");
    rect(x - 3, 70, 5, 70, red);
    rect(x - 4, 70, 2, 71, "#ffae67");
    rect(x - 5, 71, 10, 3, "#e0513c");
    rect(x - 7, 135, 15, 9, "#8b7b68");
  }
  for (const i of [0, 1]) {
    const x = i ? 314 : -5;
    for (let j = 0; j < 10; j++) {
      let a = x + j * 15,
        h = 20 + rng(33);
      block(
        a,
        143,
        13 + rng(10),
        h,
        [light, "#f3a070", "#98d9d6", white][rng(4)],
        "#b97660",
        "#407f9a",
      );
    }
  }
  block(98, 138, 22, 71, "#e9f8ef", "#74adba", "#46a3c4");
  rect(108, 57, 2, 10, ink);
  block(74, 137, 20, 52, "#ffd37e", "#ef9158", "#408ab0");
  const fx = 365,
    fy = 90;
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 360; i++) {
      let a = (i * Math.PI) / 180,
        x = fx + Math.cos(a) * (32 + r),
        y = fy + Math.sin(a) * (32 + r);
      rect(x, y, 2, 2, r ? "#df5144" : white);
      if (i % 30 === 0) line(fx, fy, x, y, white);
    }
  for (let i = 0; i < 12; i++) {
    let a = (Math.PI * i) / 6,
      x = fx + Math.cos(a) * 33,
      y = fy + Math.sin(a) * 33;
    circle(x, y, 4, ink);
    circle(x, y, 3, [red, gold, "#30b48c"][i % 3]);
    rect(x - 2, y - 1, 5, 2, white);
  }
  for (let s of [-1, 1]) line(fx, fy, fx + 16 * s, 144, ink, 3);
  circle(fx, fy, 5, red);
  circle(fx, fy, 3, gold);
  for (let i = 0; i < 40; i++) tree(i < 20 ? rng(155) : 300 + rng(150), 143);
  for (let i = 0; i < 112; i++)
    rect(
      0,
      144 + i,
      448,
      1,
      ["#56d9e6", "#2cc3df", "#15afce", "#139cbe", "#158fb4"][
        Math.floor(i / 23)
      ],
    );
  for (let i = 0; i < 610; i++)
    rect(
      rng(448),
      145 + rng(110),
      2 + rng(13),
      1,
      ["#ffffff55", "#c1fafc99", "#16669a33"][rng(3)],
    );
  for (let i = 0; i < 110; i++)
    rect(214 + rng(39) - 6, 144 + rng(40), rng(18), 1, "#fff5b990");
  for (let s of [1, -1]) {
    ctx.save();
    if (s === -1) {
      ctx.translate(448, 0);
      ctx.scale(-1, 1);
    }
    for (let x = 0; x < 157; x++) {
      let h = 8 + Math.round(29 * Math.pow(1 - x / 157, 2) + rng(4)),
        y = 144 + Math.round((157 - x) * 0.13);
      rect(x, y - h, 1, h, "#328960");
      rect(x, y - h, 1, 7, "#98d553");
      rect(x, y, 1, 6, "#794c47");
      rect(x, y, 1, 3, "#ffd079");
      rect(x, y + 6, 1, 1, white);
    }
    for (let i = 0; i < 15; i++) {
      let x = rng(135);
      tree(x, 145 + rng(7));
    }
    for (let i = 0; i < 5; i++) {
      let x = 49 + i * 15,
        y = 149 - rng(5);
      rect(x, y - 13, 14, 14, white);
      rect(x + 8, y - 8, 4, 9, "#4b687e");
      rect(x + 2, y - 9, 4, 4, blue);
      for (let j = 0; j < 6; j++)
        rect(x + 4 - j, y - 19 + j, 6 + 2 * j, 2, i % 2 ? red : "#f2993d");
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(41, 143);
  ctx.scale(1.75, 1.75);
  tower(0, 0);
  ctx.restore();
  boat(110, 211, 2);
  boat(331, 176, 1);
  boat(405, 228, 2);
  boat(25, 234, 1);
  for (let [x, y] of [
    [162, 43],
    [178, 53],
    [200, 36],
    [309, 63],
    [77, 60],
  ])
    gull(x, y);
}
function sea(c) {
  use(c, 700, 450);
  rect(0, 0, 700, 450, "#269ab8");
  for (let i = 0; i < 1750; i++) {
    let x = rng(700),
      y = rng(450);
    rect(x, y, rng(9) + 2, 1, "#56c4cc70");
    if (i % 3 === 0) rect(x + 6, y - 1, rng(7) + 3, 1, "#11779966");
    if (i % 35 === 0) {
      rect(x, y - 2, 1, 5, "#9ce9dc");
      rect(x - 2, y, 5, 1, "#9ce9dc");
    }
  }
}
function shop(index) {
  seed = 333 + index * 1301;
  let hue = [red, "#369dda", "#26b797", "#f39037", "#ac76bd", "#e55b75"][
    index % 6
  ];
  let h = [12, 17, 22, 15][index % 4],
    x = 9,
    y = 33 - h;
  if ([4, 12, 14, 25].includes(index)) {
    h = 25;
    y = 8;
  }
  rect(2, 33, 44, 2, "#c69366");
  tree(42, 33);
  tree(6, 33);
  rect(x, y, 31, h + 1, ink);
  rect(x + 2, y, 27, h, light);
  rect(33, y, 5, h, "#d99962");
  for (let i = 0; i < h - 11; i += 6)
    for (let j = 12; j < 33; j += 6) {
      rect(j, y + i + 1, 4, 5, ink);
      rect(j, y + i + 2, 3, 3, "#78d6e4");
      rect(j, y + i + 2, 1, 1, white);
    }
  rect(11, 24, 24, 10, ink);
  rect(13, 26, 8, 6, "#6ec1d6");
  line(15, 30, 19, 26, white);
  rect(29, 26, 5, 6, "#6ec1d6");
  rect(23, 26, 4, 8, "#b77445");
  if (index % 3 === 1) {
    rect(16, y - 7, 4, 7, ink);
    for (let i = 0; i < 7; i++) {
      rect(13 - i, y - 7 + i, 22 + 2 * i, 2, ink);
      rect(14 - i, y - 6 + i, 20 + 2 * i, 1, hue);
    }
  } else {
    rect(12, y - 5, 25, 5, ink);
    rect(13, y - 4, 23, 4, hue);
    rect(7, y - 2, 34, 3, ink);
    rect(8, y - 2, 32, 2, hue);
  }
  rect(7, 19, 34, 7, ink);
  for (let j = 0; j < 8; j++) {
    rect(8 + j * 4, 20, 4, 5, j % 2 ? hue : white);
    rect(9 + j * 4, 25, 2, 1, j % 2 ? hue : white);
  }
  if (index % 2) flag(26, y - 10, 7);
}
function special(t) {
  if (t === "start") {
    flag(15, 4, 26);
    rect(16, 5, 18, 11, red);
    rect(16, 5, 4, 11, "#ff9971");
    rect(10, 30, 12, 3, ink);
    line(34, 31, 34, 21, ink, 3);
    line(28, 27, 34, 21, ink, 3);
    line(40, 27, 34, 21, ink, 3);
  }
  if (t === "bank") {
    for (let i = 0; i < 10; i++) rect(23 - i * 2, 3 + i, 2 + 4 * i, 1, ink);
    circle(24, 10, 3, gold);
    for (let x = 10; x < 40; x += 8) {
      rect(x, 13, 5, 18, ink);
      rect(x, 14, 3, 15, white);
    }
    rect(6, 29, 36, 4, ink);
    rect(5, 32, 38, 2, brown);
  }
  if (t === "park") {
    tree(14, 32, 2);
    tree(34, 32);
    rect(3, 32, 40, 2, "#35a860");
  }
  if (t === "gift") {
    rect(10, 13, 28, 20, ink);
    rect(12, 15, 24, 16, red);
    rect(8, 11, 32, 8, ink);
    rect(9, 12, 30, 5, red);
    rect(21, 12, 6, 19, gold);
    for (let x of [18, 30]) {
      circle(x, 8, 6, ink);
      circle(x, 8, 5, gold);
      circle(x, 8, 2, brown);
    }
  }
  if (t === "card") {
    ctx.translate(24, 18);
    ctx.rotate(-0.18);
    rect(-14, -14, 23, 29, ink);
    rect(-12, -12, 19, 25, "#fdab49");
    ctx.rotate(0.4);
    rect(-9, -16, 22, 32, ink);
    rect(-7, -14, 18, 28, white);
    rect(-6, -13, 16, 26, "#9670c7");
    for (const [i, s] of [
      "11110",
      "10001",
      "00001",
      "00110",
      "00100",
      "00000",
      "00100",
    ].entries())
      for (let j = 0; j < 5; j++)
        if (s[j] === "1") rect(j * 2 - 3, i * 3 - 10, 2, 3, white);
  }
}
function animal(i) {
  const a = ["#ff963e", "#ecebe5", "#bd794e", "#f3beed", "#ccc4ac", "#fce058"][
      i
    ],
    b = [brown, "#393b4d", "#764931", "#c45f95", "#766654", brown][i];
  for (let x of [7, 24]) {
    circle(x, 9, 6, ink, i === 3 ? 9 : 6);
    circle(x, 9, 4, b, i === 3 ? 8 : 4);
    circle(x, 9, 2, "#ff947d");
  }
  circle(16, 18, 15, ink, 13);
  circle(16, 18, 13, a, 11);
  if (i === 0) for (let j = 0; j < 5; j++) rect(14, 7 + j, 5 - j, 1, b);
  for (let x of [10, 22]) {
    if (i === 1 || i === 4) circle(x, 17, 5, b);
    rect(x - 1, 15, 3, 5, ink);
    rect(x - 1, 15, 1, 1, white);
    rect(x - 3, 21, 5, 2, "#ff8b7b");
  }
  circle(16, 23, 6, i === 5 ? red : white, 4);
  rect(14, 20, 5, 2, ink);
  rect(16, 22, 1, 2, ink);
  rect(14, 24, 2, 1, ink);
  rect(17, 24, 2, 1, ink);
}
export function draw(c) {
  const a = c.dataset.art;
  if (a === "logo") {
    use(c, 40, 56);
    tower(19, 52);
    rect(3, 53, 34, 3, blue);
  } else if (a.startsWith("pet")) {
    use(c, 33, 33);
    animal(+a.slice(3));
  } else {
    use(c, 48, 36);
    if (isNaN(+a)) special(a);
    else shop(+a);
  }
}
export function paint() {
  town(document.querySelector("#town"));
  sea(document.querySelector("#sea"));
  document.querySelectorAll("[data-art]").forEach(draw);
}
