import { play } from "./sound.js";
import { colors, islands, sprite } from "./art.js";
import {
  tiles,
  parcel,
  visibleOwner,
  roads,
  roadPoint,
  world,
  businesses,
  signpost,
  salePrice,
  rent,
  exits,
  arrow,
  fee,
  districts,
  offices,
} from "./city.js";

const map = document.querySelector("#city"),
  mini = document.querySelector("#mini");
const sprites = new Map(),
  back = document.createElement("canvas");
const pad = islands(back, world, roads, tiles);
const width = world.width + 3,
  height = world.height + 5;
const dice = document.querySelector("#dice");
const pipSets = [
  [5],
  [1, 9],
  [1, 5, 9],
  [1, 3, 7, 9],
  [1, 3, 5, 7, 9],
  [1, 3, 4, 6, 7, 9],
];
const spinTime = 680;
function showDice(p) {
  // A single painted face per die avoids intersecting compositor layers.
  play("dice");
  const cube = (value) =>
    '<div class="cube"><div>' +
    pipSets[value - 1]
      .map(
        (j) =>
          '<i style="grid-area:' +
          Math.ceil(j / 3) +
          "/" +
          (1 + ((j - 1) % 3)) +
          '"></i>',
      )
      .join("") +
    "</div></div>";
  const label =
    (p.controlled ? "遥控骰 " : "") +
    p.dice.join(" + ") +
    (p.boost ? (p.boost > 0 ? " + " : " − ") + Math.abs(p.boost) : "") +
    (p.dice.length > 1 || p.boost ? " = " + p.roll : "") +
    " 点";
  dice.innerHTML =
    '<div class="cups">' +
    p.dice.map(cube).join("") +
    "</div><strong>" +
    label +
    "</strong>";
  dice.hidden = false;
}
export function inMotion() {
  return !!anim[id]?.route?.length;
}
function track(c, X, Y, size, small = false) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  for (const [layer, thick] of (small
    ? [0.52]
    : [1, 0.96, 0.89, 0.82, 0.76]
  ).entries())
    for (const { curve, shortcut } of roads) {
      c.beginPath();
      for (const t of curve) c.lineTo(X(t.x), Y(t.y));
      const fill = shortcut ? "#61ccca" : "#dfae74";
      const color = small
        ? fill
        : [
            ink,
            shortcut ? "#267d89" : "#b27b4c",
            shortcut ? "#abf5db" : "#fff6cc",
            fill,
            shortcut ? "#fff1c8" : "#fbe6b7",
          ][layer];
      c.strokeStyle = color;
      c.lineWidth = Math.max(1.5, thick * size);
      c.stroke();
    }
  // Cut the paving at the same half-steps as the pointer hit test.
  if (!small && size > 34) {
    for (const { curve, shortcut } of roads) {
      for (let j = 5; j < curve.length; j += 10) {
        const a = curve[j - 1],
          b = curve[j + 1],
          q = curve[j];
        c.save();
        c.translate(X(q.x), Y(q.y));
        c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
        c.scale(size / 100, size / 100);
        box(c, -1, -38, 2, 76, 1, shortcut ? "#d8bb87" : "#dcb47a");
        box(c, 1, -38, 1.5, 76, 1, "#fff5d4");
        for (const side of [-1, 1]) {
          box(c, -6, side * 42 - 3, 12, 6, 2, shortcut ? "#24888d" : "#a97551");
          box(
            c,
            -5,
            side * 42 - 3,
            10,
            3.5,
            1,
            shortcut ? "#c4fff2" : "#fff9da",
          );
          for (let n = 0; n < 3; n++)
            box(c, 8 + n * 10, side * 35 - 1, 7, 2, 1, "#fff9e784");
        }
        c.restore();
      }
    }
  }
  c.restore();
}

function art(key) {
  if (!sprites.has(key)) sprites.set(key, sprite(key));
  return sprites.get(key);
}
let g,
  id,
  center,
  drag,
  unit,
  zoom = 0.82,
  labels = true,
  pointedExit = null,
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
    if (ts < a.at) return tiles[a.route[0]];
    const f = (ts - a.at) / a.step,
      i = Math.floor(f);
    if (i >= 0 && i < a.route.length - 1) {
      const t = f - i,
        point = roadPoint(a.route[i], a.route[i + 1], t);
      return {
        x: point.x,
        y: point.y - Math.sin(t * Math.PI) * 0.08,
        moving: true,
      };
    }
  }
  return tiles[p.pos];
}
// Property signs live off the walking surface. A wide plot has two curb cuts.
function drawLot(c, t, size, sale, lit) {
  const wide = t.big,
    x = t.plot.w * 50,
    y = t.plot.h * 50;
  const owner = visibleOwner(g, t),
    own = owner >= 0;
  const trim = own ? colors[owner] : wide ? "#ffa830" : tints[t.d];
  const vacant = t.lv === 0;
  c.save();
  c.scale(size / 100, size / 100);
  box(c, -x + 3, -y + 7, x * 2, y * 2, 9, "#143c4e46");
  box(c, -x, -y + 3, x * 2, y * 2, 8, "#936b48", ink, 2);
  box(
    c,
    -x,
    -y,
    x * 2,
    y * 2 - 2,
    8,
    wide ? "#ffe199" : "#fff5ca",
    lit ? "#ff702e" : ink,
    lit ? 5 : 2,
  );
  box(
    c,
    -x + 4,
    -y + 4,
    x * 2 - 8,
    y * 2 - 10,
    5,
    wide ? "#bad65b" : ["#a4d974", "#a6db88", "#b5df7a"][t.parcel % 3],
    trim,
    4,
  );
  // A few flowers and the fenced perimeter distinguish the site from a road tile.
  for (let side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const sx = side * (x - 12 - 5 * j),
        sy = -y + 12 + (j % 2) * 6;
      box(c, sx - 3, sy - 2, 6, 5, 1, j === 1 ? "#fff9be" : "#77b563");
    }
  }
  const detail = size > 54 && labels && !overview;
  const cy = detail ? (wide ? -19 : -17) : 0;
  if (vacant && own) {
    const d = wide ? 65 : 41;
    box(c, -5, cy + 3, 10, d * 0.65, 1, "#b5703d", ink, 2);
    box(c, -d / 2 - 3, cy - d / 2 - 3, d + 6, d + 6, 9, trim, ink, 3);
    box(c, -d / 2, cy - d / 2, d, d, 7, trim, "white", 2);
    c.drawImage(
      art("pet" + owner),
      -d * 0.46,
      cy - d * 0.46,
      d * 0.92,
      d * 0.92,
    );
  } else if (vacant) {
    const w = wide ? 104 : detail ? 69 : 86;
    if (overview) {
      box(
        c,
        -x + 6,
        -y + 6,
        x * 2 - 12,
        y * 2 - 12,
        6,
        wide ? "#ffd460" : "#fffbdf",
      );
      if (wide) text(c, "★", 0, 0, 64, "#b66128");
    } else {
      c.save();
      if (t.number % 2 === 0) c.scale(-1, 1);
      c.drawImage(
        art(wide ? "plot" : "lot"),
        -w / 2,
        cy - w * 0.4,
        w,
        w * 0.75,
      );
      c.restore();
      if (sale || wide) {
        box(
          c,
          -43,
          cy - 15,
          86,
          30,
          7,
          sale ? "#af3542" : "#a25a1d",
          "#ffefd0",
          2,
        );
        text(
          c,
          sale ? (sale.phase === "join" ? "竞购中" : "暗标中") : "大型地",
          0,
          cy,
          20,
          "#fff9d8",
        );
      }
    }
  } else {
    const w = wide ? 123 : 73;
    c.drawImage(
      art(wide ? String(t.kind + 2) : "home" + t.lv),
      -w / 2,
      cy - w * 0.36,
      w,
      w * 0.73,
    );
    box(c, -x + 1, -y + 1, 28, 28, 8, trim, ink, 2);
    if (own) c.drawImage(art("pet" + owner), -x + 3, -y + 3, 24, 24);
    else text(c, "市", -x + 15, -y + 15, 18, "white");
    if (detail) {
      box(c, x - 24, -y + 1, 23, 21, 5, ink);
      text(c, t.lv, x - 13, -y + 12, 15, "white");
    }
  }
  if (detail) {
    const label = wide && !vacant ? businesses[t.kind][0] : t.name;
    const line = sale
      ? sale.phase === "join"
        ? "竞购中"
        : "暗标中"
      : t.sealed
        ? "查封"
        : t.boom
          ? "租金 +50%"
          : own
            ? wide && vacant
              ? "地皮 · 免收"
              : (wide ? "费" : "租") + rent(t, g)
            : (t.ask ? "市售 " : "¥") + salePrice(g, t);
    const band = wide ? 48 : 38;
    box(c, -x + 3, y - band - 5, x * 2 - 6, band, 4, "#fff9e3");
    text(
      c,
      label,
      0,
      y - band * 0.74 - 5,
      wide ? 21 : label.length > 5 ? 14 : 16,
    );
    text(
      c,
      line,
      0,
      y - band * 0.26 - 5,
      wide ? 19 : 17,
      own ? "#116a64" : "#914a1c",
    );
  }
  c.restore();
}

// Keep the animation clock local. Never infer payments from a balance change:
// a landing may include a reward, a discount, or several other receipts.
let seenPayment = 0,
  transfers = [],
  flashTimer;
const notices = document.querySelector("#tolls"),
  wallet = document.querySelector("#wallet");
function collectPayments(reset) {
  if (reset) {
    transfers = [];
    seenPayment = g.paymentId;
    notices.replaceChildren();
    if (notices.matches(":popover-open")) notices.hidePopover();
    clearTimeout(flashTimer);
    delete wallet.dataset.payment;
    return;
  }
  for (const event of g.payments) {
    if (event.id <= seenPayment) continue;
    const move = anim[event.payer];
    const at =
      move?.round === event.round && move.end ? move.end : performance.now();
    transfers.push({ ...event, at });
    seenPayment = event.id;
  }
}
function notifyPayment(e) {
  const income = e.owner === id;
  if (!income && e.payer !== id) return;
  const node = document.createElement("div");
  node.className = income ? "income" : "outgoing";
  const amount = document.createElement("strong");
  amount.textContent = (income ? "+" : "−") + e.amount.toLocaleString("en-US");
  const who = income
    ? "收到 " + g.players[e.payer].name + " 的"
    : "向 " + g.players[e.owner].name + " 支付";
  play("money");
  node.append(
    amount,
    who + e.label + " · " + g.board[e.site].name + (e.ledger || ""),
  );
  notices.append(node);
  if (notices.showPopover && !notices.matches(":popover-open"))
    notices.showPopover();
  wallet.dataset.payment = node.className;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => delete wallet.dataset.payment, 1400);
  setTimeout(() => {
    node.remove();
    if (!notices.childElementCount && notices.matches(":popover-open"))
      notices.hidePopover();
  }, 3100);
}
function drawPayments(c, points, X, Y, ts) {
  transfers = transfers.filter((e) => !e.shown || ts - e.at < 1650);
  const rows = new Map();
  for (const e of transfers) {
    if (ts < e.at) continue;
    if (!e.shown) {
      e.shown = true;
      e.at = ts;
      notifyPayment(e);
    }
    const f = (ts - e.at) / 1650;
    const t = g.board[e.site],
      lot = t.plot;
    c.save();
    c.globalAlpha = Math.min(1, (1 - f) * 4);
    c.shadowBlur = 13;
    c.shadowColor = "#ffac13";
    box(
      c,
      X(lot.x) - (unit * lot.w) / 2,
      Y(lot.y) - (unit * lot.h) / 2,
      unit * lot.w,
      unit * lot.h,
      7,
      "#fff2a82b",
      "#ffdb3c",
      4,
    );
    c.shadowBlur = 0;
    for (const income of [false, true]) {
      const who = income ? e.owner : e.payer;
      const point = income ? points[who] : tiles[e.pos];
      const row = rows.get(point) || 0;
      rows.set(point, row + 1);
      const value = (income ? "+" : "−") + e.amount.toLocaleString("en-US");
      const x = X(point.x),
        y = Y(point.y) - unit * 0.32 - 34 - 28 * f - row * 30;
      const w = value.length * 13 + 18;
      box(
        c,
        x - w / 2,
        y - 14,
        w,
        28,
        10,
        income ? "#04684f" : "#b63332",
        "#fff7d8",
        2,
      );
      text(c, value, x, y, 19, income ? "#ffed83" : "#fff9ed");
    }
    c.restore();
  }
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
    ? Math.min(w / width, h / height)
    : Math.min(w / (w < 540 ? 5.2 : 8.7), h / 6.4) * zoom;
  if (focusId != null) center = { ...points[focusId] };
  if (overview) center = { x: world.width / 2, y: world.height / 2 };
  const X = (x) => (x - center.x) * unit + w / 2,
    Y = (y) => (y - center.y) * unit + h / 2;
  c.fillStyle = "#2ab4cf";
  c.fillRect(0, 0, w, h);
  c.drawImage(
    back,
    X(-pad),
    Y(-pad),
    (world.width + 2 * pad) * unit,
    (world.height + 2 * pad) * unit,
  );
  // Connect each title sign to its frontage before painting the shared road surface.
  for (const point of tiles) {
    const t = g.board[point.parcel];
    if (!t.plot) continue;
    const dx = Math.max(-0.56, Math.min(0.56, point.x - t.plot.x));
    c.beginPath();
    c.moveTo(X(point.x), Y(point.y));
    c.lineTo(X(t.plot.x + (t.big ? dx : 0)), Y(t.plot.y));
    c.lineWidth = 0.19 * unit;
    c.strokeStyle = ink;
    c.stroke();
    c.lineWidth = 0.13 * unit;
    c.strokeStyle =
      visibleOwner(g, t) >= 0
        ? colors[visibleOwner(g, t)]
        : t.big
          ? "#e69726"
          : tints[t.d];
    c.stroke();
  }
  track(c, X, Y, unit);
  for (const [i, [x, y]] of [
    [13.35, 5.45],
    [22.6, 5.1],
    [13.35, 22.65],
    [22.6, 22.85],
  ].entries()) {
    const a = X(x),
      b = Y(y),
      sz = overview ? 12 : Math.min(18, unit * 0.21);
    box(c, a - 3.25 * sz, b - sz, sz * 6.5, sz * 2, sz, ink, "#fff8d7", 1.5);
    box(c, a - 2.94 * sz, b - 0.35 * sz, sz * 0.7, sz * 0.7, sz, tints[i]);
    text(c, districts[i], a + 0.37 * sz, b, sz, "#fffbdd");
  }
  if (overview) {
    for (const [route, x, y] of [
      ...(unit > 14
        ? [
            [roads[0], 18, 0.5],
            [roads[2], 18, 27.5],
            [roads[1], 31, 11.6],
            [roads[3], 5, 11.6],
          ]
        : []),
      [roads[4], 19, 10.65],
      [roads[5], 17, 17.6],
      [roads[6], 18, 15.1],
    ]) {
      const label = route.name + " · " + (route.path.length - 1) + " 步";
      box(c, X(x) - 59, Y(y) - 10, 118, 20, 8, "#156675");
      text(c, label, X(x), Y(y), 12, "white");
    }
  }
  const me = g.players[id],
    highlight = g.sale ? null : g.board[hover];
  const choices = availableExits();
  const preview = choices.includes(pointedExit) ? pointedExit : me.direction;
  const shades = {
    fork: "#a4dcf5",
    start: "#ffc952",
    park: "#cef19c",
    plaza: "#bcf1f3",
    fate: "#ffe2fc",

    bank: "#b2e6f7",
  };
  for (const [i, t] of g.board.entries()) {
    if (!t.plot) continue;
    const x = X(t.plot.x),
      y = Y(t.plot.y);
    if (x < -unit * 1.2 || x > w + unit * 1.2 || y < -unit || y > h + unit)
      continue;
    const lit =
      g.sale?.site === i ||
      i === hover ||
      (!inMotion() && i === parcel(me.pos)) ||
      (highlight?.owner >= 0 &&
        highlight.owner === t.owner &&
        highlight.street === t.street);
    c.save();
    c.translate(x, y);
    drawLot(c, t, unit, g.auctions[i], lit);
    c.restore();
  }
  for (const [i, point] of tiles.entries()) {
    const x = X(point.x),
      y = Y(point.y);
    if (x < -unit || x > w + unit || y < -unit || y > h + unit) continue;
    const t = g.board[point.parcel],
      here = !inMotion() && me.pos === i;
    const lit = hover === point.parcel || here || me.direction === i;
    const trim =
      visibleOwner(g, t) >= 0
        ? colors[visibleOwner(g, t)]
        : t.big
          ? "#e69726"
          : tints[t.d];
    c.save();
    c.translate(x, y);
    c.scale(unit / 100, unit / 100);
    if (t.price) {
      // Short matching tabs tie both road cells to their one roadside plot.
      const horizontal =
        Math.abs(t.plot.y - point.y) > Math.abs(t.plot.x - point.x);
      const dx = horizontal ? 0 : Math.sign(t.plot.x - point.x);
      const dy = horizontal ? Math.sign(t.plot.y - point.y) : 0;
      box(
        c,
        dx * 39 - (dx ? 4 : 15),
        dy * 39 - (dy ? 4 : 15),
        dx ? 8 : 30,
        dy ? 8 : 30,
        3,
        lit ? "#ff6034" : trim,
      );
      if (t.big) text(c, "★", 0, 0, 23, "#be8739");
      else if (!t.office && !overview) {
        box(c, -9, -8, 18, 18, 9, "#fff6d3");
        box(c, -9, -10, 18, 18, 9, lit ? "#ffac42" : "#d4ad74");
        box(c, -6, -6, 12, 12, 6, lit ? "#ff753a" : "#f9dfaa");
      }
    } else if (t.base !== "blank") {
      const kind = t.office || t.base;
      box(c, -34, -34, 68, 68, 34, shades[kind], lit ? "#ff6435" : ink, 2);
      c.drawImage(art(kind), -27, -28, 54, 42);
      if (unit > 45 && !overview)
        text(
          c,
          t.office
            ? "银行"
            : t.base === "fate"
              ? "命运"
              : t.base === "park"
                ? "公园"
                : t.name,
          0,
          19,
          15,
        );
    }
    if (t.office && t.price) {
      const key = t.office;
      const label = { stock: "证券", market: "工厂", insurance: "保险" }[key];
      const mark = {
        stock: "#874caa",
        market: "#096e66",
        insurance: "#be4a36",
      }[key];
      const y = t.plot.y > point.y ? -16 : 16;
      box(c, -41, y - 19, 82, 38, 12, mark, "#fffbdf", 3);
      text(c, label, 0, y, 21, "white");
    }
    if (g.traps[i]) {
      box(
        c,
        10,
        -45,
        44,
        36,
        8,
        g.traps[i] === "mine" ? "#c73e35" : "#ed982c",
        ink,
        3,
      );
      text(c, g.traps[i] === "mine" ? "雷" : "挡", 32, -27, 23, "white");
    }
    if (g.boxes.includes(i)) {
      c.save();
      c.translate(t.office ? 20 : 0, t.office ? -18 : 0);
      box(c, -21, -14, 42, 33, 4, "#ff564d", ink, 3);
      box(c, -24, -20, 48, 12, 3, "#f34c61", ink, 3);
      box(c, -5, -20, 10, 38, 1, "#ffe96c");
      for (const side of [-1, 1])
        box(c, side * 8 - 8, -31, 16, 12, 6, "#ffd445", ink, 2);
      c.restore();
    }
    if (choices.includes(i)) {
      box(c, -22, -19, 44, 44, 22, "#ac814a");
      box(
        c,
        -22,
        -22,
        44,
        44,
        22,
        i === preview ? "#eb653f" : "#154a60",
        "#fffce5",
        3,
      );
      text(c, arrow(me.pos, i), 0, 0, 24, "#fff");
    }
    c.restore();
    if (overview && t.office) {
      const label = offices[t.office],
        w = label.length * 12 + 10;
      box(c, x - w / 2, y - 10, w, 20, 7, "#173a50", "#ffed99", 1);
      text(c, label, x, y, 12, "#ffefab");
    } else if (overview && i < 4) {
      box(c, x - 11, y - 11, 22, 22, 11, ink, "#fff", 1);
      text(c, String(i + 1), x, y, 13, "#fff");
    }
  }
  for (const [i, point] of points.entries()) {
    const others = points.flatMap((q, j) => (q === point ? [j] : []));
    const rank = others.indexOf(i),
      row = Math.floor(rank / 3),
      count = Math.min(3, others.length - row * 3);
    const s = Math.max(14, unit * (others.length > 2 ? 0.37 : 0.55));
    const x = X(point.x) + ((rank % 3) - (count - 1) / 2) * s * 1.03,
      y = Y(point.y) + unit * (others.length > 3 ? -0.19 + row * 0.38 : 0);
    if (i === id)
      box(
        c,
        x - s * 0.61,
        y - s * 0.61,
        s * 1.22,
        s * 1.22,
        s * 0.46,
        "#ffcb35",
        ink,
        1.5,
      );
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
      box(c, x - 4, y - s / 2 - 9, 8, 8, 4, ink);
      box(c, x - 17, y - s / 2 - 26, 34, 21, 8, ink, "#ffda66", 1.5);
      text(c, "我", x, y - s / 2 - 15, 13, "white");
    }
  }
  if (choices.includes(pointedExit) && !drag) {
    const q = tiles[pointedExit],
      tx = Math.max(133, Math.min(w - 133, X(q.x)));
    const ty =
      Y(q.y) > h / 2 ? Y(q.y) - unit * 0.45 - 58 : Y(q.y) + unit * 0.45;
    box(c, tx - 130, ty, 260, 56, 11, "#12394ef7", "#ffda75", 1.5);
    text(c, signpost(me.pos, pointedExit), tx, ty + 16, 13, "white");
    text(c, "点击箭头选定方向", tx, ty + 38, 13, "#ffda75");
  } else if (highlight?.price && !overview && !drag && map.clientWidth > 580) {
    const a = highlight,
      st = g.streets[a.street];
    const owner =
      a.owner >= 0
        ? g.players[a.owner].name
        : g.auctions[a.parcel]
          ? g.players[visibleOwner(g, a)].name + " · 竞购中"
          : "待售";
    const title = a.name + " · " + owner + "  ¥" + salePrice(g, a);
    const sub = a.big
      ? a.kind < 0
        ? "独立大型地 · 临街两格"
        : a.lv === 0
          ? "地皮 · 规划" + businesses[a.kind][0] + " · 暂不收费"
          : businesses[a.kind][0] + " · 落脚费 " + fee(a)
      : a.owner < 0
        ? "基础租金 " + fee(a) + " · 人口 " + st.pop + " · 经济 " + st.ec
        : "本地 " +
          fee(a) +
          " + 同街 " +
          (rent(a, g) - fee(a)) +
          " = " +
          rent(a, g);
    const tx = Math.min(w - 145, Math.max(145, X(a.plot.x))),
      ty =
        Y(a.plot.y) > h / 2
          ? Y(a.plot.y) - unit * (a.big ? 0.97 : 0.6) - 86
          : Y(a.plot.y) + unit * (a.big ? 0.97 : 0.6);
    box(c, tx - 144, ty, 288, 82, 12, "#10334cf7", "#fff3cc", 2);
    text(c, title, tx, ty + 17, 14, "#fffbe3");
    text(c, sub, tx, ty + 41, 14, "#ffcf60");
    text(
      c,
      (a.office ? offices[a.office] : districts[a.d]) + " · " + st.trait,
      tx,
      ty + 63,
      13,
      "#abe9df",
    );
  } else if (highlight && !highlight.price && !overview && !drag) {
    const a = highlight;
    const hint = a.office
      ? "途经存取款 · 停留可贷款"
      : {
          park: "停留奖励 ¥450",
          plaza: "公共广场",
          fate: "停留触发命运事件",
          blank: "沿海湾步道前进",
        }[a.base] || "停留可选方向 · 途经随机";
    const tx = Math.min(w - 111, Math.max(111, X(a.x)));
    const ty =
      Y(a.y) < h / 2 ? Y(a.y) + unit * 0.55 : Y(a.y) - unit * 0.55 - 60;
    box(c, tx - 109, ty, 218, 58, 12, "#10334cf7", "#ffefc8", 1.5);
    text(c, a.office ? offices[a.office] : a.name, tx, ty + 16, 14, "white");
    text(c, hint, tx, ty + 39, 13, "#ffda71");
  }
  drawPayments(c, points, X, Y, ts);
  const overviewButton = document.querySelector('[data-cmd="overview"]');
  if (overviewButton.getAttribute("aria-pressed") !== String(overview)) {
    overviewButton.setAttribute("aria-pressed", String(overview));
    document.querySelector("#viewport").classList.toggle("overview", overview);
  }
  if (!mini.hidden) {
    const m = context(mini),
      mw = mini.clientWidth,
      mh = mini.clientHeight;
    const mx = (x) => ((x + 1.5) * mw) / width,
      my = (y) => ((y + 2.5) * mh) / height;
    track(m, mx, my, mw / width, true);
    for (const t of g.board) {
      const size = t.big ? 5 : Math.max(2, mw / width);
      m.fillStyle =
        visibleOwner(g, t) >= 0
          ? colors[visibleOwner(g, t)]
          : t.big
            ? "#ffb426"
            : "#fff1cc";
      m.fillRect(
        mx(t.plot?.x ?? t.x) - size / 2,
        my(t.plot?.y ?? t.y) - size / 2,
        size,
        size,
      );
    }
    if (!overview) {
      m.strokeStyle = "white";
      m.lineWidth = 1;
      m.strokeRect(
        mx(center.x - w / (2 * unit)),
        my(center.y - h / (2 * unit)),
        (w * mw) / (unit * width),
        (h * mh) / (unit * height),
      );
    }
    // Place the nearest free name tag, even when all six pawns share a gate.
    const labels = [];
    m.font = "bold 11px sans-serif";
    points.forEach((q, i) => {
      const name = g.players[i].name,
        x = mx(q.x),
        y = my(q.y);
      const tw = Math.min(mw / 2 - 4, Math.ceil(m.measureText(name).width) + 9);
      let best,
        score = Infinity;
      for (let ty = 2; ty <= mh - 17; ty += 16)
        for (let tx = 2; tx <= mw - tw - 1; tx += 4) {
          if (
            labels.some(
              (l) => l.y === ty && l.x < tx + tw + 1 && l.x + l.w + 1 > tx,
            )
          )
            continue;
          const d =
            Math.hypot(tx + tw / 2 - x, ty + 7 - y) +
            (points.some(
              (a) =>
                mx(a.x) >= tx - 4 &&
                mx(a.x) <= tx + tw + 4 &&
                my(a.y) >= ty - 4 &&
                my(a.y) <= ty + 18,
            )
              ? 100
              : 0);
          if (d < score) {
            score = d;
            best = { x: tx, y: ty, w: tw };
          }
        }
      if (!best) return;
      labels.push(best);
      m.strokeStyle = colors[i];
      m.beginPath();
      m.moveTo(x, y);
      m.lineTo(best.x + tw / 2, best.y + 7);
      m.stroke();
      box(m, best.x, best.y, tw, 14, 4, ink, colors[i], 1.5);
      m.fillStyle = "white";
      m.textAlign = "center";
      m.textBaseline = "middle";
      m.fillText(name, best.x + tw / 2, best.y + 7, tw - 4);
    });
    points.forEach((q, i) =>
      box(
        m,
        mx(q.x) - 3,
        my(q.y) - 3,
        7,
        7,
        4,
        colors[i],
        i === id ? "white" : ink,
        1,
      ),
    );
  }
  const landed = inMotion() && ts >= anim[id].end;
  if (!inMotion() || ts >= anim[id].at) dice.hidden = true;
  for (const a of anim) if (a?.route?.length && ts >= a.end) a.route = [];
  if (landed || transfers.length || anim.some((a) => a?.route?.length))
    frame = requestAnimationFrame(draw);
  if (landed) map.dispatchEvent(new Event("arrived"));
}
let savedCamera = null;
export function updateMap(newGame, me, reset) {
  if (reset) savedCamera = null;
  g = newGame;
  id = me;
  if (reset) {
    drag = null;
    hover = -1;
    focusId = id;
    overview = false;
    anim = [];
    zoom = 0.82;
  }
  for (const p of g.players) {
    if (!p.route.length || reset) {
      anim[p.id] = {
        pos: p.pos,
        round: p.route.length ? g.round : null,
        remaining: p.remaining,
      };
    } else if (
      anim[p.id]?.round !== g.round ||
      anim[p.id]?.remaining !== p.remaining
    ) {
      if (p.id === id) {
        focusId = id;
        overview = false;
        hover = -1;
      }
      const local = p.id === id && anim[p.id]?.round !== g.round;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const at = performance.now() + (local ? (reduced ? 330 : spinTime) : 0);
      const step = reduced ? 30 : Math.min(130, 940 / p.roll);
      if (local) showDice(p);
      anim[p.id] = {
        at,
        step,
        end: at + step * p.route.length,
        remaining: p.remaining,
        round: g.round,
        route: [p.segmentStart, ...p.route],
        pos: p.pos,
      };
    }
  }
  if (g.sale) {
    savedCamera ??= { focusId, center, overview, zoom };
    overview = false;
    zoom = 1.16;
    focusId = null;
    center = g.board[g.sale.site].plot;
  } else if (savedCamera) {
    ({ focusId, center, overview, zoom } = savedCamera);
    savedCamera = null;
  }
  collectPayments(reset);
  if (lastRound !== g.round || inMotion() || reset) {
    hover = -1;
    pointedExit = null;
  }
  lastRound = g.round;
  draw();
}
export function camera(cmd, n) {
  if (g.sale) return;
  if (cmd === "labels") {
    labels = !labels;
    const button = document.querySelector("#labels");
    button.setAttribute("aria-pressed", String(labels));
    button.querySelector("b").textContent = labels ? "地块信息" : "精简地图";
  }
  if (cmd === "radar") {
    mini.hidden = !mini.hidden;
    document
      .querySelector("#radar")
      .setAttribute("aria-expanded", String(!mini.hidden));
  }
  hover = -1;
  pointedExit = null;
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
function availableExits() {
  const p = g.players[id];
  if (overview || inMotion() || g.over || p.ready || p.remaining || p.rentDue)
    return [];
  const choices = exits(p);
  return choices.length > 1 ? choices : [];
}
// Only the arrow itself selects the route. The rest of the tile remains inspectable.
function arrowHit(e) {
  const b = map.getBoundingClientRect();
  const x = (e.clientX - b.left - b.width / 2) / unit + center.x;
  const y = (e.clientY - b.top - b.height / 2) / unit + center.y;
  return (
    availableExits().find(
      (i) => Math.hypot(x - tiles[i].x, y - tiles[i].y) <= 0.25,
    ) ?? null
  );
}
function hit(e) {
  const b = map.getBoundingClientRect(),
    x = (e.clientX - b.left - b.width / 2) / unit + center.x,
    y = (e.clientY - b.top - b.height / 2) / unit + center.y;
  const lot = tiles.findIndex(
    (t) =>
      t.plot &&
      Math.abs(t.plot.x - x) <= t.plot.w / 2 &&
      Math.abs(t.plot.y - y) <= t.plot.h / 2,
  );
  if (lot >= 0) return lot;
  let nearest = 0.52,
    index = -1;
  for (const { curve } of roads)
    for (const point of curve) {
      const dist = Math.hypot(x - point.x, y - point.y);
      if (dist < nearest) {
        index = point.parcel;
        nearest = dist;
      }
    }
  return index;
}
map.onwheel = (e) => {
  e.preventDefault();
  camera("zoom", e.deltaY < 0 ? 0.1 : -0.1);
};
map.onpointerdown = (e) => {
  if (g.sale) return;
  map.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, c: center };
};
map.onpointermove = (e) => {
  if (!drag) {
    const i = hit(e);
    map.style.cursor = i >= 0 ? "pointer" : "";
    const exit = arrowHit(e);
    if (i !== hover || pointedExit !== exit) {
      pointedExit = exit;
      hover = i;
      draw();
    }
    return;
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!overview && Math.hypot(dx, dy) > 4) {
    drag.moved = true;
    pointedExit = null;
    hover = -1;
    focusId = null;
    center = {
      x: Math.max(0, Math.min(world.width, drag.c.x - dx / unit)),
      y: Math.max(0, Math.min(world.height, drag.c.y - dy / unit)),
    };
    draw();
  }
};
map.onpointerleave = () => {
  hover = -1;
  pointedExit = null;
  draw();
};
map.onpointercancel = () => (drag = null);
map.onpointerup = (e) => {
  if (g.sale) return;
  const i = hit(e);
  const exit = arrowHit(e);
  if (!drag?.moved && exit != null) {
    pointedExit = null;
    hover = -1;
    map.dispatchEvent(new CustomEvent("chooseExit", { detail: exit }));
  } else if (!drag?.moved && i >= 0) {
    if (overview) {
      overview = false;
      center = tiles[i].plot ?? tiles[i];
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
    x: ((e.clientX - b.left) * width) / b.width - 1.5,
    y: ((e.clientY - b.top) * height) / b.height - 2.5,
  };
  draw();
};
new ResizeObserver(draw).observe(map);
