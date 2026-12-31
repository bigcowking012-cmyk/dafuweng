import { drawCommerce, loadCommerce } from "./commerce.js";
import { signText } from "./street-art.js";
// All silhouettes use a shared ground line at y=102, in a 176 × 116 frame.
const cache = new Map();
export const landmarkId = (kind, level) => "tower-" + kind + "-" + level;
export function loadLandmarks(redraw) {
  loadCommerce(() => {
    // Replace early procedural drawings, including any cached before decode.
    cache.clear();
    redraw();
  });
}
export function landmark(kind, level = 1) {
  const key = landmarkId(kind, level);
  if (cache.has(key)) return cache.get(key);
  const el = document.createElement("canvas");
  const density = typeof kind === "number" ? 2 : 3;
  el.width = 176 * density;
  el.height = 116 * density;
  const c = el.getContext("2d");
  c.scale(density, density);
  if (typeof kind === "number" && drawCommerce(c, kind, level)) {
    cache.set(key, el);
    return el;
  }
  c.lineJoin = "round";
  c.lineCap = "round";
  const ink = "#1f334e",
    cream = "#fff6db",
    gold = "#ffbf32",
    lime = "#9ad942",
    red = "#f35546",
    teal = "#13968a",
    blue = "#437aca",
    ice = "#86ecff",
    navy = "#225887";
  function paint(fill, stroke = ink, l = 2.4) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = l;
      c.stroke();
    }
  }
  function rect(x, y, w, h, fill, r = 2, stroke = ink, l) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(fill, stroke, l);
  }
  function circle(x, y, r, fill, stroke = ink, l) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    paint(fill, stroke, l);
  }
  function line(points, color = ink, width = 2.3, fill = null) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    if (fill) c.closePath();
    paint(fill, color, width);
  }
  function label(x, y, msg, size, color = cream) {
    signText(
      c,
      msg,
      x,
      y,
      size,
      color,
      msg === "HOTEL" ? 43 : msg === "MALL" ? 60 : 65,
      size,
    );
  }
  function wing(x, y, w, h, wall, roof, rows = 0) {
    line(
      [x + w - 1, y, x + w + 7, y - 7, x + w + 7, y + h - 7, x + w - 1, y + h],
      ink,
      2,
      "#577597",
    );
    rect(x, y, w, h, wall, 2);
    line(
      [x - 2, y, x + 5, y - 8, x + w + 8, y - 8, x + w + 1, y],
      ink,
      2,
      roof,
    );
    rect(x - 2, y, w + 4, 4, roof, 1, ink, 1.8);
    if (rows) {
      const count = Math.max(1, Math.floor((w - 4) / 12)),
        step = (w - 6) / count;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < count; i++) {
          const u = x + 4 + i * step,
            v = y + 7 + j * 11;
          rect(u, v, step - 2, 7, navy, 1, ink, 1.2);
          rect(
            u + 0.4,
            v + 0.4,
            step - 3,
            3.6,
            (i + j) % 4 ? ice : "#ffe678",
            1,
            null,
          );
        }
    }
  }
  function glass(x, y, w, h) {
    rect(x, y, w, h, navy);
    for (let i = x + 2; i < x + w - 4; i += 10) {
      rect(i, y + 1, 7, h - 2, blue, 0, null);
      line(
        [i, y + 1, i + 7, y + 1, i + 7, y + h * 0.44, i, y + h * 0.7],
        null,
        0,
        ice,
      );
    }
  }
  function door(x, y = 84) {
    rect(x - 13, y, 26, 102 - y, navy);
    rect(x - 10, y + 2, 20, 100 - y, ice);
    line([x, y + 2, x, 101]);
    rect(x - 17, 100, 34, 4, cream, 1);
  }
  function awning(x, y, w, tint = red) {
    for (let j = 0; j < 7; j++) {
      const u = x + (j * w) / 7;
      rect(u, y, w / 7, 12, j % 2 ? cream : tint, 2, ink, 1.4);
    }
  }
  function tree(x, y) {
    rect(x - 2, y - 11, 4, 12, "#d58a47");
    circle(x, y - 13, 8, teal);
    circle(x - 3, y - 17, 7, lime);
    circle(x - 5, y - 20, 2, "#e0fa7d", null);
  }
  function flag(x, y, col = red) {
    line([x, y + 19, x, y]);
    line([x, y, x + 15, y + 4, x, y + 9], ink, 1.6, col);
  }
  function wheel(x, y, r) {
    line([x - 14, 99, x, y, x + 15, 99], ink, 7);
    line([x - 14, 99, x, y, x + 15, 99], gold, 3);
    circle(x, y, r, null, ink, 6);
    circle(x, y, r, null, red, 3);
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5,
        b = x + r * Math.sin(a),
        d = y + r * Math.cos(a);
      line([x, y, b, d], navy, 1.7);
      rect(b - 4.7, d - 3, 9.4, 8, [gold, ice, red][j % 3], 3, ink, 1.8);
    }
    circle(x, y, 7, gold);
    circle(x, y, 3, cream, null);
  }
  const l = level;
  c.beginPath();
  c.ellipse(91, 98, 82, 13, 0, 0, Math.PI * 2);
  paint("#18345448", null);
  rect(13, 89, 150, 16, "#c58249", 6);
  rect(13, 85, 150, 16, "#f4d398", 6);
  if (typeof kind === "number") {
    if (kind === 0) {
      // Hotel, stepped suites and twin wings.
      if (l >= 2) wing(23, 80 - l * 7, 38, 19 + l * 7, "#ffe0a3", red, l - 1);
      if (l >= 3) wing(112, 80 - l * 7, 38, 19 + l * 7, "#ffdc99", red, l - 1);
      if (l === 5) {
        flag(39, 24);
        flag(136, 24);
      }
      wing(53, 67 - l * 10, 66, 34 + l * 10, cream, red, l + 1);
      rect(66, 54 - l * 10, 42, 14, "#bd383b");
      label(87, 62 - l * 10, "HOTEL", 10);
      door(86);
      rect(55, 76, 63, 9, red);
      for (const x of [59, 108]) rect(x, 84, 5, 16, gold);
    } else if (kind === 1) {
      if (l >= 4) wing(47, 42, 82, 45, "#fda266", red, 3);
      if (l === 5) {
        wing(59, 22, 55, 24, cream, teal, 1);
        flag(84, 3);
      }
      const x = 39 - l * 5,
        w = 93 + l * 10,
        y = 68 - Math.min(l, 3) * 6;
      wing(x, y, w, 100 - y, cream, teal);
      glass(x + 5, y + 8, w - 10, 90 - y);
      awning(x + 4, 80, w - 8);
      rect(61, y - 14, 51, 21, "#ef5044", 6);
      label(86, y - 2, "MALL", 15);
      door(86, 82);
      if (l >= 2) wing(30, 77, 20, 23, gold, red, 1);
      if (l >= 3) wing(124, 77, 20, 23, gold, red, 1);
    } else if (kind === 2) {
      if (l >= 2) wing(98, 92 - 9 * l, 43, 8 + 9 * l, "#adbdca", blue, l - 1);
      if (l >= 4)
        wing(53, 72 - (l - 3) * 17, 47, 28 + (l - 3) * 17, cream, blue, l);
      const y = 50 - 8 * l;
      rect(33, y, 11, 99 - y, gold);
      for (let j = y + 3; j < 90; j += 13)
        line([34, j, 42, j + 6, 34, j + 12], ink, 1.6);
      line([14, y + 6, 39, y - 7, 119, y + 6], ink, 2, gold);
      rect(12, y + 5, 118, 8, gold);
      rect(24, y + 11, 26, 15, ice);
      line([112, y + 14, 112, y + 34, 106, y + 39, 101, y + 34], ink, 3);
      if (l >= 3) rect(96, y + 40, 31, 8, red);
      wing(48, 71, 57, 29, cream, gold, 1);
      door(76, 85);
      for (let i = 0; i < 3; i++)
        line([50 + 9 * i, 75, 55 + 9 * i, 80], ink, 4);
    } else if (kind === 3) {
      if (l >= 2) wing(104, 83 - 10 * l, 32, 17 + 10 * l, ice, blue, l);
      if (l >= 3) {
        line([120, 83 - 10 * l, 120, 60 - 10 * l], navy, 4);
        circle(120, 57 - 10 * l, 5, red);
      }
      if (l >= 4) wing(25, 48, 40, 52, cream, teal, 4);
      const y = 75 - 7 * l;
      circle(77, y, 22 + l * 2, blue);
      circle(72, y - 6, 14 + l, ice, null);
      circle(64, y - 12, 5, cream, null);
      wing(41, y, 71, 100 - y, cream, teal);
      glass(46, y + 6, 61, 89 - y);
      door(76);
      if (l === 5) {
        line([31, 30, 47, 48], ink, 4);
        line([17, 41, 49, 19, 46, 36, 34, 44], navy, 3, cream);
        circle(27, 23, 5, red);
      }
    } else if (kind === 4) {
      if (l >= 2) {
        const h = 24 + l * 8;
        rect(29, 96 - h, 14, h, ice);
        rect(23, 89 - h, 26, 11, red);
        flag(35, 70 - h);
      }
      if (l >= 3) {
        line([116, 89, 134, 47, 155, 89], ink, 3, cream);
        awning(119, 80, 36);
        flag(135, 30);
      }
      if (l >= 4) {
        line([16, 72, 49, 42, 94, 80, 137, 46, 155, 72], ink, 8);
        line([16, 72, 49, 42, 94, 80, 137, 46, 155, 72], gold, 4);
      }
      wheel(85, 64 - 3 * l, 19 + l * 4);
      for (const x of [56, 107]) rect(x, 82, 11, 19, blue);
      rect(51, 77, 72, 15, red, 6);
      label(87, 85, "欢乐园", 12);
    } else if (kind === 6) {
      // A terraced academy with reading rooms, an open book and mortarboard.
      const roof = 54 - l * 5;
      if (l >= 2) wing(22, 64 - 4 * l, 32, 36 + 4 * l, cream, teal, l - 1);
      if (l >= 3) wing(119, 64 - 4 * l, 30, 36 + 4 * l, cream, teal, l - 1);
      if (l >= 4) flag(133, 26, red);
      wing(48, roof + 7, 77, 93 - roof, cream, navy);
      glass(54, roof + 16, 65, 67 - roof);
      rect(47, 66, 80, 18, teal, 5);
      label(87, 75, "培训机构", 13);
      door(87);
      for (const side of [-1, 1])
        line(
          [
            87,
            roof + 1,
            87 + side * 11,
            roof - 4,
            87 + side * 23,
            roof - 4,
            87 + side * 23,
            roof + 10,
            87 + side * 11,
            roof + 10,
            87,
            roof + 14,
          ],
          ink,
          2,
          cream,
        );
      rect(75, roof - 14, 24, 11, blue, 3);
      line(
        [61, roof - 15, 87, roof - 25, 113, roof - 15, 87, roof - 6],
        ink,
        2.4,
        navy,
      );
      line([87, roof - 15, 109, roof - 12, 109, roof - 2], gold, 2.5);
      circle(109, roof - 2, 3, gold);
      tree(34, 98);
      tree(139, 98);
      if (l === 5) for (const x of [58, 116]) circle(x, 75, 3, gold, null);
    } else {
      if (l >= 3) wing(65, 73 - 9 * l, 55, 30 + 9 * l, cream, red, l - 1);
      if (l === 5) {
        flag(92, 1);
        rect(112, 12, 12, 22, gold);
      }
      const x = 46 - 5 * l,
        w = 82 + 10 * l;
      wing(x, 69, w, 30, cream, red);
      line(
        [x - 6, 69, x + 13, 49, x + w - 13, 49, x + w + 7, 69],
        ink,
        3,
        "#f37629",
      );
      awning(x, 68, w);
      door(87);
      circle(86, 49, 17, gold);
      line([73, 48, 99, 48, 95, 57, 78, 57], ink, 2, cream);
      line([82, 44, 80, 39, 83, 35, 89, 43, 90, 38], ink, 2);
      for (const u of [x + 9, x + w - 9]) circle(u, 85, 5, red);
      if (l >= 2)
        for (const u of l >= 4 ? [34, 138] : [34]) {
          rect(u - 3, 79, 6, 22, gold);
          line([u - 18, 82, u, 68, u + 18, 82], ink, 2, red);
          rect(u - 12, 94, 24, 5, cream);
        }
    }
  } else if (kind === "hospital" || kind === "police") {
    const med = kind === "hospital",
      color = med ? teal : navy;
    wing(24, 40, 128, 58, med ? cream : "#99c7ff", color);
    for (const x of [30, 117]) {
      glass(x, 51, 28, 33);
      rect(x - 2, 40, 32, 7, color);
    }
    rect(58, 22, 60, 76, cream, 4);
    rect(54, 20, 68, 10, color, 4);
    if (med) {
      circle(88, 40, 17, cream);
      rect(83, 27, 10, 26, red, 1, null);
      rect(75, 35, 26, 10, red, 1, null);
      rect(29, 81, 26, 17, "white", 4);
      rect(38, 77, 11, 5, red, 2);
      for (const x of [34, 49]) circle(x, 99, 4, ink);
    } else {
      line(
        [70, 30, 88, 23, 106, 30, 102, 46, 88, 56, 74, 46, 70, 30],
        ink,
        2,
        blue,
      );
      label(88, 38, "★", 25, gold);
      rect(34, 31, 17, 9, red, 4);
      rect(126, 31, 17, 9, ice, 4);
    }
    rect(57, 58, 62, 12, color);
    label(88, 64, med ? "医 院" : "警 察 局", 10, cream);
    door(88, 73);
  } else if (kind === "bank") {
    wing(34, 42, 104, 56, cream, teal);
    glass(45, 52, 82, 42);
    for (const u of [39, 60, 105, 126]) {
      rect(u, 45, 10, 50, cream);
      rect(u - 3, 94, 16, 6, gold);
    }
    line([24, 44, 87, 7, 150, 44], ink, 3, teal);
    line([40, 39, 87, 14, 135, 39], gold, 3);
    circle(87, 29, 12, gold);
    label(87, 30, "¥", 20, ink);
    door(87, 74);
  } else if (kind === "market") {
    for (const x of [42, 64]) {
      rect(x, 12, 13, 56, red);
      rect(x - 2, 9, 17, 7, cream);
    }
    wing(31, 56, 109, 44, "#f6a24c", navy, 2);
    for (const x of [28, 66, 104])
      line([x, 57, x + 34, 32, x + 34, 57], ink, 3, blue);
    circle(87, 61, 20, gold);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      line(
        [
          87 + Math.cos(a) * 17,
          61 + Math.sin(a) * 17,
          87 + Math.cos(a) * 22,
          61 + Math.sin(a) * 22,
        ],
        gold,
        7,
      );
    }
    circle(87, 61, 9, navy);
    door(87);
  } else if (kind === "stock") {
    wing(36, 40, 39, 60, ice, navy, 4);
    wing(97, 19, 36, 81, blue, ice, 6);
    wing(53, 54, 69, 44, blue, navy);
    rect(43, 40, 86, 39, ink);
    line([51, 68, 69, 52, 84, 65, 113, 47, 113, 58], "#37edb0", 5);
    door(87);
  } else if (kind === "insurance") {
    wing(34, 38, 104, 61, cream, red, 3);
    line([87, 12, 116, 24, 111, 53, 87, 69, 63, 53, 58, 24], ink, 3, teal);
    rect(80, 23, 14, 34, cream, 0, null);
    rect(70, 33, 34, 13, cream, 0, null);
    door(87, 76);
  } else {
    wing(33, 46, 105, 54, "#ffe597", red);
    glass(39, 64, 92, 32);
    door(85, 69);
    awning(25, 47, 121);
    rect(58, 18, 56, 28, teal, 6);
    rect(75, 25, 23, 17, gold);
    line([79, 27, 79, 21, 93, 21, 93, 27], cream, 3);
  }
  tree(19, 101);
  tree(155, 101);
  cache.set(key, el);
  return el;
}
