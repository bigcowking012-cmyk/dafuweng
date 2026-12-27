import { landmark } from "./landmarks.js";
import { roles } from "./roles.js";
import { portrait, cast } from "./actors.js";
import { building, scenery } from "./atlas.js";
// Original low-resolution illustrations. Draw at native resolution, then enlarge with nearest neighbour.
let ctx, seed;
const ink = "#293d53",
  white = "#fffbe7",
  light = "#fff1c4",
  red = "#f46849",
  gold = "#ffbb36",
  brown = "#883f38",
  blue = "#3984bb";
export const colors = roles.map((r) => r.color);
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
  if (t === "plaza") {
    circle(24, 27, 21, ink, 7);
    circle(24, 26, 19, white, 6);
    circle(24, 26, 16, "#4cbbdf", 4);
    rect(21, 12, 6, 15, ink);
    rect(22, 12, 4, 14, white);
    circle(24, 14, 12, ink, 4);
    circle(24, 13, 10, "#8feaff", 3);
    for (const side of [-1, 1]) {
      line(24, 10, 24 + side * 6, 4, blue, 2);
      line(24 + side * 6, 4, 24 + side * 10, 6, blue, 2);
    }
  }
  if (t === "park") {
    tree(14, 32, 2);
    tree(34, 32);
    rect(3, 32, 40, 2, "#35a860");
  }
  if (t === "fate") {
    rect(10, 2, 28, 32, ink);
    rect(12, 4, 24, 28, "#7d45b5");
    for (const [x, y, w, h] of [
      [19, 7, 11, 4],
      [16, 10, 5, 6],
      [27, 10, 5, 7],
      [23, 16, 7, 4],
      [21, 19, 5, 4],
      [21, 25, 5, 4],
    ])
      rect(x, y, w, h, "#fff4a8");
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
  if (a.startsWith("tower-")) {
    const [, k, l] = a.split("-");
    use(c, 264, 174);
    ctx.drawImage(landmark(+k, +l), 0, 0, 264, 174);
  } else if (a.startsWith("hero")) {
    use(c, 100, 100);
    portrait(ctx, +a.slice(4), 0, 0, 100);
  } else if (a.startsWith("actor")) {
    use(c, 256, 288);
    ctx.drawImage(cast[+a.slice(5)]("down", "happy"), 0, 0);
  } else if (a.startsWith("villa")) {
    use(c, 144, 144);
    building(ctx, +a[5], +a[6], 72, 140, 140, 136);
  } else if (a === "lot" || a.startsWith("home")) {
    const panel = sprite(a);
    use(c, panel.width, panel.height);
    ctx.drawImage(panel, 0, 0);
  } else if (a === "logo") {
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
  sea(document.querySelector("#sea"));
  document.querySelectorAll("[data-art]").forEach(draw);
}
// Static city artwork, drawn once and cached under the interactive board.
function home(x, y, hue) {
  rect(x - 12, y - 15, 26, 16, ink);
  rect(x - 11, y - 14, 23, 14, white);
  rect(x + 5, y - 14, 7, 14, "#e5aa6f");
  for (let i = 0; i < 8; i++) {
    rect(x - 7 - i, y - 22 + i, 16 + i * 2, 2, ink);
    rect(x - 6 - i, y - 21 + i, 14 + i * 2, 1, hue);
  }
  rect(x - 8, y - 10, 6, 6, ink);
  rect(x - 7, y - 9, 4, 4, "#8cdaeb");
  rect(x, y - 9, 5, 9, "#90443a");
  rect(x + 7, y - 10, 3, 4, blue);
}
function wheel(x, y) {
  for (let i = 0; i < 360; i++) {
    let a = (i * Math.PI) / 180,
      X = x + Math.cos(a) * 36,
      Y = y + Math.sin(a) * 36;
    rect(X, Y, 3, 3, "#b34943");
    rect(X, Y, 2, 2, white);
    if (i % 30 === 0) line(x, y, X, Y, white);
  }
  for (let i = 0; i < 12; i++) {
    let a = (Math.PI * i) / 6,
      X = x + Math.cos(a) * 36,
      Y = y + Math.sin(a) * 36;
    circle(X, Y, 5, ink);
    circle(X, Y, 4, [red, gold, "#30b48c"][i % 3]);
    rect(X - 2, Y - 1, 5, 2, white);
  }
  for (let s of [-1, 1]) {
    line(x, y, x + s * 20, y + 52, ink, 5);
    line(x, y, x + s * 20, y + 52, white, 3);
  }
  circle(x, y, 7, ink);
  circle(x, y, 6, red);
  circle(x, y, 3, white);
}
// Beach club on the inland edge, outside the playable road strip.
function promenade(x, y, hue) {
  circle(x, y, 45, "#8fc563", 13);
  circle(x, y - 1, 41, "#f3c679", 12);
  circle(x, y - 2, 38, "#ffe7a1", 10);
  scenery(ctx, 5, x - 34, y, 35);
  scenery(ctx, 6, x + 33, y + 1, 28);
  for (const [dx, dy] of [
    [-17, 1],
    [12, -5],
    [24, 7],
  ]) {
    const a = x + dx,
      b = y + dy;
    circle(a + 3, b, 9, "#cc9860", 3);
    rect(a, b - 16, 2, 16, brown);
    for (let i = 0; i < 8; i++) {
      rect(a - 4 - i, b - 18 + i, 8 + 2 * i, 1, ink);
      rect(a - 3 - i, b - 18 + i, 6 + 2 * i, 1, hue);
      rect(
        a - 1 - Math.floor(i / 3),
        b - 18 + i,
        3 + Math.floor(i / 3) * 2,
        1,
        white,
      );
    }
    for (let i = -2; i <= 2; i++)
      circle(a + i * 4, b - 11, 2, i % 2 ? white : hue);
    rect(a - 7, b + 2, 7, 4, white);
    rect(a - 6, b + 2, 2, 4, hue);
  }
}
// Cached coastline plus independent neighbourhoods around the central bay.
export function islands(c, world, roads, tiles) {
  const scale = 40,
    pad = 6;
  use(c, (world.width + 2 * pad) * scale, (world.height + 2 * pad) * scale);
  ctx.imageSmoothingQuality = "high";
  // Shallow bands and glints are cached with the coastline, never redrawn per pawn.
  const water = ctx.createLinearGradient(0, 0, 0, c.height);
  for (const [t, col] of [
    [0, "#239eca"],
    [0.32, "#45ced1"],
    [0.6, "#219dcc"],
    [1, "#55dcd3"],
  ])
    water.addColorStop(t, col);
  rect(0, 0, c.width, c.height, water);
  for (let j = 0; j < 32; j++) {
    const y = j * 52;
    ctx.beginPath();
    for (let x = 0; x < c.width + 6; x += 6)
      ctx.lineTo(x, y + 19 * Math.sin(x / 94 + j) + 7 * Math.sin(x / 31));
    ctx.lineWidth = 16 + (j % 4) * 8;
    ctx.strokeStyle = j % 2 ? "#137cba18" : "#90ffeb1f";
    ctx.stroke();
  }
  for (let i = 0; i < 5100; i++) {
    const x = rng(c.width),
      y = rng(c.height);
    rect(x, y, 2 + rng(10), 1, i % 3 ? "#86e4e2" : "#1aa3c2");
    if (i % 48 === 0) {
      rect(x - 2, y, 5, 1, white);
      rect(x, y - 3, 1, 7, white);
    }
    if (i % 8 === 0) rect(x + 6, y - 1, 4, 1, "#d7fff6");
  }
  ctx.translate(pad * scale, pad * scale);
  // Sandbanks under the ring. Leave the two cross-bay bridges over water.
  ctx.lineCap = ctx.lineJoin = "round";
  const ring = roads
    .filter((r) => !r.shortcut)
    .flatMap((r) => r.path.slice(0, -1))
    .map((i) => tiles[i]);
  ctx.beginPath();
  for (const t of ring) ctx.lineTo(t.x * scale, t.y * scale);
  ctx.closePath();
  for (const [diameter, color] of [
    [109, "#25a8c9"],
    [103, "#82e6df"],
    [94, "#fff5bf"],
    [88, "#ffc975"],
    [77, "#82bc5b"],
    [71, "#b7df7a"],
  ]) {
    ctx.lineWidth = diameter;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  for (const t of ring) {
    const x = t.x * scale,
      y = t.y * scale;
    if (t.big) {
      circle(x, y, 54, "#77e1d9");
      circle(x, y, 51, light);
      circle(x, y, 48, gold);
      circle(x, y, 45, "#b7df7a");
    }
    for (let k = 0; k < 18; k++) {
      const a = rng(628) / 100;
      rect(
        x + Math.cos(a) * 33,
        y + Math.sin(a) * 33,
        3,
        2,
        [white, "#86bc4f", "#ee8554"][k % 3],
      );
    }
  }
  // Terraces support the plots that project beyond the shoreline.
  for (const [edge, color] of [
    [7, "#128fa9"],
    [5, "#67dfd8"],
    [3, "#ffe2a2"],
    [1, "#8abe64"],
  ]) {
    for (const t of tiles) {
      if (!t.plot) continue;
      const { x, y, w, h } = t.plot;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(
        (x - w / 2) * scale - edge,
        (y - h / 2) * scale - edge,
        w * scale + 2 * edge,
        h * scale + 2 * edge + 3,
        5 + edge,
      );
      ctx.fill();
    }
  }
  function island(cx, cy, w, h, kind) {
    ctx.save();
    ctx.translate(cx * scale, cy * scale);
    const rx = w * scale,
      ry = h * scale;
    for (let x = -rx; x <= rx; x++) {
      const r = Math.floor(ry * Math.sqrt(1 - (x / rx) ** 2));
      const y = Math.floor(Math.sin(x / 25 + cy) * 7 + Math.sin(x / 9) * 2);
      for (const [dy, edge, color] of [
        [15, 10, "#2db7c2"],
        [12, 7, "#69dfd4"],
        [10, 4, "#188ead"],
        [5, 3, "#68e2db"],
        [0, 2, "#fff9d3"],
        [0, 0, "#ffd58a"],
        [-3, -6, "#eb9956"],
        [-6, -7, "#fff0a5"],
        [-7, -11, "#78bf58"],
        [-10, -12, "#a8db72"],
      ]) {
        if (r + edge > 0) rect(x, y + dy - r - edge, 1, 2 * (r + edge), color);
      }
    }
    for (let i = 0; i < (rx * ry) / 95; i++) {
      const x = rng(2 * rx) - rx,
        y = rng(2 * ry) - ry;
      if ((x / rx) ** 2 + (y / ry) ** 2 < 0.68)
        rect(x, y, 3, 2, [white, "#81c75d", "#ffaf51", "#88cf60"][i % 4]);
    }
    if (kind === "palm") {
      scenery(ctx, 5, -11, 7, 47);
      scenery(ctx, 6, 17, 11, 32);
      ctx.restore();
      return;
    }
    for (let x = -rx * 0.88; x < rx * 0.88; x++) {
      const y = Math.round(ry * 0.13 * Math.sin((x + cy * 21) / 50));
      rect(x, y, 1, 19, "#79b652");
      rect(x, y + 1, 1, 16, "#edb578");
      rect(x, y + 2, 1, 13, "#ffe4aa");
    }
    for (let r = 0; r < 2; r++) {
      const end = Math.floor((rx * 0.67) / 35);
      for (let i = -end; i <= end; i++) {
        const x = i * 35 + r * 9,
          y =
            Math.round(ry * 0.13 * Math.sin((x + cy * 21) / 50)) +
            (r ? 57 : -8) +
            rng(6);
        const d = ["city", "coast", "old", "tech"].indexOf(kind);
        const patch = rng(7);
        if (patch < 2) {
          for (const side of [-1, 1])
            scenery(
              ctx,
              d === 1 ? 5 : 6,
              x + side * 7,
              y + rng(8),
              21 + rng(15),
            );
        } else if (d === 0 && !r) {
          const h = 34 + rng(32);
          rect(x - 11, y - h, 25, h, "#49819c");
          rect(x - 10, y - h, 17, h - 2, "#8dd3db");
          for (let j = 6; j < h; j += 6)
            rect(x - 10, y - h + j, 23, 2, "#d0f4e8");
          rect(x - 12, y - h - 2, 27, 4, "#fff1cb");
          rect(x - 8, y - h - 6, 10, 4, "#6dacc3");
        } else if (d === 3 && patch === 3) {
          for (let j = 0; j < 2; j++) {
            rect(x - 12, y - 19 + j * 9, 27, 8, "#497d94");
            for (let k = 0; k < 4; k++)
              rect(x - 11 + k * 6, y - 18 + j * 9, 5, 5, "#8dd4eb");
          }
        } else
          building(
            ctx,
            d,
            1 + rng(d === 2 ? 2 : r ? 3 : 4),
            x,
            y,
            32 + rng(6),
            48,
            i % 2 === 0,
          );
      }
    }
    for (let i = 0; i < 13; i++) {
      const x = rng(196) - 98,
        y = ry * 0.61 + rng(13);
      if (kind === "coast" && i % 2) {
        circle(x, y + 5, 7, "#8fae68", 3);
        rect(x - 1, y - 6, 2, 11, "#895540");
        circle(x, y - 5, 8, i % 3 ? "#fa8666" : "#ffbd56", 5);
        rect(x - 2, y - 9, 4, 9, "#fff4cd");
      } else scenery(ctx, kind === "coast" ? 5 : 6, x, y, 16 + rng(14));
    }
    if (rx > 160) {
      promenade(0, -ry * 0.61, kind === "old" || kind === "coast" ? red : blue);
      for (const dir of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const x = dir * (57 + j * 13),
            y = -ry * 0.55 + 3 * j + rng(9);
          circle(x, y, 8, "#7ab654", 3);
          if (j % 2 === 0) scenery(ctx, j === 2 ? 5 : 6, x, y, 28);
        }
      }
    }
    if (kind === "coast" || kind === "old") wheel(rx * 0.25, -36);
    if (kind === "tech" || kind === "coast" || kind === "city") {
      ctx.save();
      ctx.translate(-rx * 0.48, 54);
      ctx.scale(1.65, 1.65);
      scenery(ctx, 7, 0, 0, 39);
      ctx.restore();
    }
    for (let i = 0; i < 10; i++) {
      rect(-16, ry - 20 + 6 * i, 23, 6, brown);
      rect(-15, ry - 20 + 6 * i, 21, 5, "#e4954c");
      rect(-14, ry - 20 + 6 * i, 19, 1, light);
    }
    ctx.restore();
  }
  island(13.6, 5.25, 4.3, 3.2, "city");
  island(22.4, 4.8, 4.4, 3.35, "coast");
  island(13.7, 23, 4.4, 3.3, "old");
  island(22.6, 23.15, 4.3, 3.5, "tech");
  island(5.3, 13.7, 4.3, 4.3, "old");
  island(30.9, 14, 4.4, 4.4, "coast");
  for (const [x, y] of [
    [5, 4],
    [30, 4],
    [5, 24],
    [30, 24],
    [14, 14],
    [23, 14],
    [18, -1.4],
    [18, 29.4],
  ])
    island(x, y, 1.34, 0.81, "palm");
  function lamp(x, y) {
    ctx.save();
    ctx.translate(x, y);
    circle(1, 1, 6, "#24625188", 2);
    rect(-2, -22, 4, 23, ink);
    rect(0, -19, 1, 18, "#86adb1");
    rect(-4, -3, 8, 4, ink);
    rect(-6, -27, 12, 10, ink);
    rect(-4, -26, 8, 7, "#ffbc49");
    rect(-3, -25, 5, 5, "#ffffcf");
    rect(-7, -29, 14, 3, ink);
    rect(-4, -31, 8, 2, ink);
    circle(0, -32, 2, gold);
    ctx.restore();
  }
  for (const [j, t] of ring.entries()) {
    const prev = ring[(j + ring.length - 1) % ring.length],
      next = ring[(j + 1) % ring.length];
    if (t.big || j % 3 === 2) continue;
    const a = Math.atan2(next.y - prev.y, next.x - prev.x);
    const side = j % 2 ? 1 : -1;
    const x = t.x * scale + side * Math.sin(a) * 34,
      y = t.y * scale - side * Math.cos(a) * 34 + 6;
    if (
      tiles.some(
        (a) =>
          a.plot &&
          Math.abs(a.plot.x * scale - x) < 26 &&
          Math.abs(a.plot.y * scale - y + 12) < 24,
      )
    )
      continue;
    if (j % 3 === 0) lamp(x, y);
    else scenery(ctx, t.d === 1 ? 5 : 6, x, y, 25);
  }
  // Blend open water into the margins of wide overview displays.
  ctx.save();
  ctx.resetTransform();
  ctx.globalCompositeOperation = "destination-in";
  for (const [x, y] of [
    [c.width, 0],
    [0, c.height],
  ]) {
    const fade = ctx.createLinearGradient(0, 0, x, y);
    for (const [t, color] of [
      [0, "transparent"],
      [0.07, ink],
      [0.93, ink],
      [1, "transparent"],
    ])
      fade.addColorStop(t, color);
    rect(0, 0, c.width, c.height, fade);
  }
  ctx.restore();
  return pad;
}
export function sprite(key) {
  let c = document.createElement("canvas");
  c.dataset.art = key;
  if (
    key === "fork" ||
    key === "lot" ||
    key === "plot" ||
    key.startsWith("home")
  ) {
    use(c, 48, 36);
    if (key === "lot") {
      circle(25, 29, 16, "#daac62", 3);
      tree(33, 28);
      rect(17, 12, 4, 18, ink);
      rect(18, 12, 2, 17, "#b1643f");
      rect(6, 5, 26, 16, ink);
      rect(8, 7, 22, 12, "#bc6639");
      rect(9, 8, 20, 10, "#ed9254");
      for (let i = 0; i < 5; i++) rect(18 - i, 8 + i, 2 + 2 * i, 1, white);
      rect(15, 13, 8, 4, white);
      rect(18, 14, 2, 3, brown);
    } else if (key === "plot") {
      rect(5, 30, 39, 4, ink);
      rect(8, 28, 34, 4, gold);
      for (let j = 0; j < 3; j++) {
        let x = 10 + j * 10,
          y = [13, 5, 10][j];
        rect(x, y, 10, 29 - y, ink);
        rect(x + 1, y + 1, 8, 28 - y, [red, blue, "#35b4a1"][j]);
        for (let yy = y + 3; yy < 27; yy += 5) rect(x + 2, yy, 6, 2, light);
      }
      flag(24, 0, 6);
    } else if (key === "fork") {
      rect(22, 3, 4, 31, ink);
      rect(23, 4, 2, 29, brown);
      rect(8, 6, 29, 11, ink);
      rect(9, 7, 28, 9, red);
      rect(9, 19, 29, 10, ink);
      rect(10, 20, 27, 8, blue);
      for (let j = -4; j <= 4; j++) {
        rect(35, 11 + j, 7 - Math.abs(j), 1, red);
        rect(6 + Math.abs(j), 24 + j, 8 - Math.abs(j), 1, blue);
      }
      rect(13, 10, 16, 2, white);
      rect(17, 23, 16, 2, white);
    } else {
      const lv = +key.slice(4);
      if (!lv) {
        tree(29, 28);
        flag(16, 5, 26);
      } else if (lv < 3) {
        tree(36, 29);
        home(21, 31, lv === 1 ? red : blue);
      } else {
        tree(37, 30);
        block(11, 32, 23, lv * 5 + 3, light, "#b77e5e", blue);
        rect(10, 28 - lv * 5, 25, 3, red);
      }
    }
  } else draw(c);
  return c;
}
