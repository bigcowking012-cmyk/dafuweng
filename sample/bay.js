import { points } from "./street.js";
// x,y,w,h in coast.png. Rows are intentionally trimmed independently.
export const cuts = [
  [16, 45, 381, 363],
  [441, 3, 366, 405],
  [831, 42, 421, 359],
  [39, 425, 344, 413],
  [434, 412, 387, 423],
  [866, 420, 370, 410],
  [1, 887, 415, 350],
  [431, 838, 389, 413],
  [865, 847, 372, 404],
];
const TAU = 2 * Math.PI,
  navy = "#15324c",
  chalk = "#fff9df";
export const ownerColor = ["#ffbd29", "#f46a78"];
export const format = (n) => n.toLocaleString("en-US");
export function rect(c, x, y, w, h, r, col, edge, b = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (col) {
    c.fillStyle = col;
    c.fill();
  }
  if (edge) {
    c.lineWidth = b;
    c.strokeStyle = edge;
    c.stroke();
  }
}
export function ellipse(c, x, y, w, h, col, edge, b = 2) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, TAU);
  c.fillStyle = col;
  c.fill();
  if (edge) {
    c.lineWidth = b;
    c.strokeStyle = edge;
    c.stroke();
  }
}
export function line(c, xy, color, w = 2) {
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let j = 2; j < xy.length; j += 2) c.lineTo(xy[j], xy[j + 1]);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
}
export function text(c, label, x, y, size, color = navy, edge) {
  c.font = "900 " + size + 'px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (edge) {
    c.lineWidth = 4;
    c.strokeStyle = edge;
    c.strokeText(label, x, y);
  }
  c.fillStyle = color;
  c.fillText(label, x, y);
}
export function art(c, img, k, x, y, w, h = (w * cuts[k][3]) / cuts[k][2]) {
  c.drawImage(img, ...cuts[k], x - w / 2, y - h, w, h);
}
function seeded() {
  let seed = 190;
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function gradient(c, y1, y2, ...stops) {
  const g = c.createLinearGradient(0, y1, 0, y2);
  stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
  return g;
}
function path(c, d, fill, stroke, w = 2) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
  return p;
}
function lamp(c, x, y) {
  ellipse(c, x + 9, y + 1, 17, 4, "#2c424e44");
  rect(c, x - 4, y - 49, 8, 49, 3, navy);
  rect(c, x - 7, y - 11, 14, 12, 3, navy);
  rect(c, x - 1, y - 35, 2, 24, 1, "#709092");
  for (const dy of [16, 43])
    rect(c, x - 5, y - dy, 10, 3, 1, "#efad41", navy, 1);
  c.save();
  c.translate(x, y - 48);
  path(c, "M-7 3L-11 -17H11L7 3Z", "#ffbc43", navy, 3);
  rect(c, -5, -15, 10, 15, 2, "#ffffbf");
  line(c, [0, -14, 0, 1], navy, 1.5);
  path(c, "M-13 -17L-4 -25L0 -28L4 -25L13 -17Z", "#345373", navy, 3);
  ellipse(c, 0, -28, 3, 3, "#faba43", navy, 1.6);
  c.restore();
}
function hedge(c, x, y, w, rand, bloom) {
  rect(c, x, y - 12, w, 15, 6, "#397847", "#277054", 1.6);
  for (let j = x + 5; j < x + w - 4; j += 10) {
    const h = rand() * 4;
    ellipse(c, j, y - 9 - h, 7, 7, "#71b639");
    ellipse(c, j - 1, y - 12 - h, 5, 4, "#a7d846");
    if (rand() < 0.71 && bloom) {
      const color = rand() > 0.4 ? "#ff6861" : "#fff4d9";
      for (let i = 0; i < 4; i++)
        ellipse(
          c,
          j + 2 * Math.sin(i * 1.57),
          y - 11 + 2 * Math.cos(i * 1.57),
          2.2,
          2.2,
          color,
        );
      ellipse(c, j, y - 11, 1.8, 1.8, "#ffb01e");
    }
  }
}
function fence(c, x, y, w) {
  rect(c, x, y - 12, w, 9, 2, "#ffe8b3", "#bc8052", 1.8);
  for (let j = x + 2; j < x + w - 2; j += 11)
    rect(c, j - 3, y - 17, 7, 19, 2, "#fffadd", "#c78e57", 1.4);
}
function rail(c, x, y, n) {
  for (let h of [-15, -5]) {
    line(c, [x, y + h, x + n * 31, y + h], "#2c5473", 5);
    line(c, [x, y + h - 2, x + n * 31, y + h - 2], "#669ab0", 1.8);
  }
  for (let i = 0; i <= n; i++) {
    const a = x + i * 31;
    rect(c, a - 3.5, y - 22, 7, 24, 2, "#1b516b", navy, 1.4);
    ellipse(c, a, y - 22, 4.5, 3.4, "#ffcd63", navy, 1.4);
  }
}
function buoy(c, x, y) {
  ellipse(c, x, y, 13, 13, "#d34937", navy);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(x, y, 9, i * 1.57 - 0.28, i * 1.57 + 0.28);
    c.lineWidth = 6;
    c.strokeStyle = chalk;
    c.stroke();
  }
  ellipse(c, x, y, 5.6, 5.6, "#23678d", navy, 1.6);
}
function chair(c, x, y) {
  for (const a of [-22, 22]) line(c, [x + a, y, x + a, y - 24], navy, 5);
  for (const h of [7, 16, 24]) {
    rect(c, x - 32, y - h, 64, 7, 2, "#db7c37", "#763b29", 1.7);
    line(c, [x - 30, y - h + 1, x + 30, y - h + 1], "#ffc768", 2);
  }
}
function jetty(c, x, y) {
  ellipse(c, x + 4, y + 2, 48, 10, "#11628568");
  for (let j = 0; j < 10; j++)
    rect(
      c,
      x - 42,
      y + j * 10,
      84,
      11,
      2,
      j % 2 ? "#dc9046" : "#efa755",
      "#87412b",
      1.8,
    );
  for (let j of [4, 65])
    for (let a of [-40, 40]) {
      rect(c, x + a - 6, y + j - 9, 12, 23, 3, "#a4552f", "#773920", 2);
      ellipse(c, x + a, y + j - 9, 6, 4, "#ffce80", "#773920");
    }
}
function road(c) {
  // Asphalt, raised curbs, broken edge lines.
  const d = "M188 195 V437 Q188 490 241 490 H1199 Q1252 490 1252 437 V195";
  for (const [w, col] of [
    [147, "#cca970"],
    [143, "#fff1ce"],
    [123, "#aa896d"],
    [119, "#faf4db"],
    [106, "#aaa4a0"],
    [100, "#424760"],
    [92, "#606880"],
  ])
    path(c, d, null, col, w);
  for (const side of [-1, 1]) {
    const a = 188 + side * 38,
      b = 1252 - side * 38,
      y = 490 - side * 38;
    c.setLineDash([14, 15]);
    path(
      c,
      "M" +
        a +
        " 201V437Q" +
        a +
        " " +
        y +
        " 241 " +
        y +
        "H1199Q" +
        b +
        " " +
        y +
        " " +
        b +
        " 437V201",
      null,
      "#f9f2dcba",
      3,
    );
    c.setLineDash([]);
  }
  for (const x of [188, 1252]) {
    for (let i = -3; i <= 3; i++)
      rect(c, x + i * 10 - 3, 247, 6, 23, 1, "#ecead6");
  }
  const rand = seeded();
  for (let i = 0; i < 1100; i++) {
    const x = 240 + rand() * 954,
      y = 449 + rand() * 80;
    ellipse(
      c,
      x,
      y,
      rand() * 1.4 + 0.5,
      0.65,
      rand() < 0.5 ? "#c7d4e330" : "#373c5438",
    );
  }
  for (const p of points) {
    ellipse(c, p.x, p.y + 3, 27, 17, "#363c55");
    ellipse(c, p.x, p.y, 27, 17, "#edc48e", "#424560", 2);
    ellipse(c, p.x, p.y - 2, 26, 15, "#ffeeca", "#fffbe6", 2);
    ellipse(c, p.x, p.y - 2, 19, 10, "#fff2d3", "#e4bc89", 1.3);
    ellipse(c, p.x, p.y - 2, 4, 2.6, "#dcad73");
  }
}
export function scenery(c, img) {
  const rand = seeded();
  c.lineJoin = c.lineCap = "round";
  // Sand banks and sea wall.
  const shore =
    "M-95 327 Q-17 309 28 198 Q76 99 187 110 Q333 79 436 180 Q531 234 712 204 Q940 160 1040 185 Q1112 186 1180 134 Q1340 56 1436 242 Q1462 300 1539 342 C1687 416 1606 610 1513 599 Q1450 593 1393 637 Q1310 692 1163 648 Q1032 606 873 646 Q615 714 484 648 Q390 597 226 652 Q48 730 -78 596 C-268 594 -247 335 -95 327Z";
  for (const [w, col] of [
    [104, "#38dfcf52"],
    [62, "#58efda83"],
    [29, "#a7f9dfab"],
    [13, "#f4fff1"],
  ])
    path(c, shore, null, col, w);
  const land = path(c, shore, "#ffe099", "#efd285", 3);
  c.save();
  c.clip(land);
  for (let j = 0; j < 2100; j++) {
    const x = rand() * 1720 - 140,
      y = rand() * 590 + 105;
    ellipse(
      c,
      x,
      y,
      rand() * 3 + 1,
      1,
      rand() > 0.4 ? "#da994555" : "#fff4cfbb",
    );
  }
  const lawn =
    "M-61 372Q0 330 53 223Q94 130 224 154Q344 101 417 200Q481 235 656 232Q879 185 1030 207Q1120 222 1211 154Q1341 111 1420 277Q1443 321 1514 375C1644 456 1573 603 1449 536Q1385 517 1350 571H101Q16 573 -80 530C-195 531 -178 388 -61 372Z";
  path(c, lawn, "#aada58", "#e1ec84", 14);
  path(c, lawn, null, "#73bf57", 3);
  for (let i = 0; i < 700; i++) {
    const x = rand() * 1580 - 60,
      y = rand() * 300 + 246;
    line(
      c,
      [x, y, x + 3, y + 3, x + 7, y - 1],
      rand() < 0.7 ? "#77bb44" : "#d7ee6b",
      2,
    );
  }
  c.restore();
  jetty(c, 188, 71);
  jetty(c, 1252, 74);
  // Rounded promenade.
  rect(c, 48, 530, 1344, 96, 45, "#b27b52", "#946445", 3);
  for (let x = 100; x < 1360; x += 36) line(c, [x, 605, x, 624], "#714b3a", 2);
  rect(c, 48, 525, 1344, 86, 44, "#f6d395", "#fff7cd", 5);
  c.save();
  c.clip();
  for (let row = 0; row < 4; row++)
    for (let x = 40 - (row % 2) * 20; x < 1400; x += 44)
      rect(
        c,
        x,
        526 + row * 21,
        43,
        20,
        2,
        rand() > 0.6 ? "#ffe9bc" : "#ffe3ac",
        "#edc690",
        1,
      );
  c.restore();
  road(c);
  // Waterfront gardens and landmark.
  for (const [x, y, w] of [
    [92, 245, 100],
    [1372, 268, 148],
    [480, 272, 122],
    [570, 263, 85],
    [1050, 271, 122],
    [1145, 246, 89],
    [45, 495, 112],
    [1411, 487, 124],
    [-85, 438, 116],
    [1509, 470, 126],
    [-16, 400, 110],
    [1450, 411, 104],
    [804, 257, 108],
    [900, 240, 70],
    [696, 250, 72],
  ])
    art(c, img, 6, x, y, w);
  for (const [x, y, w] of [
    [62, 376, 132],
    [1376, 372, 126],
    [658, 276, 91],
    [1145, 272, 121],
    [21, 548, 103],
    [-87, 520, 125],
    [1515, 510, 115],
    [742, 266, 78],
  ])
    art(c, img, 5, x, y, w);
  ellipse(c, 325, 216, 87, 15, "#578e3f");
  art(c, img, 7, 325, 221, 168);
  for (let x of [
    254, 311, 365, 417, 538, 606, 680, 752, 827, 905, 983, 1060, 1135,
  ])
    hedge(c, x, 257, 49, rand, true);
  for (let x of [103, 1337]) for (let y of [268, 465]) lamp(c, x, y);
  rect(c, 268, 260, 904, 143, 12, "#74af42", "#66863e", 3);
  for (let i = 0; i < 6; i++) {
    const x = 340 + i * 152;
    rect(
      c,
      x - 70,
      263,
      140,
      144,
      9,
      i % 2 ? "#a9d958" : "#b8e16b",
      "#e8f492",
      2,
    );
    for (let j = 0; j < 26; j++) {
      const a = x - 63 + rand() * 126,
        y = 268 + rand() * 125;
      line(
        c,
        [a - 2, y - 2, a, y, a + 3, y - 4],
        rand() > 0.38 ? "#83c24a" : "#edf28e",
        1.8,
      );
    }
    for (let n = 0; n < 5; n++)
      rect(c, x - 14, 348 + n * 12, 28, 11, 2, "#fff0c2", "#d6b471", 1);
    hedge(c, x - 66, 281, 132, rand, false);
    for (const dx of [-65, 14]) {
      hedge(c, x + dx, 395, 51, rand, true);
      fence(c, x + dx, 408, 51);
    }
  }
  for (let x of [266, 722, 1174]) lamp(c, x, 411);
  for (const [x, title] of [
    [437, "渔人码头"],
    [992, "滨海大道"],
  ]) {
    rect(c, x - 53, 560, 106, 26, 9, "#143751", "#fff1bd", 2);
    text(c, title, x, 572, 15, "#fff3c9");
    for (let dx of [-44, 44]) ellipse(c, x + dx, 573, 2, 2, "#fcb545");
  }
  for (let x of [169, 416, 688, 938, 1184]) {
    rail(c, x - 93, 607, 6);
    buoy(c, x, 596);
  }
  for (let x of [275, 798, 1076]) chair(c, x, 590);
  for (let x of [209, 522, 919, 1280]) lamp(c, x, 599);
  for (let x of [357, 603, 1142]) {
    rect(c, x - 36, 585, 72, 17, 5, "#cf7142", "#763d36", 2);
    hedge(c, x - 35, 590, 70, rand, true);
  }
  for (let x of [85, 1355]) art(c, img, 5, x, 622, 128);
}

const sparkles = Array.from({ length: 300 }, (_, i) => [
  ((i * 773.6) % 2300) - 410,
  ((i * i * 49.29 + i * 73) % 1450) - 330,
  i * 3,
]);
export function sea(c, img, t) {
  c.fillStyle = gradient(
    c,
    -150,
    960,
    "#057eab",
    "#1abacc",
    "#62e6d6",
    "#11bfca",
    "#037baa",
  );
  c.fillRect(-700, -700, 2840, 2210);
  for (const [x, y, a] of sparkles) {
    const ty = y + Math.sin(a + t) * 4;
    const light = Math.sin(t * 2 + a);
    const tx = x + Math.cos(a + t * 0.6) * 9;
    if (light > 0.88) {
      line(c, [tx - 4, ty, tx + 4, ty], "#faffec", 2);
      line(c, [tx, ty - 5, tx, ty + 5], "#faffec", 2);
    } else line(c, [tx - 6, ty, tx + 14 + 10 * light, ty], "#cbfff77a", 2.5);
  }
  {
    const x = 1037,
      y = 149,
      w = 111;
    ellipse(c, x, y, w * 0.46, 7, "#005d9190");
    c.save();
    c.translate(x, y + Math.sin(t * 1.6 + x) * 3);
    c.rotate(Math.sin(t + x) * 0.043);
    art(c, img, 8, 0, 0, w);
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    const x = 480 + i * 45 + Math.sin(t * 0.29) * 60,
      y = 106 + i * 18 + 7 * Math.sin(i + t * 0.74),
      h = 5 + Math.sin(t * 4 + i) * 3;
    line(
      c,
      [x - 11, y - h, x - 4, y - h + 1, x, y, x + 5, y - h + 1, x + 12, y - h],
      "#faffec",
      2.7,
    );
  }
}
export function boat(c, img, t) {
  const x = 1180 + Math.sin(t * 0.27) * 15,
    y = 767 + Math.sin(t * 1.8) * 3;
  ellipse(c, x, y, 74, 9, "#08659488");
  for (let k = 0; k < 3; k++)
    line(
      c,
      [x - 50 + k * 8, y + k * 4 + 1, x + 33 + k * 4, y + k * 4 + 1],
      "#bcfff6b9",
      1.5,
    );
  c.save();
  c.translate(x, y);
  c.rotate(Math.sin(t) * 0.046);
  art(c, img, 8, 0, 0, 116);
  c.restore();
}
const heights = [0, 76, 109, 115, 148, 181],
  widths = [0, 88, 101, 137, 126, 142];
function house(c, img, x, lv) {
  ellipse(c, x + 6, 369, lv ? widths[lv] * 0.49 : 40, 10, "#32552755");
  if (lv) art(c, img, lv - 1, x, 369, widths[lv], heights[lv]);
  else {
    rect(c, x - 6, 321, 12, 48, 3, "#cb7d40", "#72452f", 3);
    rect(c, x - 45, 296, 90, 45, 8, "#ce7832", "#72362a", 3);
    rect(c, x - 41, 299, 82, 36, 6, "#fff6da");
    text(c, "待 售", x, 316, 20, "#95411d");
  }
}
export function property(c, img, t, i, amount, active, hover, fx, face) {
  const x = points[i + 3].x,
    lv = t.lv,
    sold = t.owner >= 0,
    col = sold ? ownerColor[t.owner] : "#20cab0";
  if (active || hover)
    rect(
      c,
      x - 69,
      258,
      138,
      151,
      12,
      "#fff9d434",
      hover ? "white" : "#ffda40",
      5,
    );
  const age = fx?.age ?? 2;
  if (age < 0.62 && fx.op === "build") {
    c.save();
    c.translate(age < 0.2 ? Math.sin(age * 94) * 3 : 0, 0);
    house(c, img, x, Math.max(0, lv - 1));
    c.restore();
    if (age > 0.29) {
      c.save();
      c.beginPath();
      c.rect(x - 80, 369 - (heights[lv] * (age - 0.29)) / 0.33, 160, 210);
      c.clip();
      house(c, img, x, lv);
      c.restore();
    }
  } else if (!sold || lv) house(c, img, x, lv);
  else {
    const y =
      325 - (age < 1 ? Math.abs(Math.sin(age * 9)) * 20 * (1 - age) : 0);
    rect(c, x - 5, y, 10, 369 - y, 3, "#c27a3c", "#70442c");
    ellipse(c, x, y, 31, 31, navy);
    ellipse(c, x, y, 28, 28, col);
    c.drawImage(face, 51, 7, 154, 154, x - 24, y - 24, 48, 48);
  }
  if (sold) {
    const px = x - 59;
    line(c, [px, 380, px, 342], navy, 4);
    path(c, "M" + px + " 342l27 4 -6 8 5 8 -26 -4Z", col, navy, 2);
    ellipse(c, px, 341, 3.5, 3.5, chalk, navy, 1.5);
  }
  if (age < 0.83 && fx.op === "build" && age > 0.12) {
    c.save();
    c.globalAlpha = Math.min(1, (0.83 - age) * 6, (age - 0.12) * 12);
    for (const dx of [-54, 0])
      line(
        c,
        [x + dx, 369, x + dx + 54, 296, x + dx, 296, x + dx + 54, 369],
        "#655246",
        4,
      );
    for (let k = 0; k < 3; k++) {
      rect(c, x - 55 + k * 54, 280, 5, 92, 1, "#e1ae75", navy, 1.5);
      rect(c, x - 59, 292 + k * 32, 118, 6, 2, "#ffc24b", "#764825", 1.6);
    }
    for (let n = 0; n < 10; n++)
      ellipse(
        c,
        x + Math.sin(n * 6.9) * age * 106,
        372 - ((n % 4) + 2) * age * 13,
        12 + age * 12,
        12 + age * 9,
        "#fff5dcc9",
      );
    c.restore();
  }
  if (age < 1.22) {
    const r = fx.op === "buy" ? age : age - 0.55;
    for (let j = 0; j < 10 && r >= 0 && r < 0.7; j++) {
      const a = j * 2.4,
        u = x + Math.sin(a) * (42 + r * 65),
        v = 335 + Math.cos(a) * 42 - 65 * r,
        d = 7 * (1 - r / 0.7);
      line(c, [u - d, v, u + d, v], "#fff697", d * 0.6);
      line(c, [u, v - d, u, v + d], "white", d * 0.6);
    }
  }
  const w = 116;
  c.save();
  c.translate(0, -10);
  rect(c, x - w / 2, 385, w, 32, 11, navy, navy, 2.5);
  rect(c, x - w / 2, 383, w, 31, 11, navy, active ? "white" : col, 2);
  rect(c, x - 55, 386, sold ? 32 : 43, 25, 8, col);
  text(c, sold ? lv + "级" : "地价", x - (sold ? 39 : 33), 397, 14);
  text(
    c,
    "¥" + format(sold ? amount : t.price),
    x + (sold ? 16 : 22),
    397,
    17,
    "#fffaf0",
  );
  c.restore();
}
