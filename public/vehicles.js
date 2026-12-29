// Driver portraits and board sprites share the same seated pose, in 156 × 168 design pixels.
import { pose } from "./actors.js";
import { roles } from "./roles.js";
const cache = new Map(),
  ink = "#23243e",
  ivory = "#fff8d9",
  light = "#a7eeff";
const paint = {
  car: [
    ["#ffce32", "#ed7916"],
    ["#d73350", "#8c2348"],
    ["#298aff", "#1746a6"],
    ["#78c548", "#297553"],
  ],
  ebike: [
    ["#34d9ae", "#0b9f87"],
    ["#6adfff", "#2383db"],
    ["#ff9631", "#da4939"],
    ["#f35379", "#b12a55"],
  ],
};
export function driver(
  role,
  { id, skin },
  dir = "down",
  mood = "idle",
  blink = false,
) {
  const key = [role, id, skin, dir, mood, blink].join("/");
  if (cache.has(key)) return cache.get(key);
  const pic = document.createElement("canvas");
  pic.width = 312;
  pic.height = 336;
  const c = pic.getContext("2d");
  c.scale(2, 2);
  c.translate(78, 159);
  c.lineCap = c.lineJoin = "round";
  const bike = id === "ebike",
    side = dir === "right" || dir === "left",
    rear = dir === "up";
  const [body, dark] = paint[id][skin],
    rubber = "#343450";
  if (dir === "left") c.scale(-1, 1);
  function shape(p, f, s = ink, w = 3) {
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (s) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke(p);
    }
  }
  function path(d, ...args) {
    shape(new Path2D(d), ...args);
  }
  function rect(x, y, w, h, r, ...args) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    shape(p, ...args);
  }
  function dot(x, y, r, ...args) {
    const p = new Path2D();
    p.arc(x, y, r, 0, 7);
    shape(p, ...args);
  }
  function line(a, b, f, w) {
    path("M" + a + "L" + b, null, f, w);
  }
  function tube(a, b, f, w) {
    line(a, b, ink, w + 5);
    line(a, b, f, w);
  }
  function tire(x, y, r) {
    dot(x, y, r, rubber);
    dot(x, y, r * 0.62, skin === 1 ? ivory : "#a3b8cf", ink, 2);
    dot(x, y, r * 0.34, dark);
    dot(x - 1, y - 2, r * 0.14, ivory, null);
  }
  const riderX = side ? -9 : 0;
  if (side) {
    if (bike) {
      tire(-40, -20, 19);
      tire(43, -20, 19);
      tube([-42, -22], [18, -16], body, 10);
      tube([18, -16], [34, -54], body, 10);
      tube([34, -49], [44, -22], dark, 6);
      path("M-63 -26Q-42 -54 -14 -31L-3 -16H-26Q-34 -38 -63 -26Z", body);
      rect(-41, -48, 46, 11, 5, rubber);
      if (skin === 2) {
        rect(-71, -78, 33, 36, 5, body);
        rect(-73, -78, 37, 9, 4, ivory);
        rect(-61, -61, 13, 6, 2, ivory, null);
      }
      if (skin === 3) rect(-64, -47, 30, 22, 5, ivory);
    } else {
      rect(-58, -62, 58, 43, 12, rubber);
      rect(-67, -42, 134, 32, 10, dark);
      path("M15 -43L28 -68L37 -39Z", light);
    }
  } else {
    if (bike) rect(-10, -37, 20, 36, 9, rubber);
    else for (const x of [-50, 28]) rect(x, -43, 22, 41, 6, rubber);
    rect(-32, -60, 64, 32, 10, rubber);
  }
  const hand = role === 7 ? "#e7a274" : role === 8 ? "#efb680" : "#ffd3a0";
  const sleeve = roles[role].color;
  if (side && bike) {
    tube([-10, -44], [13, -38], "#394570", 10);
    tube([13, -38], [9, -22], "#394570", 9);
    rect(1, -26, 23, 10, 5, "#7c4023");
  }
  if (!side && bike)
    for (const k of [-1, 1]) {
      tube([k * 11, -45], [k * 20, -23], "#394570", 11);
      rect(k * 20 - 8, -25, 16, 10, 5, rubber);
    }
  if (rear)
    for (const k of [-1, 1]) tube([k * 12, -58], [k * 26, -44], sleeve, 11);
  c.save();
  c.translate(riderX, -17);
  pose(
    c,
    side ? "right" : dir,
    0,
    mood === "hurt" ? "sad" : mood,
    blink,
    role,
    true,
  );
  c.restore();
  if (!rear) {
    if (bike)
      tube(
        side ? [23, -54] : [-24, -49],
        side ? [36, -54] : [24, -49],
        rubber,
        5,
      );
    else dot(side ? 17 : 0, -48, 14, null, ink, 5);
    for (const k of side ? [1] : [-1, 1]) {
      const grip = side ? [bike ? 25 : 13, -52] : [k * (bike ? 23 : 13), -48];
      tube([side ? -12 : k * 16, -57], [side ? 3 : k * 23, -44], sleeve, 10);
      tube([side ? 3 : k * 23, -44], grip, hand, 7);
      dot(...grip, 6, hand, ink, 2);
    }
  }
  if (bike) {
    if (side) {
      path("M24 -34Q49 -53 65 -24Q42 -34 27 -20Z", body);
      dot(36, -52, skin === 1 ? 11 : 8, ivory);
      if (!skin) {
        path("M41 -55H66L62 -36H44Z", "#f4b548");
        line([45, -49], [61, -49], ivory, 3);
      }
      line([-32, -33], [-24, -31], ivory, 3);
    } else {
      rect(-18, -49, 36, 32, 12, body);
      rect(-12, -28, 24, 14, 6, dark);
      if (!rear) {
        dot(0, -45, skin === 1 ? 13 : 9, ivory);
        if (!skin) {
          path("M-19 -39H19L15 -21H-15Z", "#f2b64b");
          line([-13, -33], [13, -33], ivory, 3);
          line([0, -36], [0, -23], ivory, 3);
        } else line([-6, -27], [6, -27], ivory, 3);
      } else rect(-11, -32, 22, 9, 4, "#ff5749");
      if (skin === 2) {
        rect(-23, rear ? -64 : -59, 46, rear ? 35 : 11, 6, body);
        if (rear) rect(-16, -53, 32, 10, 3, ivory);
      }
      if (skin === 3)
        for (const k of [-1, 1]) {
          rect(25 * k - 10, -43, 20, 19, 4, ivory);
          rect(25 * k - 11, -45, 22, 8, 3, dark);
        }
    }
  } else if (side) {
    const sport = skin === 2,
      jeep = skin === 3;
    path(
      jeep
        ? "M-67 -56H22V-49H66V-18H-67Z"
        : sport
          ? "M-69 -50L14 -43Q67 -41 72 -22L69 -14H-66Z"
          : "M-67 -43Q-60 -55 -38 -48L15 -44Q69 -53 67 -22L64 -16H-65Z",
      body,
    );
    rect(-66, -25, 132, 10, 4, dark);
    line([-23, -39], [12, -38], ivory, 3);
    rect(54, sport ? -32 : -42, 13, 9, 4, ivory);
    rect(-69, -41, 10, 10, 4, "#ff5258");
    if (sport) {
      tube([-60, -45], [-60, -56], dark, 4);
      rect(-73, -59, 30, 6, 2, body);
    }
    if (jeep) rect(-75, -54, 10, 30, 5, rubber);
    if (skin === 1)
      for (let j = 0; j < 3; j++)
        line([19 + j * 5, -41], [18 + j * 5, -31], ink, 2);
    for (const x of [-41, 42]) {
      if (skin === 1 || jeep) dot(x, -21, 21, dark);
      tire(x, -19, jeep ? 19 : 16);
    }
  } else {
    const jeep = skin === 3;
    rect(-52, -46, 104, 35, jeep ? 5 : 14, dark);
    if (!rear) path("M-36 -35L-40 -53H40L36 -35Z", "#98ecffab", ink, 2);
    rect(-49, -43, 98, 26, jeep ? 5 : 12, body);
    if (skin === 2)
      for (const x of [-10, 3]) rect(x, -42, 7, 24, 1, ivory, null);
    if (skin === 1) rect(-16, -39, 32, 25, 5, ink);
    if (skin === 1)
      for (let i = -10; i <= 10; i += 5) line([i, -34], [i, -19], ivory, 2);
    else rect(-15, -29, 30, 9, 4, rubber);
    for (const k of [-1, 1]) {
      if (jeep || rear || skin === 2)
        rect(33 * k - 10, -35, 20, 11, 3, rear ? "#ff5041" : ivory);
      else dot(k * 33, -31, skin === 1 ? 10 : 8, ivory);
    }
    rect(-46, -18, 92, 8, 4, jeep ? rubber : "#d8edf2");
    rect(-12, -18, 24, 9, 3, ivory);
    if (rear && jeep) tire(0, -39, 18);
    if (rear && skin === 2) rect(-54, -51, 108, 8, 4, body);
  }
  if (cache.size >= 100) cache.delete(cache.keys().next().value);
  cache.set(key, pic);
  return pic;
}
