import { colors, islands, sprite } from "./art.js";
import {
  tiles,
  businesses,
  rent,
  exits,
  arrow,
  fee,
  districts,
} from "./city.js";

const map = document.querySelector("#city"),
  mini = document.querySelector("#mini");
const sprites = new Map(),
  back = document.createElement("canvas");
islands(back);
function art(key) {
  if (!sprites.has(key)) sprites.set(key, sprite(key));
  return sprites.get(key);
}
let g,
  id,
  center,
  drag,
  unit,
  zoom = 1,
  hover = -1,
  anim = [],
  frame,
  lastRound,
  focusId,
  overview = false;
const ink = "#1d3d50",
  tints = ["#e77546", "#22aca9", "#78b349", "#a379dd"];
function box(c, x, y, w, h, r, fill, stroke = null, width = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function text(c, value, x, y, size, color = ink) {
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "bold " + size + 'px "Noto Sans CJK SC",sans-serif';
  c.fillText(value, x, y);
}
function context(el) {
  const dpr = Math.min(devicePixelRatio, 2),
    w = el.clientWidth,
    h = el.clientHeight;
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
  }
  const c = el.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, w, h);
  return c;
}
function position(p, ts) {
  const a = anim[p.id];
  if (a?.route?.length) {
    const f = (ts - a.at) / 145,
      i = Math.floor(f);
    if (i >= 0 && i < a.route.length - 1) {
      let b = tiles[a.route[i]],
        e = tiles[a.route[i + 1]],
        t = f - i;
      return {
        x: b.x + (e.x - b.x) * t,
        y: b.y + (e.y - b.y) * t - Math.sin(t * Math.PI) * 0.1,
        moving: true,
      };
    }
  }
  return tiles[p.pos];
}
function draw() {
  if (!g) return;
  cancelAnimationFrame(frame);
  const w = map.clientWidth,
    h = map.clientHeight,
    c = context(map),
    ts = performance.now();
  if (!w || !h) return;
  const points = g.players.map((p) => position(p, ts));
  unit = overview
    ? Math.min(w / 19.5, h / 16.5)
    : Math.min(w / 9.4, h / 7.2) * zoom;
  if (focusId != null) center = { ...points[focusId] };
  if (overview) center = { x: 9, y: 7.5 };
  const X = (x) => (x - center.x) * unit + w / 2,
    Y = (y) => (y - center.y) * unit + h / 2;
  c.fillStyle = "#2ab4cf";
  c.fillRect(0, 0, w, h);
  c.drawImage(back, X(-2.5), Y(-2.5), 23 * unit, 20 * unit);
  const me = g.players[id],
    highlight = g.board[hover];
  const options = exits(me);
  for (const [i, t] of g.board.entries()) {
    const x = X(t.x),
      y = Y(t.y);
    if (x < -unit || x > w + unit || y < -unit || y > h + unit) continue;
    const sale = g.auctions[i],
      owner =
        t.owner >= 0 ? colors[t.owner] : sale ? colors[sale.members[0]] : null;
    const lit =
      highlight?.price &&
      t.owner === highlight.owner &&
      t.street === highlight.street;
    const shades = {
      fork: "#bce8fd",
      start: "#ffc952",
      park: "#cef19c",
      gift: "#ffd692",
      card: "#e3d5ff",
      bank: "#b2e6f7",
    };
    c.save();
    c.translate(x, y);
    c.scale(unit / 100, unit / 100);
    box(c, -51, -51, 102, 102, 0, "#456876");
    box(c, -48, -47, 96, 96, 10, "#ad8261", ink, 2);
    box(
      c,
      -48,
      -49,
      96,
      92,
      9,
      t.big ? "#ffd772" : shades[t.base] || "#fff4d9",
      owner || "#fff7d5",
      owner ? 6 : 2,
    );
    if (t.price) box(c, -45, -47, 90, 9, 4, owner || tints[t.d]);
    if (hover === i || lit || i === me.pos || me.direction === i)
      box(
        c,
        -48,
        -48,
        96,
        95,
        9,
        "#ffffff18",
        i === me.pos ? "#ff702e" : "#ffe044",
        6,
      );
    let key = t.big
      ? t.kind < 0
        ? "plot"
        : String(t.kind + 2)
      : t.price
        ? t.owner >= 0
          ? "home" + t.lv
          : "lot"
        : t.base;
    const label = t.big && t.kind >= 0 ? businesses[t.kind][0] : t.name;
    if (unit > 40) {
      const a = art(key);
      c.drawImage(a, -32, t.price ? -36 : -33, 64, 46);
      text(
        c,
        sale ? (sale.phase === "join" ? "报名中" : "暗标中") : label,
        0,
        t.price ? 17 : 21,
        label.length > 5 ? 14 : 16,
      );
      if (t.price)
        text(
          c,
          (t.owner < 0 ? "¥" : t.big ? "费" : "租") +
            (t.owner < 0 ? t.price : rent(t, g)),
          0,
          34,
          15,
          "#865030",
        );
      if (t.owner >= 0) text(c, "Lv." + t.lv, -23, -28, 12);
      if (t.big) text(c, "★", 34, -28, 18, "#ab5b15");
    } else {
      c.drawImage(art(key), -42, -36, 84, 66);
      if (t.owner >= 0) box(c, -42, 24, 84, 12, 4, owner);
    }
    if (options.length > 1 && options.includes(i) && !me.ready && !overview) {
      box(c, 23, -43, 23, 23, 6, i === me.direction ? "#f0653b" : ink);
      text(c, arrow(me.pos, i), 34, -32, 19, "#fff");
    }
    c.restore();
  }
  for (const [i, point] of points.entries()) {
    const others = points.flatMap((q, j) => (q === point ? [j] : []));
    const rank = others.indexOf(i),
      row = Math.floor(rank / 3),
      count = Math.min(3, others.length - row * 3);
    const s = Math.max(14, unit * (others.length > 2 ? 0.34 : 0.48));
    const x = X(point.x) + ((rank % 3) - (count - 1) / 2) * s * 0.97,
      y = Y(point.y) + unit * (others.length > 3 ? -0.25 + row * 0.34 : -0.12);
    box(c, x - s / 2, y - s / 2 + 3, s, s, s * 0.38, ink);
    box(
      c,
      x - s / 2,
      y - s / 2,
      s,
      s,
      s * 0.38,
      colors[i],
      i === id ? "#fff" : "#233d53",
      2,
    );
    c.drawImage(art("pet" + i), x - s * 0.45, y - s * 0.45, s * 0.9, s * 0.9);
    if (i === id && !overview) {
      box(c, x - 17, y - s / 2 - 22, 34, 20, 6, ink);
      text(c, "我", x, y - s / 2 - 12, 13, "white");
    }
  }
  if (highlight?.price && !overview && !drag && map.clientWidth > 580) {
    const a = highlight,
      st = g.streets[a.street];
    const owner = a.owner >= 0 ? g.players[a.owner].name : "待售";
    const title = a.name + " · " + owner + "  ¥" + a.price;
    const sub = a.big
      ? a.kind < 0
        ? "独立大型地 · 可建十种业态"
        : businesses[a.kind][0] + " · 落脚费 " + fee(a)
      : a.owner < 0
        ? "人口 " + st.pop + " · 经济 " + st.ec
        : "本地 " +
          fee(a) +
          " + 同街 " +
          (rent(a, g) - fee(a)) +
          " = " +
          rent(a, g);
    const tx = Math.min(w - 136, Math.max(136, X(a.x))),
      ty = Y(a.y) > h / 2 ? Y(a.y) - unit * 0.6 - 86 : Y(a.y) + unit * 0.6;
    box(c, tx - 134, ty, 268, 82, 10, "#173a50f5", "#fff3cc", 2);
    text(c, title, tx, ty + 17, 14, "#fffbe3");
    text(c, sub, tx, ty + 41, 14, "#ffcf60");
    text(c, districts[a.d] + " · " + st.trait, tx, ty + 63, 13, "#abe9df");
  }
  const m = context(mini),
    mw = mini.clientWidth,
    mh = mini.clientHeight;
  for (const [i, t] of g.board.entries()) {
    m.fillStyle =
      t.owner >= 0 ? colors[t.owner] : t.big ? "#ffc334" : "#fff1cc";
    m.fillRect(
      ((t.x + 0.5) * mw) / 20,
      ((t.y + 0.5) * mh) / 17,
      mw / 20 + 0.2,
      mh / 17 + 0.2,
    );
  }
  if (!overview) {
    m.strokeStyle = "white";
    m.lineWidth = 1;
    m.strokeRect(
      ((center.x + 1 - w / (2 * unit)) * mw) / 20,
      ((center.y + 1 - h / (2 * unit)) * mh) / 17,
      ((w / unit) * mw) / 20,
      ((h / unit) * mh) / 17,
    );
  }
  points.forEach((q, i) =>
    box(
      m,
      ((q.x + 1) * mw) / 20 - 3,
      ((q.y + 1) * mh) / 17 - 3,
      7,
      7,
      4,
      colors[i],
      i === id ? "white" : ink,
      1,
    ),
  );
  if (points.some((q) => q.moving)) frame = requestAnimationFrame(draw);
}
export function updateMap(newGame, me, reset) {
  g = newGame;
  id = me;
  if (reset) {
    focusId = id;
    overview = false;
    anim = [];
    zoom = 1;
  }
  for (const p of g.players) {
    if (p.route.length && anim[p.id]?.round !== g.round) {
      if (p.id === id) {
        focusId = id;
        overview = false;
        hover = -1;
      }
      anim[p.id] = {
        at: performance.now(),
        round: g.round,
        route: reset ? [] : [anim[p.id]?.pos ?? 0, ...p.route],
        pos: p.pos,
      };
    } else if (!anim[p.id]) anim[p.id] = { pos: p.pos };
  }
  if (lastRound !== g.round) hover = -1;
  lastRound = g.round;
  draw();
}
export function camera(cmd, n) {
  hover = -1;
  if (cmd === "focus") {
    focusId = n ?? id;
    overview = false;
  }
  if (cmd === "overview") {
    overview = !overview;
    focusId = overview ? null : id;
  }
  if (cmd === "zoom") {
    overview = false;
    zoom = Math.min(1.7, Math.max(0.63, zoom + n));
  }
  draw();
}
function hit(e) {
  const b = map.getBoundingClientRect(),
    x = Math.round((e.clientX - b.left - b.width / 2) / unit + center.x),
    y = Math.round((e.clientY - b.top - b.height / 2) / unit + center.y);
  return tiles.findIndex((t) => t.x === x && t.y === y);
}
map.onwheel = (e) => {
  e.preventDefault();
  camera("zoom", e.deltaY < 0 ? 0.1 : -0.1);
};
map.onpointerdown = (e) => {
  map.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, c: center };
};
map.onpointermove = (e) => {
  if (!drag) {
    const i = hit(e);
    if (i !== hover) {
      hover = i;
      draw();
    }
    return;
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!overview && Math.hypot(dx, dy) > 4) {
    drag.moved = true;
    focusId = null;
    center = {
      x: Math.max(0, Math.min(18, drag.c.x - dx / unit)),
      y: Math.max(0, Math.min(15, drag.c.y - dy / unit)),
    };
    draw();
  }
};
map.onpointerleave = () => {
  hover = -1;
  draw();
};
map.onpointercancel = () => (drag = null);
map.onpointerup = (e) => {
  const i = hit(e);
  if (!drag?.moved && i >= 0) {
    if (overview) {
      overview = false;
      center = tiles[i];
      focusId = null;
      draw();
    } else map.dispatchEvent(new CustomEvent("inspect", { detail: i }));
  }
  drag = null;
};
mini.onclick = (e) => {
  const b = mini.getBoundingClientRect();
  overview = false;
  focusId = null;
  center = {
    x: ((e.clientX - b.left) * 20) / b.width - 1,
    y: ((e.clientY - b.top) * 17) / b.height - 1,
  };
  draw();
};
new ResizeObserver(draw).observe(map);
