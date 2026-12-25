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
  sea(document.querySelector("#sea"));
  document.querySelectorAll("[data-art]").forEach(draw);
}
// Static city artwork, drawn once and cached under the interactive board.
function palm(x, y) {
  line(x, y, x + 4, y - 19, "#744938", 3);
  line(x, y, x + 4, y - 19, "#ed9e59");
  for (let i = -2; i <= 2; i++) {
    let fx = x + 4 + 7 * i,
      fy = y - 31 + Math.abs(i) * 6;
    line(x + 4, y - 19, fx, fy - 4, "#197861", 4);
    line(fx, fy - 4, fx + i, fy + 2, "#197861", 3);
    line(x + 4, y - 20, fx, fy - 5, "#60c943", 3);
  }
}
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
export function islands(c) {
  use(c, 48 * 23, 48 * 20);
  rect(0, 0, c.width, c.height, "#2ab4cf");
  for (let i = 0; i < 4200; i++) {
    let x = rng(c.width),
      y = rng(c.height);
    rect(x, y, 2 + rng(10), 1, i % 3 ? "#86e4e2" : "#1aa3c2");
    if (i % 8 === 0) rect(x + 6, y - 1, 4, 1, "#d7fff6");
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const a = j * 3 + i;
      ctx.save();
      ctx.translate(120 + i * 288, 120 + j * 240);
      // Terraced islands with sandy shores, piers and trails.
      ctx.beginPath();
      ctx.rect(24, 24, 240, 192);
      ctx.clip();
      for (let x = 24; x < 264; x++) {
        let coast = Math.round(
          [204, 186, 155, 172, 119, 182, 180, 171, 186][a] +
            14 * Math.sin(x / 27 + a) +
            5 * Math.cos(x / 11) +
            rng(3),
        );
        rect(x, 24, 1, coast, "#95ede1");
        rect(x, 24, 1, coast - 6, "#f1fff1");
        rect(x, 24, 1, coast - 9, "#efb571");
        rect(x, 24, 1, coast - 13, "#ffdf99");
        rect(x, 24, 1, coast - 24, "#428b5d");
        rect(x, 24, 1, coast - 28, "#82c964");
        rect(x, 24, 1, coast - 33, "#abe071");
      }
      for (let k = 0; k < 270; k++) {
        let x = 30 + rng(220),
          y = 30 + rng(a === 4 ? 54 : 92);
        rect(x, y, 3, 2, ["#88cb58", "#fff8b1", "#87c561", "#ffb66b"][k % 4]);
      }
      for (let x = 0; x < 290; x++) {
        let y = 83 + Math.floor(Math.sin((x + a * 20) / 41) * 12);
        rect(x, y, 1, 18, "#89be5c");
        rect(x, y + 1, 1, 15, "#efc482");
        rect(x, y + 2, 1, 12, "#fceac1");
      }
      if (a === 0 || a === 2 || a === 7) {
        for (let r = 0; r < 2; r++)
          for (let n = 0; n < 7; n++) {
            let x = 34 + n * 31 + r * 10,
              y = 85 + 52 * r + rng(6),
              h = 23 + rng(46);
            if (a === 0 && n === 4 && r === 1) h = 87;
            rect(x + 4, y, 25, 4, "#578457");
            block(
              x,
              y,
              26,
              h,
              [light, "#ffe29e", "#95d5e1", white, "#ffad83"][(n + r + a) % 5],
              "#987467",
              "#4184a5",
            );
            rect(x - 1, y - h - 3, 28, 4, [red, "#4984ab", "#268f99"][n % 3]);
            rect(x + 5, y - h - 9, 7, 6, "#6a7780");
            if (h > 53) flag(x + 12, y - h - 15, 13);
          }
      } else {
        for (let n = 0; n < 6; n++)
          home(52 + n * 36, 80 + rng(7), [red, blue, "#e88037"][n % 3]);
        if (a !== 4)
          for (let n = 0; n < 5; n++)
            home(47 + n * 44, 129 + rng(10), [red, red, "#5096bd"][n % 3]);
      }
      for (let n = 0; n < 23; n++) {
        let x = 30 + rng(225),
          y = n % 2 ? 72 + rng(18) : 132 + rng(18);
        if (a === 4) y = 72 + rng(15);
        tree(x, y, n % 4 === 0 ? 2 : 1);
      }
      if (a === 0 || a === 7) {
        for (let n = 0; n < 9; n++) tree(43 + n * 25, 166 + rng(12));
        for (let n = 0; n < 19; n++) {
          let x = 30 + rng(220),
            y = 178 + rng(7);
          rect(x, y, 3, 2, white);
          rect(x + 1, y, 1, 2, red);
        }
      }
      if (a === 1 || a === 5 || a === 6) wheel(127, 97);
      if (a === 4 || a === 2 || a === 3) {
        ctx.save();
        ctx.translate(a === 4 ? 87 : 189, a === 4 ? 106 : 156);
        ctx.scale(1.45, 1.45);
        tower(0, 0);
        ctx.restore();
      }
      if (a === 4 || a === 3 || a === 1) {
        const px = a === 4 ? 123 : 68,
          py = a === 4 ? 95 : 155;
        for (let k = 0; k < 9; k++) {
          rect(px, py + k * 5, 19, 5, brown);
          rect(px + 1, py + k * 5, 17, 4, "#da874e");
          rect(px + 1, py + k * 5, 16, 1, "#ffbf7d");
        }
      }
      if (a === 4) {
        boat(186, 182, 2);
        boat(67, 191, 1);
        gull(220, 135);
      }
      for (let k = 0; k < 5; k++)
        palm(39 + k * 50, a === 4 ? 101 + rng(16) : 151 + rng(13));
      ctx.restore();
    }
  for (let n = 0; n < 9; n++) {
    boat(40 + rng(970), 62, 1);
    boat(40 + rng(970), 907, 1);
  }
  for (let n = 0; n < 4; n++) {
    boat(39, 167 + n * 195, 2);
    boat(1051, 199 + n * 190, 2);
  }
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
