// World coordinates are shared with the low-resolution land mask. Everything
// above the grass is painted into the current DPR / zoom road cache.
import { scenery } from "./atlas.js";
export const islandsPlan = [
  [13.6, 5.25, 4.3, 3.2, "city"],
  [22.4, 4.8, 4.4, 3.35, "beach"],
  [13.7, 23, 4.4, 3.3, "village"],
  [22.6, 23.15, 4.3, 3.5, "marina"],
  [5.3, 13.7, 4.3, 4.3, "old"],
  [30.9, 14, 4.4, 4.4, "coast"],
];
export const sandbars = [
  [5, 4],
  [30, 4],
  [5, 24],
  [30, 24],
  [14, 14],
  [23, 14],
  [18, -1.4],
  [18, 29.4],
];
const navy = "#234762",
  ivory = "#fff7dc",
  red = "#f26b49",
  aqua = "#17aeac",
  blue = "#438dcc",
  gold = "#ffc441",
  wood = "#96543c";
const stamps = {
  palm: 5,
  tree: 6,
  lighthouse: 7,
  cottage: 0,
  villa: 1,
  row: 2,
};
const coast = [
  ["palm", -183, -172, 98],
  ["tree", -233, -163, 68],
  ["parasol", -100, -185, 94, red],
  ["parasol", -5, -205, 82, aqua],
  ["parasol", 61, -170, 79, red],
  ["palm", 143, -161, 88],
  ["palm", 203, -136, 72],
  ["villa", -213, -21, 91],
  ["cottage", -291, 10, 79],
  ["tree", -141, -40, 73],
  ["palm", -95, -30, 83],
  ["wheel", 95, 57, 192],
  ["kiosk", 212, 58, 74, red],
  ["lamp", -18, 54, 28],
  ["flowers", -70, 81, 56],
  ["lighthouse", -207, 182, 142],
  ["palm", -125, 183, 95],
  ["tree", -65, 191, 66],
  ["row", 154, 211, 125],
  ["palm", 242, 190, 83],
  ["tree", 70, 217, 62],
  ["parasol", -89, 300, 76, aqua],
  ["palm", 96, 310, 87],
];
const old = [
  ["tree", -192, -145, 95],
  ["row", -93, -154, 132],
  ["villa", 35, -195, 83],
  ["tree", 118, -156, 91],
  ["tree", 183, -128, 68],
  ["kiosk", -225, 0, 94, red],
  ["kiosk", -132, -16, 85, aqua],
  ["clock", 44, 22, 116],
  ["cottage", 160, 5, 89],
  ["villa", 250, 25, 95],
  ["flowers", -176, 25, 68],
  ["lamp", -59, 18, 30],
  ["lamp", 144, 55, 30],
  ["flowers", 199, 63, 56],
  ["tree", -243, 171, 110],
  ["villa", -143, 185, 101],
  ["tree", -65, 196, 61],
  ["bench", 68, 165, 83],
  ["palm", 144, 181, 104],
  ["parasol", 226, 189, 81, red],
  ["kiosk", -106, 275, 75, gold],
  ["tree", 119, 278, 94],
];
const scenes = {
  coast,
  old,
  city: [
    ["tree", -204, -65, 90],
    ["row", -90, -90, 124],
    ["clock", 92, -71, 103],
    ["tree", 207, -54, 98],
    ["kiosk", -189, 129, 81, aqua],
    ["tree", -105, 149, 76],
    ["villa", 141, 152, 103],
    ["tree", 233, 128, 72],
  ],
  beach: [
    ["palm", -198, -54, 103],
    ["parasol", -105, -85, 84, red],
    ["parasol", 7, -93, 86, aqua],
    ["palm", 98, -71, 79],
    ["tree", 174, -60, 61],
    ["lighthouse", -182, 152, 117],
    ["palm", -68, 162, 107],
    ["kiosk", 150, 146, 90, gold],
    ["palm", 245, 119, 83],
  ],
  village: [
    ["tree", -219, -68, 78],
    ["villa", -130, -78, 92],
    ["row", -8, -90, 125],
    ["tree", 100, -66, 81],
    ["cottage", 186, -57, 90],
    ["kiosk", -170, 133, 93, red],
    ["tree", -78, 146, 79],
    ["clock", 112, 173, 91],
    ["flowers", 199, 145, 66],
  ],
  marina: [
    ["palm", -185, -59, 99],
    ["villa", -91, -83, 91],
    ["cottage", 7, -85, 80],
    ["palm", 95, -64, 93],
    ["kiosk", 198, -52, 82, aqua],
    ["tree", -181, 134, 80],
    ["parasol", -83, 164, 88, red],
    ["lighthouse", 131, 158, 112],
    ["palm", 227, 133, 81],
  ],
};
// Components share a bottom centre anchor. Unit width 100. Back-to-front
// placement order is explicit, so no decoration ever enters the hit map.
function brushes(c, far) {
  const paint = (fill, stroke = navy, w = 3) => {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke();
    }
  };
  function box(x, y, w, h, r, fill, stroke = navy, line = 3) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(fill, stroke, line);
  }
  function dot(x, y, r, h, fill, stroke = navy, w = 3) {
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
    paint(fill, stroke, w);
  }
  function path(points, fill, stroke = navy, w = 3) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    if (fill) c.closePath();
    paint(fill, stroke, w);
  }
  const shadow = () => dot(3, -4, 49, 10, "#37674050", null);
  function lamp() {
    dot(9, -3, 37, 10, "#22404850", null);
    box(-10, -157, 20, 146, 6, "#406581", navy, 7);
    box(-6, -148, 4, 119, 2, "#98cad2", null);
    box(-19, -40, 38, 32, 6, "#41607a", navy, 7);
    box(-28, -16, 56, 13, 4, navy, null);
    box(-24, -135, 48, 13, 4, gold, navy, 6);
    path([-36, -203, 36, -203, 25, -137, -25, -137], "#ffa436", navy, 8);
    box(-20, -196, 40, 46, 8, "#fff7a6", null);
    box(-14, -189, 14, 30, 6, "#fffefa", null);
    dot(0, -231, 10, 12, gold, navy, 6);
    path(
      [-46, -204, -15, -226, 15, -226, 46, -204, 46, -198, -46, -198],
      "#327899",
      navy,
      8,
    );
    path([-25, -209, -11, -219, 7, -219], null, "#9ad6de", 5);
  }
  function wheel() {
    shadow();
    const spoke = (i, r) => [
      Math.cos((i * Math.PI) / 6) * r,
      -63 + Math.sin((i * Math.PI) / 6) * r,
    ];
    for (let i = 0; i < 6; i++)
      path([...spoke(i, 43), ...spoke(i + 6, 43)], null, ivory, 1.9);
    for (const [radius, hue, line] of [
      [42, navy, 4],
      [42, gold, 1.9],
      [32, "#6397a3", 1.5],
    ])
      dot(0, -63, radius, radius, null, hue, line);
    for (const color of [navy, ivory])
      path([-25, -5, 0, -63, 25, -5], null, color, color === navy ? 6 : 3);
    box(-33, -8, 66, 7, 3, "#43b5c3", navy, 2);
    for (let i = 0; i < 12; i++) {
      const [x, y] = spoke(i, 42),
        hue = [red, aqua, gold, blue][i % 4];
      box(x - 5.6, y - 2, 11.2, 10.5, 3.5, hue, navy, 1.6);
      box(x - 4.4, y - 1, 8.8, 4.8, 1.6, ivory, null);
      box(x - 6.1, y - 4, 12.2, 3.5, 1.7, hue, navy, 1.2);
    }
    dot(0, -63, 8, 8, red, navy, 2);
    dot(0, -63, 4, 4, gold, ivory, 1);
  }
  function awning(hue) {
    box(-46, -58, 92, 22, 5, ivory);
    for (let i = 0; i < 7; i++) {
      const x = -45 + i * 13;
      box(x, -59, 13, 22, [1, 1, 6, 6], i % 2 ? ivory : hue, null);
    }
    path([-47, -60, 47, -60], null, navy, 4);
  }
  function kiosk(hue) {
    shadow();
    box(-37, -69, 74, 63, 5, "#ffc781");
    box(21, -64, 12, 56, 1, "#e7884c", null);
    box(-29, -51, 58, 29, 3, "#5086a1");
    box(-23, -40, 44, 11, 1, "#225470", null);
    for (const x of [-16, -6, 7, 17])
      dot(x, -28, 5, 4, x > 0 ? red : gold, null);
    box(-41, -25, 82, 10, 3, ivory);
    box(-39, -16, 78, 11, 3, hue);
    path([-44, -61, -31, -77, 31, -77, 44, -61], hue);
    path([-33, -69, -29, -73, 13, -73], null, ivory, 3);
    awning(hue);
    path([0, -78, 0, -102], null, navy, 4);
    path([0, -101, 21, -95, 0, -88], gold);
  }
  function clock() {
    shadow();
    box(-44, -53, 88, 47, 5, "#ed8c55");
    for (const x of [-40, 28]) box(x, -39, 12, 22, 4, "#598ca5");
    box(-30, -107, 60, 101, 4, "#ffd68a");
    box(12, -104, 14, 95, 2, "#efa268", null);
    box(-13, -41, 26, 35, [12, 12, 0, 0], "#365979");
    for (let i = 0; i < 4; i++) {
      box(-26, -40 + 7 * i, 8, 4, 1, "#ed9d58", null);
      box(18, -40 + 7 * i, 8, 4, 1, "#d88750", null);
    }
    for (const h of [-52, -106]) box(-35, h, 70, 8, 3, ivory);
    dot(0, -76, 19, 19, ivory, navy, 4);
    for (let j = 0; j < 12; j++)
      dot(
        14 * Math.sin((j * Math.PI) / 6),
        -76 + 14 * Math.cos((j * Math.PI) / 6),
        1.35,
        1.35,
        navy,
        null,
      );
    path([0, -88, 0, -76, 9, -71], null, navy, 4);
    path([0, -16, 0, -32], null, "#6bb0bc", 2);
    dot(-5, -25, 2, 2, gold, null);
    path([-39, -106, 0, -153, 39, -106], "#367bb1", navy, 4);
    path([-21, -113, 0, -143, -6, -113], "#79cedc", null);
    path([0, -153, 39, -106, 20, -106], "#28537d", navy, 2);
    dot(0, -153, 5, 5, gold);
    box(-36, -10, 72, 9, 3, ivory);
  }
  function parasol(hue) {
    dot(0, -8, 49, 14, "#7963484f", null);
    box(-4, -64, 8, 59, 2, ivory, wood);
    for (const x of [-32, 17]) {
      box(x, -25, 16, 25, 3, ivory, wood, 2);
      box(x + 5, -23, 6, 20, 2, hue, null);
    }
    dot(0, -56, 47, 23, ivory, wood, 2);
    for (let i = 0; i < 8; i += 2) {
      c.beginPath();
      c.moveTo(0, -69);
      c.ellipse(0, -56, 47, 23, 0, (i * Math.PI) / 4, ((i + 1) * Math.PI) / 4);
      paint(hue, null);
    }
    dot(0, -56, 47, 23, null, wood, 2);
    dot(0, -69, 4, 4, gold, wood, 2);
  }
  function flowers() {
    box(-44, -23, 88, 22, 5, "#d68152", wood);
    for (let i = -2; i <= 2; i++) {
      dot(i * 17, -30, 13, 12, "#64a637", "#376949", 3);
      dot(i * 17, -34, 6, 6, i % 2 ? ivory : red, null);
      dot(i * 17, -34, 2, 2, gold, null);
    }
    box(-49, -20, 98, 7, 2, "#ffcc8c", wood);
  }
  function bench() {
    shadow();
    for (const x of [-31, 27]) box(x, -53, 6, 50, 2, navy);
    for (const y of [-54, -39, -22]) box(-47, y, 94, 13, 3, "#eb974d", wood);
    box(-48, -24, 96, 7, 2, "#ffd386", wood, 2);
  }
  const parts = { lamp, wheel, flowers, kiosk, parasol, clock, bench };
  function place(key, x, y, width, color = red) {
    if (far && width < 65) return;
    if (key in stamps) {
      scenery(c, stamps[key], x, y, width);
      return;
    }
    c.save();
    c.translate(x, y);
    c.scale(width / 100, width / 100);
    parts[key](color);
    c.restore();
  }
  function pier(y) {
    for (let i = 0; i < 10; i++)
      box(-35, y - 80 + i * 14, 70, 14, 2, "#edac66", wood, 2.5);
    for (const x of [-33, 33])
      for (let j = 0; j < 3; j++) {
        const h = y - 79 + j * 56;
        box(x - 5, h, 10, 20, 2, wood);
        dot(x, h, 7, 5, "#ffdb8e", wood, 2);
      }
  }
  function promenade(w, h) {
    const avenue = new Path2D();
    avenue.moveTo(-w * 0.67, 58);
    avenue.bezierCurveTo(-154, -42, 58, 141, w * 0.62, 92);
    avenue.moveTo(0, h - 55);
    avenue.bezierCurveTo(16, 213, -44, 92, 0, 58);
    if (h > 400) {
      avenue.moveTo(-3, 44);
      avenue.bezierCurveTo(-147, 3, -10, -91, -34, -181);
    }
    for (const [line, stroke] of [
      [44, "#bf9555"],
      [39, "#ffebae"],
      [30, "#f9d592"],
    ]) {
      c.lineWidth = line;
      c.strokeStyle = stroke;
      c.stroke(avenue);
    }
    for (const [x, y, r] of [
      [-w * 0.67, 58, 47],
      [w * 0.62, 92, 43],
      [0, 59, 57],
      ...(h > 400 ? [[-34, -181, 115]] : []),
    ]) {
      dot(x, y, r, r * 0.5, "#ffe2a2", "#e7b86f", 3);
      if (!far) dot(x, y, r - 8, r * 0.5 - 6, null, "#fff0bc", 3);
    }
    pier(h);
  }
  function lookout(east) {
    const edge = east ? wood : "#52697b";
    box(-52, -45, 104, 108, 11, "#247e8d", null);
    box(-52, -49, 104, 106, 10, east ? "#b46d47" : "#90a2ab", edge);
    box(-52, -53, 104, 101, 9, east ? "#ffd293" : "#e1dfcb", edge);
    for (let j = 0; j < 6; j++) {
      const y = -40 + j * 15;
      path([-49, y, 49, y], null, east ? "#d99765" : "#b4b7ab", 2);
      if (!east)
        for (let x = j % 2 ? -20 : -35; x < 45; x += 32)
          path([x, y, x, y + 13], null, "#b4b7ab", 2);
    }
    for (const y of [-48, 36]) {
      box(-48, y, 96, 6, 3, ivory, edge, 2);
      for (const x of [-43, 0, 43]) box(x - 4, y - 5, 8, 14, 2, ivory, edge, 2);
    }
    if (east) {
      c.save();
      c.rotate(-Math.PI / 2);
      place("bench", 0, 6, 59);
      c.restore();
      place("flowers", 23, 27, 32);
    } else {
      place("lamp", -18, 16, 24);
      place("flowers", 12, 29, 52);
    }
  }
  return { place, promenade, lookout };
}
export function createScenery(tiles, roads, entrances) {
  const ring = roads
    .filter((r) => !r.shortcut)
    .flatMap((r) => r.path.slice(0, -1))
    .map((i) => tiles[i]);
  const verge = [];
  ring.forEach((t, j) => {
    if (t.big || j % 3 === 2) return;
    const prev = ring[(j + ring.length - 1) % ring.length],
      next = ring[(j + 1) % ring.length];
    const a = Math.atan2(next.y - prev.y, next.x - prev.x),
      side = j % 2 ? 1 : -1;
    const x = t.x + side * Math.sin(a) * 0.85,
      y = t.y - side * Math.cos(a) * 0.85 + 0.15;
    if (
      tiles.some(
        ({ plot }) =>
          plot &&
          Math.abs(plot.x - x) < plot.w / 2 + 0.3 &&
          Math.abs(plot.y - y + 0.3) < plot.h / 2 + 0.35,
      ) ||
      entrances.some(
        ([, cx, cy, w]) =>
          Math.abs(cx - x) < w / 2 + 0.34 &&
          Math.abs(cy - y + 0.3) < w / 2 + 0.36,
      ) ||
      (Math.abs(x - 18) > 17 && Math.abs(y - 14) < 1)
    )
      return;
    verge.push([x, y, j % 3 === 0 ? "lamp" : t.d === 1 ? "palm" : "tree"]);
  });
  return (c, X, Y, unit, w, h) => {
    c.save();
    c.lineJoin = c.lineCap = "round";
    c.imageSmoothingQuality = "high";
    const { place, promenade, lookout } = brushes(c, unit < 36);
    function group(x, y, r, draw) {
      const a = X(x),
        b = Y(y),
        size = unit * r;
      if (a < -size || a > w + size || b < -size || b > h + size) return;
      c.save();
      c.translate(a, b);
      c.scale(unit / 100, unit / 100);
      draw();
      c.restore();
    }
    for (const [x, y, rx, ry, kind] of islandsPlan)
      group(x, y, ry + 1.6, () => {
        promenade(rx * 100, ry * 100);
        for (const item of scenes[kind]) place(...item);
      });
    for (const [x, y] of sandbars)
      group(x, y, 1.5, () => {
        place("palm", -26, 19, 98);
        place("palm", 38, 25, 68);
      });
    // Narrow stone quays join the eight projecting plots without adding lots.
    for (const i of [48, 93]) {
      const t = tiles[i],
        east = i === 48;
      group(t.x, t.y, 7, () => {
        c.scale(east ? 1 : -1, 1);
        for (const [x, width, color] of [
          [55, 90, "#29adb9"],
          [55, 86, "#fff3bc"],
          [55, 80, "#da985a"],
          [55, 75, "#8bbc5e"],
          [55, 70, "#badf80"],
        ]) {
          c.fillStyle = color;
          c.fillRect(x, -556, width, 1112);
        }
        for (let j = -4; j < 4; j++) {
          const y = (j + 0.5) * 139.5;
          c.fillStyle = "#91c960";
          c.beginPath();
          c.ellipse(97, y, 24, 6, 0, 0, Math.PI * 2);
          c.fill();
          if (unit > 50)
            for (let n = 0; n < 3; n++) {
              c.fillStyle = n === 1 ? gold : ivory;
              c.beginPath();
              c.arc(86 + n * 11, y - 2 - (n % 2) * 3, 3, 0, Math.PI * 2);
              c.fill();
            }
        }
      });
    }
    for (const [x, y, key] of verge)
      group(x, y, 1, () => place(key, 0, 0, key === "lamp" ? 34 : 62));
    for (const i of [48, 93]) {
      const t = tiles[i],
        east = i === 48;
      group(t.x + (east ? 1 : -1) * 1.08, t.y, 1, () => lookout(east));
    }
    c.restore();
  };
}
