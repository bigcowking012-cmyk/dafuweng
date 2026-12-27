import { building, scenery } from "./atlas.js";
import { cast, portrait } from "./actors.js";
import { roles } from "./roles.js";
import { rent, salePrice, visibleOwner } from "./city.js";
const ink = "#162f4a",
  ivory = "#fff4d5";
export function ellipse(c, x, y, w, h, fill, stroke, b = 2) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = b;
    c.stroke();
  }
}
function bar(c, x, y, w, h, r, fill, stroke, b = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = b;
    c.stroke();
  }
}
function line(c, x, y, a, b, color, width) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function label(c, s, x, y, size, color, max = 100) {
  c.fillStyle = color;
  c.font = "900 " + size + 'px "Noto Sans CJK SC",sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(s, x, y, max);
}
// The same frontage footprint supports all five levels. Alternate yards
// and mirrored elevations by lot ID; the owner tint never recolors the roof.
export function garden(c, g, t, lit, detail, age, assets) {
  const owner = visibleOwner(g, t),
    role = g.players[owner]?.role;
  const edge = roles[role]?.color ?? "#236b61",
    sale = g.auctions[t.parcel];
  const flip = t.parcel % 2 === 1,
    side = flip ? -1 : 1,
    base = detail ? 17 : 32;
  bar(c, -47, -42, 98, 95, 10, "#15507055");
  bar(c, -49, -46, 98, 95, 10, "#966040", ink);
  bar(c, -49, -48, 98, 92, 10, ivory, lit ? "#ff683d" : ink, lit ? 5 : 2);
  bar(
    c,
    -45,
    -44,
    90,
    84,
    7,
    ["#98cf62", "#a6d959", "#c1dd6c", "#77ce80"][t.d],
    role != null ? edge : "#90b655",
    role != null ? 4 : 2,
  );
  if (lit) bar(c, -43, -42, 86, 80, 6, "#fff17455");
  for (let i = 0; i < 5; i++) bar(c, -8, 3 + i * 7, 16, 6, 2, ivory);
  for (let k of [-1, 1]) {
    const x = k * 28;
    bar(c, x - 13, base - 6, 26, 9, 4, "#448e41");
    for (let j = 0; j < 3; j++)
      ellipse(
        c,
        x - 8 + j * 8,
        base - 6 - (j % 2) * 2,
        4,
        3,
        j === 1 ? "#ff7255" : "#fff48c",
      );
    if (flip) {
      bar(c, x - 13, base - 1, 26, 3, 1, ivory);
      for (let j = 0; j < 4; j++)
        bar(c, x - 12 + j * 7, base - 4, 3, 9, 1, "white");
    }
  }
  if (!t.lv) {
    const y =
      base - 28 - (age < 1 ? (1 - age) * Math.abs(Math.sin(age * 10)) * 15 : 0);
    scenery(c, t.d === 1 ? 5 : 6, -side * 24, base - 9, 36);
    if (role != null) {
      bar(c, -4, y, 8, base - y, 2, "#b86a33", ink);
      ellipse(c, 0, y - 4, 26, 26, edge, ink, 3);
      portrait(c, role, -23, y - 27, 46);
    } else {
      bar(c, -4, y, 8, base - y, 2, "#c07539", "#773922");
      bar(c, -26, y - 14, 52, 29, 6, "#bf6c32", "#723924", 2);
      bar(c, -23, y - 12, 46, 22, 4, "#fff6dd");
      label(c, "待售", 0, y - 1, 17, "#8b3b19");
    }
  } else {
    ellipse(c, 2, base - 3, 35, 7, "#143b3f48");
    const paint = (lv) =>
      lv &&
      building(
        c,
        t.d,
        lv,
        0,
        base,
        [0, 64, 72, 86, 81, 81][lv],
        [0, 52, 63, 67, 71, 79][lv],
        flip,
      );
    if (age < 0.62) {
      paint(t.lv - 1);
      c.save();
      c.beginPath();
      c.rect(-46, base, 92, (-82 * Math.max(0, age - 0.29)) / 0.33);
      c.clip();
      paint(t.lv);
      c.restore();
    } else paint(t.lv);
    if (role != null) {
      const x = -side * 35;
      bar(c, x - 2, base - 34, 4, 34, 1, ink);
      bar(c, x - 11, base - 40, 22, 18, 4, edge, ink, 1.8);
      portrait(c, role, x - 9, base - 40, 18);
    }
  }
  if (assets && role != null) {
    const y = detail ? -32 : 18;
    bar(c, -43, y - 12, 86, 24, 6, edge, ink, 2);
    label(c, g.players[owner].name, 0, y, 16, ink, 78);
  }
  if (detail) {
    const status = sale
      ? sale.phase === "bid"
        ? "暗标中"
        : "竞购中"
      : t.sealed
        ? "查封"
        : t.boom
          ? "租金 +50%"
          : null;
    const price = role != null && !assets ? rent(t, g) : salePrice(g, t);
    bar(c, -47, 16, 94, 29, 9, ink, lit ? "#fff7ae" : edge, 2.5);
    const tag = assets
      ? "地价"
      : t.ask
        ? "市售"
        : role != null
          ? t.lv + "级"
          : "地价";
    bar(c, -44, 19, 30, 23, 6, role != null ? edge : "#7be0c4");
    label(c, tag, -29, 30, 14, ink, 28);
    label(
      c,
      status ?? "¥" + price,
      15,
      30,
      17,
      status ? "#ffdc69" : "white",
      55,
    );
  }
}
export function effect(c, age, build, wide) {
  if (age < 0 || age > 1.24) return;
  c.save();
  if (wide) c.scale(1.45, 1.45);
  if (build && age > 0.11 && age < 0.83) {
    c.globalAlpha = Math.min(1, (age - 0.11) * 8, (0.83 - age) * 8);
    for (const i of [-36, 0]) {
      line(c, i, -40, i + 36, 18, "#60422a", 3);
      line(c, i + 36, -40, i, 18, "#60422a", 3);
    }
    for (let i = 0; i < 3; i++) {
      bar(c, -38 + i * 36, -48, 4, 68, 1, ivory, ink, 1.3);
      bar(c, -41, -42 + 24 * i, 82, 5, 1, "#ffc356", ink, 1.5);
    }
    for (let j = 0; j < 9; j++)
      ellipse(
        c,
        Math.sin(j * 7) * age * 65,
        15 - ((j % 3) + 2) * age * 9,
        7 + age * 9,
        7 + age * 6,
        "#fff3dbcc",
      );
  }
  const u = (age - (build ? 0.52 : 0)) / 0.7;
  if (u > 0 && u < 1)
    for (let j = 0; j < 9; j++) {
      const x = Math.cos(j * 7) * (26 + u * 26),
        y = Math.sin(j * 7) * 30 - 24 * u,
        d = 6 * (1 - u);
      line(c, x - d, y, x + d, y, "#ffbc14", d * 0.85);
      line(c, x, y - d, x, y + d, "#fffee8", d * 0.55);
    }
  c.restore();
}
export function pawn(c, p, x, y, s, self, point, now, mood, small) {
  const r = roles[p.role],
    walking = point.moving;
  const dir = walking ? point.dir : "down";
  const blink = now > 0 && (now + 537 * p.id) % 3400 < 140;
  const frame = cast[p.role](
    dir,
    walking ? "walk" : mood,
    walking ? point.frame : blink ? 1 : 0,
  );
  ellipse(c, x + 2, y + 3, s * 0.44, s * 0.18, "#082c4966");
  ellipse(c, x, y, s * 0.44, s * 0.18, r.color, ink, 2);
  ellipse(c, x, y - 1, s * 0.35, s * 0.12, r.color, "white", 1.5);
  const rise = walking
    ? 0
    : mood === "happy"
      ? s * 0.14 * Math.abs(Math.sin(now * 0.008))
      : Math.sin(now * 0.003 + p.id) * 1.4;
  c.drawImage(frame, x - s * 0.5, y - s * 1.06 - rise, s, s * 1.125);
  if (self) {
    const a = x - s * 0.38,
      b = y - s * 0.78 - rise;
    const d = Math.max(5, s * 0.125);
    c.beginPath();
    c.moveTo(a - d, b - d);
    c.lineTo(a + d * 0.2, b);
    c.lineTo(a - d, b + d);
    c.closePath();
    c.lineJoin = "round";
    c.lineWidth = 4;
    c.strokeStyle = ink;
    c.stroke();
    c.strokeStyle = "#fffacd";
    c.lineWidth = 1.7;
    c.stroke();
    c.fillStyle = "#ffbc18";
    c.fill();
  }
  if (!small) {
    const name = p.name,
      w = Math.min(94, Math.max(44, name.length * 13 + 12));
    bar(c, x - w / 2, y + s * 0.05, w, 17, 8, ink, r.color, 1.8);
    label(c, name, x, y + s * 0.05 + 8, 12, "white", w - 6);
  }
}
