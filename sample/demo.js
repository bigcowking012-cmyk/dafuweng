import { actors } from "../public/actors.js";
import { points, street } from "./street.js";
import {
  format,
  rect,
  ellipse,
  text,
  sea,
  boat,
  scenery,
  property,
  line,
} from "./bay.js";
const $ = (id) => document.getElementById(id);
const map = $("world"),
  c = map.getContext("2d"),
  panel = $("panel");
const atlas = new Image();
atlas.src = window.coastImage || "../public/coast.png";
const sounds = Object.fromEntries(
  ["money", "dice", "build"].map((k) => [
    k,
    new Audio(window.clips?.[k] || "../public/" + k + ".mp3"),
  ]),
);
let mute = false;
try {
  mute = JSON.parse(localStorage.getItem("bay-audio"))?.mute ?? false;
} catch {}
function sound(k) {
  if (mute) return;
  const a = sounds[k];
  a.volume = 0.5;
  a.currentTime = 0;
  a.play().catch(() => {});
}
function updateSound() {
  $("audio")
    .querySelector("use")
    .setAttribute("href", mute ? "#mute" : "#sound");
  $("audio").title = mute ? "开启音效" : "静音";
  $("audio").setAttribute("aria-label", $("audio").title);
}
updateSound();
$("audio").onclick = () => {
  mute = !mute;
  updateSound();
  if (mute) Object.values(sounds).forEach((a) => a.pause());
  else sound("money");
};
const actor = actors(),
  face = actor(),
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
$("face").getContext("2d").drawImage(face, 40, 12, 176, 176, 0, 1, 132, 132);
const seconds = () => performance.now() / 1000;
const cap = (v, min, max) => Math.min(max, Math.max(min, v));
const view = { x: 720, y: 405, zoom: 1 };
let scale = 1,
  dpr = 1,
  layer,
  cacheScale;
let board = street(),
  motion = null,
  fx = null,
  hover = -1,
  drag = null,
  dir = "down",
  message,
  ack;
function size() {
  dpr = Math.min(2, devicePixelRatio);
  map.width = Math.round(innerWidth * dpr);
  map.height = Math.round(innerHeight * dpr);
  scale = Math.min(innerWidth / 1440, innerHeight / 810) * view.zoom;
  clampView();
}
function clampView() {
  const dx = Math.max(0, 920 - innerWidth / (2 * scale)),
    dy = Math.max(0, 570 - innerHeight / (2 * scale));
  view.x = cap(view.x, 720 - dx, 720 + dx);
  view.y = cap(view.y, 405 - dy, 405 + dy);
}
function home() {
  const pt = points[board.at];
  view.x = view.zoom <= 1 ? 720 : pt.x;
  view.y = view.zoom <= 1 ? 405 : pt.y - 55;
  clampView();
}
function zoom(value, x = innerWidth / 2, y = innerHeight / 2) {
  const old = scale;
  view.zoom = cap(value, 0.7, 2.2);
  scale = Math.min(innerWidth / 1440, innerHeight / 810) * view.zoom;
  view.x += (x - innerWidth / 2) * (1 / old - 1 / scale);
  view.y += (y - innerHeight / 2) * (1 / old - 1 / scale);
  document.querySelector(".title").hidden = view.zoom > 1.16;
  clampView();
  $("ratio").textContent = Math.round(view.zoom * 100) + "%";
  clearHover();
}
$("plus").onclick = () => {
  zoom(view.zoom + 0.15);
  home();
};
$("minus").onclick = () => {
  zoom(view.zoom - 0.15);
  home();
};
$("ratio").onclick = () => {
  zoom(1);
  home();
};
$("home").onclick = home;
window.addEventListener("resize", size);
size();
map.onwheel = (e) => {
  e.preventDefault();
  zoom(view.zoom + (e.deltaY < 0 ? 0.1 : -0.1), e.clientX, e.clientY);
};
function notify(s, ms = 1450) {
  clearTimeout(message);
  $("notice").textContent = s;
  $("notice").hidden = false;
  message = setTimeout(() => ($("notice").hidden = true), ms);
}
function show(title, desc, ok, fn) {
  clearHover();
  panel.querySelector("h2").textContent = title;
  $("copy").textContent = desc;
  $("ok").textContent = ok;
  $("cancel").hidden = !fn;
  ack = fn;
  panel.showModal();
  $("ok").focus();
}
$("ok").onclick = () => {
  panel.close();
  ack?.();
};
$("cancel").onclick = () => panel.close();
$("guide").onclick = () =>
  show(
    "滨海漫游 · 玩法",
    "点住宅或路面圆点直接前往，也能用方向键走一步。掷骰后自动沿街行走，到尽头折返。\n\n金色是你的地产，珊瑚红归邻居。价格牌显示待售地价或整街过路费。经过不收费，停在邻居门前才付租。\n\n每次移动算一次重访。买下地皮，离开再回来就能建设。这里是独立街景，重开会恢复初始状态。\n\n滚轮缩放，按住拖动画面，空格回到人物。",
    "知道了",
  );
$("reset").onclick = () =>
  show(
    "重新体验这条街？",
    "将恢复最初的现金、房屋和人物位置。",
    "重新开始",
    () => {
      board = street();
      motion = fx = null;
      dir = "down";
      zoom(1);
      home();
      refresh();
      notify("已回到渔人码头");
    },
  );
function refresh() {
  const { p, current: t, at } = board,
    o = board.offer(),
    onLot = points[at].site != null;
  $("cash").textContent = format(p.cash);
  $("name").textContent = motion
    ? "沿街漫步"
    : onLot
      ? t.name
      : at === 0 || at === 11
        ? "观海栈桥"
        : "滨海步道";
  let sub = !onLot
    ? "点选地块或掷骰子前进"
    : t.owner < 0
      ? "待售地皮　¥" + format(t.price)
      : t.owner === 1
        ? "邻居 · 过路费 ¥" + format(board.rent(t))
        : "我的地产 · " + t.lv + " 级　租金 ¥" + format(board.rent(t));
  if (p.managed)
    sub = t.lv ? "建设完成 · " + t.lv + " 级住宅" : "已购地 · 再次停留可建造";
  if (motion)
    sub = motion.die ? "本次移动 " + motion.die + " 步" : "正在前往选定位置";
  $("detail").textContent = sub;
  const b = $("buy");
  b.disabled = !!motion || (!!fx && fx.op === "build");
  b.textContent = motion
    ? "移动中…"
    : o
      ? o.label
      : onLot
        ? "地块详情"
        : "查看街景";
  $("roll").disabled = b.disabled;
}
$("buy").onclick = () => {
  const { current: t, p } = board,
    o = board.offer();
  if (!o) {
    if (points[board.at].site == null) {
      zoom(1);
      home();
      return;
    }
    show(
      t.name,
      "业主　" +
        board.g.players[t.owner].name +
        "\n住宅等级　" +
        t.lv +
        " 级\n地价　¥" +
        format(t.price) +
        "\n整街过路费　¥" +
        format(board.rent(t)) +
        (t.owner === 0
          ? "\n\n" + (t.lv === 5 ? "已升到最高级。" : "离开后再次停留可升级。")
          : ""),
      "知道了",
    );
    return;
  }
  if (p.cash < o.amount) {
    notify("现金不足，还差 ¥" + format(o.amount - p.cash));
    return;
  }
  show(
    t.name + " · " + o.label,
    (o.op === "buy"
      ? "购买后先放置业主标志，再次停留可建造住宅。"
      : "住宅将从 " + t.lv + " 级升至 " + (t.lv + 1) + " 级。") +
      "\n\n本次支付　¥" +
      format(o.amount) +
      "\n剩余现金　¥" +
      format(p.cash - o.amount),
    "确认" + (o.op === "buy" ? "购买" : "建设"),
    () => {
      if (!board.confirm(o.op)) return;
      fx = { op: o.op, at: board.at, start: seconds(), amount: o.amount };
      sound(o.op === "buy" ? "money" : "build");
      refresh();
      home();
    },
  );
};
function clearHover() {
  hover = -1;
  $("tip").hidden = true;
}
function locate(e) {
  const x = (e.clientX - innerWidth / 2) / scale + view.x,
    y = (e.clientY - innerHeight / 2) / scale + view.y;
  if (y >= 210 && y <= 430 && Math.abs(x - 720) < 456)
    return 3 + Math.floor((x - 264) / 152);
  return points.findIndex((p) => Math.hypot(x - p.x, y - p.y) < 65);
}
function inspect(e) {
  clearHover();
  hover = locate(e);
  map.style.cursor = hover >= 0 ? "pointer" : "grab";
  if (hover < 3 || hover > 8 || motion) return;
  const t = board.lots[hover - 3],
    tip = $("tip");
  tip.innerHTML =
    "<strong>" +
    t.name +
    "</strong><br>" +
    (t.owner < 0
      ? "待售 · 地价 ¥" + format(t.price)
      : board.g.players[t.owner].name +
        " · " +
        t.lv +
        " 级<br>整街过路费 ¥" +
        format(board.rent(t)));
  tip.style.left = cap(e.clientX, 115, innerWidth - 115) + "px";
  tip.style.top = Math.max(130, e.clientY - 24) + "px";
  tip.hidden = false;
}
map.onpointerdown = (e) => {
  if (e.button !== 0) return;
  map.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, origX: view.x, origY: view.y };
};
map.onpointermove = (e) => {
  if (!drag) {
    inspect(e);
    return;
  }
  const a = e.clientX - drag.x,
    b = e.clientY - drag.y;
  if (drag.moved || Math.hypot(a, b) > 5) {
    clearHover();
    drag.moved = true;
    map.style.cursor = "grabbing";
    view.x = drag.origX - a / scale;
    view.y = drag.origY - b / scale;
    clampView();
  }
};
map.onpointerleave = clearHover;
map.onpointercancel = () => {
  drag = null;
};
map.onpointerup = (e) => {
  const click = drag && !drag.moved;
  drag = null;
  map.style.cursor = "grab";
  if (click) go(locate(e));
};
function go(i) {
  if (i < 0 || i >= points.length || motion || $("roll").disabled) return;
  if (i === board.at) {
    $("buy").click();
    return;
  }
  const sign = Math.sign(i - board.at);
  start(
    Array.from(
      { length: Math.abs(i - board.at) },
      (_, n) => board.at + sign * (n + 1),
    ),
  );
}
function start(route, die) {
  clearHover();
  fx = null;
  motion = {
    origin: { x: view.x, y: view.y },
    route: [board.at, ...route],
    die,
    start: seconds(),
    duration: reduced ? 0.125 : 0.59,
    delay: die && !reduced ? 0.56 : 0,
  };
  refresh();
}
$("roll").onclick = () => {
  const n = 1 + Math.floor(Math.random() * 6);
  start(board.roll(n), n);
  sound("dice");
};
window.addEventListener("keydown", (e) => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Space") {
    e.preventDefault();
    home();
    return;
  }
  const key = e.key.replace("Arrow", "").toLowerCase();
  if (!["up", "left", "down", "right"].includes(key)) return;
  e.preventDefault();
  const here = points[board.at];
  for (const i of [board.at - 1, board.at + 1]) {
    const p = points[i];
    if (!p) continue;
    if (direction(here, p) === key) return go(i);
  }
});
function direction(a, b) {
  return b.x === a.x
    ? b.y > a.y
      ? "down"
      : "up"
    : b.x > a.x
      ? "right"
      : "left";
}
function position(now) {
  if (motion) {
    const { route, duration, delay } = motion,
      f = Math.max(0, (now - motion.start - delay) / duration),
      i = Math.floor(f);
    if (i + 1 < route.length) {
      const a = points[route[i]],
        b = points[route[i + 1]],
        u = f - i;
      dir = direction(a, b);
      const x = a.x + (b.x - a.x) * u,
        y = a.y + (b.y - a.y) * u;
      if (view.zoom > 1 && !drag) {
        // Ease into following when the player starts from a manually panned view.
        const mix = Math.min(1, f * 2);
        view.x = motion.origin.x * (1 - mix) + x * mix;
        view.y = motion.origin.y * (1 - mix) + (y - 55) * mix;
        clampView();
      }
      return {
        x,
        y,
        step: f === 0 ? 0 : Math.floor(f * 18) % 6,
        walking: f > 0,
      };
    }
    const paid = board.arrive(route.at(-1));
    motion = null;
    dir = "down";
    if (paid) {
      fx = { op: "rent", at: board.at, start: now, amount: paid };
      sound("money");
    }
    refresh();
  }
  return points[board.at];
}
function pawn(pt, now) {
  const age = fx ? now - fx.start : 2;
  const mood = pt.walking
    ? "walk"
    : age < 1.12
      ? fx.op === "rent"
        ? "sad"
        : "happy"
      : "idle";
  const jump =
    !reduced && mood === "happy" ? Math.max(0, Math.sin(age * 7)) * 16 : 0;
  const x = pt.x,
    y = pt.y + 5;
  ellipse(c, x + 7, y + 2, 32, 12, "#17264177");
  ellipse(c, x, y, 32, 18, "#ffbd2e", "#7d5427", 3);
  ellipse(c, x, y - 2, 28, 15, "#ffe7ab", "white", 3);
  const sprite = actor(
    dir,
    mood,
    pt.walking ? pt.step : Number(now % 3.2 < 0.13),
  );
  const bob = !reduced && mood === "idle" ? Math.sin(now * 3) * 1.4 : 0;
  c.drawImage(sprite, x - 44, y - 94 - jump + bob, 88, 99);
  if (!pt.walking && age > 1.2) {
    const a = y - 65 - jump + (reduced ? 0 : Math.sin(now * 4) * 3);
    c.beginPath();
    c.moveTo(x - 53, a - 10);
    c.lineTo(x - 38, a);
    c.lineTo(x - 53, a + 10);
    c.closePath();
    c.fillStyle = "#ffbd22";
    c.strokeStyle = navy;
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = "#fffabb";
    c.lineWidth = 2.5;
    c.stroke();
    c.fill();
  }
  if (fx && age < 1.2) {
    const ty = y + 72 - age * 23;
    const msg =
      (fx.op === "buy" ? "购地" : fx.op === "build" ? "建设" : "付租") +
      " −¥" +
      format(fx.amount);
    c.save();
    c.globalAlpha = cap((1.2 - age) * 4, 0, 1);
    rect(c, x - 72, ty - 19, 144, 36, 15, navy, "white", 2);
    text(c, msg, x, ty - 2, 18, "#ffdf70");
    c.restore();
  }
}
const navy = "#152c48";
function draw() {
  const now = seconds(),
    t = reduced ? 0 : now;
  if (fx && now - fx.start >= 1.23) {
    fx = null;
    refresh();
  }
  const pt = position(now);
  const s = cap(Math.ceil(dpr * scale * 2) / 2, 1, 2);
  if (!layer || cacheScale !== s) {
    cacheScale = s;
    layer = document.createElement("canvas");
    layer.width = 2048 * s;
    layer.height = 776 * s;
    const b = layer.getContext("2d");
    b.scale(s, s);
    b.translate(304, 0);
    scenery(b, atlas);
  }
  c.setTransform(
    dpr * scale,
    0,
    0,
    dpr * scale,
    dpr * (innerWidth / 2 - view.x * scale),
    dpr * (innerHeight / 2 - view.y * scale),
  );
  c.lineCap = c.lineJoin = "round";
  sea(c, atlas, t);
  c.drawImage(layer, -304, 0, 2048, 776);
  boat(c, atlas, t);
  board.lots.forEach((lot, i) =>
    property(
      c,
      atlas,
      lot,
      i,
      board.rent(lot),
      board.at === i + 3,
      hover === i + 3,
      fx?.at === i + 3 ? { ...fx, age: now - fx.start } : null,
      face,
    ),
  );
  if (hover >= 0 && !motion) {
    const p = points[hover];
    ellipse(c, p.x, p.y, 32, 20, "#ffd66644", "white", 3);
  }
  if (motion) {
    const u = (now - motion.start - motion.delay) / motion.duration;
    for (let i = Math.floor(Math.max(0, u)) + 1; i < motion.route.length; i++) {
      const q = points[motion.route[i]];
      ellipse(c, q.x, q.y - 2, 21, 12, "#ffcf33", "#fff9dc", 2);
    }
    if (motion.die && u < 0) {
      const n = u > -0.4 ? motion.die : 1 + (Math.floor(now * 19) % 6);
      c.save();
      c.translate(view.x, view.y - 100);
      c.rotate(Math.min(0, u + 0.45) * 4);
      rect(c, -35, -35, 70, 70, 12, "#fff9e8", navy, 4);
      for (const j of [
        [4],
        [0, 8],
        [0, 4, 8],
        [0, 2, 6, 8],
        [0, 2, 4, 6, 8],
        [0, 2, 3, 5, 6, 8],
      ][n - 1])
        ellipse(
          c,
          ((j % 3) - 1) * 20,
          (Math.floor(j / 3) - 1) * 20,
          6,
          6,
          n === 1 ? "#d44435" : navy,
        );
      c.restore();
    }
  }
  pawn(pt, now);
  requestAnimationFrame(draw);
}
refresh();
atlas
  .decode()
  .then(() => requestAnimationFrame(draw))
  .catch(() => notify("未能加载滨海素材，请重新打开样板。", 30000));
