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
// Canvas "middle" centers the em square, not the visible shape of the glyphs.
export function label(c, s, x, y, size, color, max = Infinity) {
  c.fillStyle = color;
  c.font = "900 " + size + 'px "Trebuchet MS","Noto Sans CJK SC",sans-serif';
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const m = c.measureText(s);
  const tx =
    x +
    (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) *
      Math.min(1, max / (m.width || 1)) *
      0.5;
  const ty = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5;
  if (Number.isFinite(max)) c.fillText(s, tx, ty, max);
  else c.fillText(s, tx, ty);
}
function gradient(c, y, h, light, dark) {
  const fill = c.createLinearGradient(0, y, 0, y + h);
  fill.addColorStop(0, light);
  fill.addColorStop(1, dark);
  return fill;
}
export function exitButton(c, arrow, selected, pulse) {
  c.save();
  const k = 1 + 0.07 * pulse;
  c.scale(k, k);
  if (pulse)
    ellipse(
      c,
      0,
      0,
      28 + 4 * pulse,
      28 + 4 * pulse,
      "rgba(255,223,106," + 0.4 * pulse + ")",
    );
  ellipse(c, 0, 4, 26, 26, "#18334988");
  ellipse(c, 0, 2, 25, 25, "#d8975f", ink, 1.1);
  ellipse(c, 0, 0, 25, 25, "#fff8dd", ink, 1);
  ellipse(
    c,
    0,
    0,
    22,
    22,
    gradient(
      c,
      -21,
      42,
      selected ? "#ffdb54" : "#25758b",
      selected ? "#f4861f" : "#00344e",
    ),
    ink,
    1.2,
  );
  c.rotate((["↑", "→", "↓", "←"].indexOf(arrow) * Math.PI) / 2);
  c.translate(0, -pulse * 1.25);
  c.lineCap = c.lineJoin = "round";
  for (const [w, col] of [
    [9, selected ? "#de751e" : "#093147"],
    [6.8, selected ? ink : "#fffdf1"],
  ]) {
    line(c, 0, 10, 0, -10, col, w);
    c.beginPath();
    c.moveTo(-8, -2);
    c.lineTo(0, -10);
    c.lineTo(8, -2);
    c.stroke();
  }
  c.restore();
}
function plaque(c, value, tint, coin) {
  bar(c, -44, 17, 88, 29, 10, "#4a472771");
  bar(
    c,
    -44,
    15,
    88,
    28,
    10,
    gradient(c, 15, 28, "#204360", "#0e263e"),
    tint,
    2,
  );
  const s = String(value);
  c.font = '900 18px "Trebuchet MS","Noto Sans CJK SC",sans-serif';
  const width = Math.min(coin ? 54 : 76, c.measureText(s).width);
  if (coin) {
    const x = -(width + 5) / 2;
    ellipse(c, x, 30, 8.3, 8.3, "#e59410", "#9e5411", 1);
    ellipse(c, x, 28, 8, 7.6, "#ffdc3c", "#fff18c", 1.3);
    ellipse(c, x, 28, 6, 5.8, "#ffbe15", "#f69c0c", 1);
    line(c, x - 4, 28, x, 24, "#fffab5", 2);
  }
  label(c, s, coin ? 11 : 0, 29, 18, "#fffdf3", coin ? 54 : 76);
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
  bar(c, -48, -42, 96, 94, 14, "#3e532875");
  bar(c, -48, -44, 96, 93, 14, "#b67436", "#774623", 1.8);
  bar(
    c,
    -48,
    -47,
    96,
    91,
    14,
    gradient(
      c,
      -46,
      90,
      ["#b6df55", "#c1e85e", "#cfdf62", "#a7e568"][t.d],
      "#6bb43d",
    ),
    lit ? "#fff185" : role != null ? edge : "#578b32",
    lit ? 4 : 2.5,
  );
  bar(c, -45, -44, 90, 84, 11, "#ffffff08", "#ffffff72", 1.4);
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
      base - 26 - (age < 1 ? (1 - age) * Math.abs(Math.sin(age * 10)) * 12 : 0);
    scenery(c, t.d === 1 ? 5 : 6, -side * 28, base - 26, 32);
    for (const k of [-1, 1]) {
      bar(c, k * 32 - 9, base - 14, 18, 4, 1, ivory, "#ae7037", 1);
      for (let j = -1; j < 2; j++)
        bar(
          c,
          k * 32 + j * 7 - 2.6,
          base - 18,
          5.2,
          13,
          2,
          "#fff8e2",
          "#b07738",
          0.8,
        );
    }
    bar(c, -5, y, 10, base - y, 2, "#bd6a30", "#75361e", 2);
    if (role != null) {
      ellipse(c, 0, y - 4, 25, 25, edge, ink, 2);
      ellipse(c, 0, y - 4, 22, 22, ivory);
      portrait(c, role, -22, y - 26, 44);
    } else {
      bar(c, -34, y - 18, 68, 37, 7, "#96471d", "#672e1a", 2);
      bar(
        c,
        -33,
        y - 19,
        66,
        35,
        7,
        gradient(c, y - 19, 35, "#f3ab4b", "#c46d24"),
        "#66311b",
        1.4,
      );
      bar(c, -30.5, y - 16, 61, 29, 5, "#fff0d4", "#85441d", 1);
      for (const k of [-1, 1])
        ellipse(c, 26 * k, y - 2, 2, 2, "#ffbf37", "#9c4c1a", 0.8);
      label(c, "待售", 0, y - 1.5, 21, "#6c301a", 43);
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
  } else if (t.lv && detail) {
    const x = side * 33;
    const shade = ["", "#dc9266", "#ffbc6d", "#c3e2f5", "#ffcf39", "#ffad24"][
      t.lv
    ];
    ellipse(c, x, -30, 12, 12, shade, ink, 1.6);
    if (t.lv === 5) {
      c.beginPath();
      c.moveTo(x - 9, -38);
      c.lineTo(x - 11, -47);
      c.lineTo(x - 4, -43);
      c.lineTo(x, -50);
      c.lineTo(x + 4, -43);
      c.lineTo(x + 11, -47);
      c.lineTo(x + 9, -38);
      c.closePath();
      c.fillStyle = shade;
      c.fill();
      c.stroke();
    }
    label(c, t.lv, x, -30, 15, ink);
  }
  if (detail) {
    const status =
      sale?.phase === "bid"
        ? "暗标中"
        : sale?.members.length > 1
          ? "竞购中"
          : t.sealed
            ? "查封"
            : t.boom
              ? "租金 +50%"
              : null;
    const price =
      role != null && !assets && !sale ? rent(t, g) : salePrice(g, t);
    plaque(
      c,
      status || price.toLocaleString("en-US"),
      role != null ? edge : ivory,
      !status,
    );
  }
}
export function effect(c, age, build, wide, special, gain) {
  if (age < 0 || age > 1.45) return;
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
  if (special && age > 0.25) {
    for (let i = 0; i < 20; i++) {
      const f = (age - 0.25) / 1.2;
      bar(
        c,
        Math.sin(i * 9) * (20 + f * 42),
        10 - 75 * Math.sin(f * 3.14) - (i % 4) * 9,
        3,
        6,
        1,
        ["#ffcb35", "#ff7660", "#6ee1ff", "#fff4b4"][i % 4],
      );
    }
  }
  if (build && age > 0.62) {
    const y = -51 - (age - 0.62) * 28;
    c.globalAlpha = Math.min(1, (1.45 - age) * 4);
    const title = gain > 0 ? (wide ? "收费 +" : "租金 +") + gain : "升级成功";
    bar(c, -47, y - 11, 94, 22, 7, "#126653", ivory, 1.6);
    label(c, title, 0, y, 14, ivory, 87);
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
import { driver } from "./vehicles.js";
export function pawn(
  c,
  p,
  x,
  y,
  s,
  self,
  point,
  now,
  mood,
  small,
  age,
  double,
) {
  const r = roles[p.role],
    walking = point.moving;
  const dir = walking ? point.dir : "down";
  const blink = now > 0 && (now + 537 * p.id) % 3400 < 140;
  const frame = cast[p.role](
    dir,
    walking ? "walk" : mood === "hurt" ? "sad" : mood,
    walking ? point.frame : blink ? 1 : 0,
  );
  ellipse(c, x + 2, y + 3, s * 0.44, s * 0.18, "#082c4966");
  ellipse(c, x, y, s * 0.44, s * 0.18, r.color, ink, 2);
  ellipse(c, x, y - 1, s * 0.35, s * 0.12, r.color, "white", 1.5);
  const leap = mood === "happy" && !walking;
  const t = leap ? Math.min(1, age / (double ? 980 : 730)) : 0;
  const jump = leap
    ? Math.abs(
        Math.sin(Math.PI * (double ? 2 : 1) * Math.max(0, (t - 0.12) / 0.88)),
      )
    : 0;
  const squash = leap && t < 0.12 ? Math.sin((t * Math.PI) / 0.12) * 0.09 : 0;
  const rise = leap
    ? s * (0.32 + 0.02 * (p.role % 3)) * jump
    : walking
      ? 0
      : Math.sin(now * 0.003 + p.id) * 1.4;
  c.save();
  c.translate(x, y - rise);
  c.scale(1 + squash, 1 - squash);
  if (leap) c.rotate((p.role % 2 ? 1 : -1) * jump * 0.085);
  if (mood === "hurt") c.rotate(Math.sin(age * 0.025) * 0.12);
  if (mood === "sleep") label(c, "Zz", s * 0.35, -s * 0.95, 15, ivory);
  if (mood === "hurt") label(c, "★  ★  ★", 0, -s * 1.09, 13, "#ffd645");
  if (p.vehicle && !point.doorway) {
    const ride = driver(p.role, p.vehicle, dir, mood, blink);
    c.drawImage(
      ride,
      -s * 0.52,
      -s * 1.07 +
        (walking ? Math.sin((point.frame * Math.PI) / 3) * s * 0.014 : 0),
      s * 1.04,
      s * 1.12,
    );
  } else c.drawImage(frame, -s * 0.5, -s * 1.06, s, s * 1.125);
  c.restore();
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
