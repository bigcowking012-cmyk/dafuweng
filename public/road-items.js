import { pictogram, rarityNames } from "./icons.js";
import { deck, cards } from "./deck.js";
import { enabled } from "./motion.js";
const images = new Map();
const mark = {
  park: "M0 -22L-14 -5H-9L-19 8H-4V18H4V8H19L9 -5H14Z",
  school:
    "M-22 -16Q-10 -20 -2 -13V18Q-10 10 -22 13ZM22 -16Q10 -20 2 -13V18Q10 10 22 13Z",
  charge: "M1 -22L-16 4H-3L-7 22L17 -5H4L10 -22Z",
  plaza:
    "M-21 3H21Q18 13 4 13V17H10V21H-10V17H-4V13Q-18 13 -21 3M-2 0Q-6 -20 -20 -10Q-9 -25 0 -10Q10 -25 20 -10Q7 -20 2 0Z",
  fate: "M0 -23L6 -6 23 0 6 6 0 23 -6 6 -23 0 -6 -6Z",
  start:
    "M-16 -20H-12V20H-16ZM-10 -20H0V-10H-10ZM0 -10H10V0H0ZM10 -20H20V-10H10Z",
  hospital: "M-6 -19H6V-6H19V6H6V19H-6V6H-19V-6H-6Z",
  police: "M0 -21L18 -14Q19 9 0 21Q-19 9 -18 -14Z",
};
const stencil = new Map([["fate", new Path2D(mark.fate)]]);
export function paintMark(c, key) {
  if (!mark[key]) return;
  if (!stencil.has(key)) stencil.set(key, new Path2D(mark[key]));
  c.save();
  c.scale(1, 0.84);
  c.globalAlpha = 0.79;
  c.fillStyle = "#fff9dc";
  c.fill(stencil.get(key));
  c.restore();
}
function image(id) {
  if (!images.has(id)) {
    const pic = new Image();
    pic.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        pictogram(id).replace(
          "<svg ",
          '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" ',
        ),
      );
    images.set(id, pic);
  }
  return images.get(id);
}
export function dropHint(g, i) {
  const item = deck[cards[g.drops?.[i]?.card]];
  return item
    ? "<header><b>" +
        item.name +
        "</b><span>" +
        rarityNames[item.tier] +
        "</span></header>" +
        item.description +
        (g.drops[i].until ? " · 空投保留至第 " + g.drops[i].until + " 天" : "")
    : "<header><b>神秘礼包</b></header>停在此格，随机获得一件道具。";
}
export function dropPlace(g, i, marker, arrow) {
  const offset = marker || arrow || g.traps[i];
  return {
    x: offset ? -34 : g.board[i]?.office ? 20 : 0,
    y: arrow ? -33 : offset ? -27 : g.board[i]?.office ? -18 : -4,
    size: offset ? 52 : 68,
  };
}
export function paintDrop(c, g, i, place, ts, overview, born) {
  const { x, y, size } = place,
    card = g.drops?.[i]?.card,
    pic = image(card || "gift");
  if (!pic.naturalWidth) return;
  const tier = deck[cards[card]]?.tier || 0,
    active = !overview && enabled("items"),
    phase = active ? ts * 0.0032 + i * 3.7 : 0;
  c.save();
  c.translate(x, y);
  if (g.drops[i]?.until) {
    c.save();
    c.translate(0, -size * 0.68);
    c.fillStyle = "#ff6549";
    c.strokeStyle = "#193353";
    c.lineWidth = 2.6;
    const chute = new Path2D(
      "M-23 0Q-22 -20 0 -20Q22 -20 23 0Q12 -6 7 0Q0 -6 -7 0Q-15 -6 -23 0Z",
    );
    c.fill(chute);
    c.stroke(chute);
    c.stroke(new Path2D("M-23 0L-9 17M23 0L9 17"));
    c.fillStyle = "#fff4bf";
    c.fill(new Path2D("M-7 -2Q-7 -18 0 -19Q7 -18 7 -2Z"));
    c.restore();
  }
  c.fillStyle = "#13294355";
  c.beginPath();
  c.ellipse(
    0,
    size * 0.4,
    size * (0.33 + 0.035 * Math.sin(phase)),
    size * 0.085,
    0,
    0,
    Math.PI * 2,
  );
  c.fill();
  c.translate(0, Math.sin(phase) * 3);
  if (active && ts - born < 260) {
    const t = (ts - born) / 260;
    c.scale(1 + 0.13 * Math.sin(t * Math.PI), 1 + 0.13 * Math.sin(t * Math.PI));
  }
  if (!card)
    c.rotate(
      0.13 * Math.sin(phase * 7) * Math.max(0, Math.cos(phase / 2)) ** 6,
    );
  if (tier) {
    c.fillStyle = tier === 1 ? "#d699ff" : "#ffce38";
    c.beginPath();
    c.arc(0, 0, size * 0.51, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#fff4ce";
    c.lineWidth = 2;
    c.stroke();
  }
  c.drawImage(pic, -size / 2, -size / 2, size, size);
  if (tier && active) {
    c.save();
    c.beginPath();
    c.arc(0, 0, size * 0.49, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = "#ffffff7a";
    c.lineWidth = 6;
    const a = ((phase % 9) - 1) * size * 0.8;
    c.beginPath();
    c.moveTo(a, -size * 0.6);
    c.lineTo(a - size * 0.4, size * 0.6);
    c.stroke();
    c.restore();
    if (tier === 2) {
      c.translate(19, -20);
      c.scale(
        0.38 + 0.16 * Math.sin(phase * 2),
        0.46 + 0.2 * Math.sin(phase * 2),
      );
      c.fillStyle = "#fffcd9";
      c.fill(stencil.get("fate"));
    }
  }
  c.restore();
}
