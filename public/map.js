import { dismissOnMap } from "./drawers.js";
import { businessName } from "./city.js";
import { ferryEdge } from "./river.js";
import { canal, ferryBoat, pier, riverWater } from "./canal.js";
import { cityFor, displayCity } from "./city.js";
import { createScenery } from "./scenery.js";
import { venue, signText } from "./street-art.js";
import {
  image as itemImage,
  trapPlace,
  dropPlace,
  paintDrop,
  paintMark,
  dropHint,
} from "./road-items.js";
import { landingGroups, stationOffset } from "./staging.js";
import { television } from "./television.js";
import { interior } from "./interiors.js";
import { resting } from "./stays.js";
import { landmark, loadLandmarks } from "./landmarks.js";
import { asFacility, quickCard } from "./inspection.js";
import { fx as motion, enabled, quiet } from "./motion.js";
import { coins, note } from "./feedback.js";
import { loadAtlas } from "./atlas.js";
import {
  exitButton,
  label,
  garden,
  ellipse,
  pawn,
  effect,
} from "./neighborhood.js";
import { play } from "./sound.js";
import { draw as drawArt, colors, islands, sprite } from "./art.js";
import {
  tiles,
  parcel,
  visibleOwner,
  roads,
  roadPoint,
  world as bayWorld,
  businesses,
  signpost,
  salePrice,
  rent,
  exits,
  arrow,
  fee,
  feeRange,
  districts,
  closestPark,
  offices,
} from "./city.js";

const map = document.querySelector("#city"),
  mini = document.querySelector("#mini");
const sprites = new Map(),
  back = document.createElement("canvas");
let pad, layout, drawScenery, fronts, sites, entrances, gates;
loadLandmarks(() => {
  document.querySelectorAll('canvas[data-art^="tower-"]').forEach(drawArt);
  streetView = null;
  draw();
});
loadAtlas(() => {
  streetView = null;
  draw();
});

const changes = new Map(),
  expressions = new Map();
let idleTimer;
const previous = [];
function color(i) {
  return colors[g.players[i].role];
}
const lastDeals = [],
  accidents = [],
  completed = new Set();
const actorPoints = [];
export function playerPoint(who = id) {
  const pos = actorPoints[who],
    b = map.getBoundingClientRect();
  if (pos && pos.x > 0 && pos.y > 0 && pos.x < b.width && pos.y < b.height)
    return { x: b.left + pos.x, y: b.top + pos.y };
  const face = document
    .querySelector('#crew [data-cmd="focus:' + who + '"] canvas')
    ?.getBoundingClientRect();
  if (face?.width)
    return { x: face.x + face.width / 2, y: face.y + face.height / 2 };
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}
export function dropPoint(index) {
  const t = tiles[index],
    b = map.getBoundingClientRect();
  const x = b.width / 2 + (t.x - center.x) * unit,
    y = b.height / 2 + (t.y - center.y) * unit;
  return !inside && x > 0 && y > 0 && x < b.width && y < b.height
    ? { x: b.left + x, y: b.top + y, road: true }
    : playerPoint();
}
export function arrivalDelay() {
  return Math.max(0, (anim[id]?.end || 0) - performance.now());
}
function reaction(who, kind, at, message = "", double = false) {
  if (who !== id && !motion.others) return;
  if (enabled("actors")) expressions.set(who, { kind, at, message, double });
}
function captureLots(reset) {
  const now = performance.now();
  if (reset) {
    changes.clear();
    expressions.clear();
    completed.clear();
  }
  const at = (who) => Math.max(now, anim[who]?.end || 0);
  const bought = new Map();
  for (const p of g.players) {
    const d = p.deal;
    if (!reset && d && d.seq !== lastDeals[p.id]) {
      bought.set(d.site, d);
      if (d.op === "buy") {
        reaction(
          p.id,
          "happy",
          at(p.id),
          "−" + d.amount.toLocaleString("en-US"),
        );
        if (enabled("building") && (motion.others || p.id === id))
          changes.set(d.site, { at: at(p.id), build: false });
      }
    }
    lastDeals[p.id] = d?.seq;
    if (
      !reset &&
      p.id === id &&
      p.warnings?.some((w) => w.includes("破产清算")) &&
      lastRound !== g.round
    )
      reaction(id, "sad", now, "工厂清算");
    if (!reset && p.accident && p.accident.id !== accidents[p.id]) {
      reaction(
        p.id,
        "hurt",
        at(p.id),
        p.accident.covered
          ? "已理赔"
          : p.accident.source === "fate"
            ? "免费住院"
            : "−" + p.accident.value,
      );
    }
    accidents[p.id] = p.accident?.id;
  }
  const streets = new Map();
  for (const t of g.board) {
    if (!t.plot) continue;
    const old = previous[t.parcel],
      owner = t.owner;
    // Confirmation only changes the title. The purchase already played at debit.
    if (!reset && old && owner >= 0 && owner === old.owner && t.lv > old.lv) {
      const special = t.lv === 5 || (t.big && old.lv === 0);
      const cost = bought.get(t.parcel)?.amount;
      const gain = t.big ? 0 : fee(t) - fee({ ...t, lv: old.lv });
      if (enabled("building") && (motion.others || owner === id))
        changes.set(t.parcel, { at: at(owner), build: true, special, gain });
      reaction(
        owner,
        "happy",
        at(owner),
        cost ? "−" + cost.toLocaleString("en-US") : "免费升级",
        special,
      );
    }
    previous[t.parcel] = { owner, lv: t.lv };
    if (!t.big) {
      const same = streets.get(t.street);
      streets.set(t.street, same == null || same === owner ? owner : -1);
    }
  }
  for (const [street, owner] of streets) {
    if (owner < 0) {
      completed.delete(street);
      continue;
    }
    if (!reset && !completed.has(street) && (owner === id || motion.others)) {
      const b = map.getBoundingClientRect();
      note(
        g.players[owner].name + " · 集齐" + g.streets[street].name,
        { x: b.left + b.width / 2, y: b.top + 100 },
        "milestone",
        2150,
      );
      if (enabled("building"))
        for (const t of g.board)
          if (t.plot && t.street === street)
            changes.set(t.parcel, {
              at: now + t.number * 80,
              build: false,
              special: true,
            });
    }
    completed.add(street);
  }
}
let world = bayWorld,
  width = world.width + 3,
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
let serviceUntil = 0;
export function serviceDice(die, label) {
  const duration = quiet() ? 0 : spinTime / motion.speed + 200;
  if (duration) {
    serviceUntil = performance.now() + duration;
    showDice({ label, dice: [die] });
    draw();
  }
  return duration;
}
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
    (p.label ? p.label + " " : p.controlled ? "遥控骰 " : "") +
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
const doors = new Map(),
  lastStay = new Map(),
  births = new Map(),
  roomToggle = document.querySelector("#viewRoom");
const tv = television(document.querySelector("#roomTV"), draw);
let touring = false,
  inside = false;
roomToggle.onclick = (e) => {
  e.stopPropagation();
  touring = !touring;
  hover = -1;
  draw();
};
function syncDoors(reset) {
  const now = performance.now();
  if (reset) {
    tv.hide();
    doors.clear();
    lastStay.clear();
    births.clear();
    touring = false;
  }
  for (const i of births.keys()) if (!g.boxes.includes(i)) births.delete(i);
  for (const i of g.boxes)
    if (!births.has(i)) births.set(i, reset ? -Infinity : now);
  for (const p of g.players) {
    const prev = lastStay.get(p.id);
    const next = p.stay;
    if (prev?.entered !== next?.entered) {
      if (p.id === id) touring = false;
      if (!reset && enabled("actors") && (p.id === id || motion.others)) {
        const stay = next || prev,
          start = Math.max(now, anim[p.id]?.end || 0);
        const outside = next ? start : start + 360 / motion.speed;
        doors.set(p.id, {
          stay,
          out: !next,
          start,
          outside,
          end: outside + 510 / motion.speed,
        });
      }
    }
    lastStay.set(p.id, next);
  }
}
function doorway(p, ts) {
  const a = doors.get(p.id),
    stay = a?.stay || lastStay.get(p.id);
  if (!stay || (a && ts < a.start)) return null;
  const from = tiles[stay.gate],
    to = stay.type === "hotel" ? tiles[from.parcel].plot : gates.get(stay.gate);
  if (!to) return null;
  const t = a
    ? Math.max(0, Math.min(1, (ts - a.outside) / (a.end - a.outside)))
    : 1;
  const k = (a?.out ? 1 - t : t) * 0.83,
    dx = to.x - from.x,
    dy = to.y - from.y;
  return {
    x: from.x + k * dx,
    y: from.y + k * dy,
    moving: !!a,
    frame: Math.floor(ts / 88) % 6,
    dir:
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0 !== !!a?.out
          ? "right"
          : "left"
        : dy > 0 !== !!a?.out
          ? "down"
          : "up",
    doorway: true,
    indoors: !a || ts < a.outside,
  };
}
export function anyoneMoving() {
  return doors.size > 0 || anim.some((a) => a?.route?.length);
}
export function inMotion() {
  return !!anim[id]?.route?.length || doors.has(id);
}
// View-only anchors. Each facade points back to its existing road stop.
const bayFronts = [
  [116, 13.19, 11.16, 1.58],
  [125, 24.86, 15.14, 1.56],
  [7, 7.58, 1.94, 1.42],
  [123, 22.97, 13.79, 1.42],
  [5, 10.53, 6.05, 1.68],
  [50, 25.42, 21.91, 1.68],
  [34, 34.13, tiles[34].y, 1.42],
  [79, 1.65, tiles[79].y, 1.37],
  [95, 13.14, 9.76, 1.38],
];
// Fixed roadside lots for public sites. The road keeps its own walkable node.
const baySites = [
  [0, 11.56, 9.91],
  [9, 11.77, 3.04],
  [18, 28.68, 2.44],
  [20, 24.23, 3.04],
  [30, 31.8, 6.09],
  [32, 35.44, 6.06],
  [41, 31.8, 21.91],
  [43, 35.44, 21.94],
  [48, 34.24, tiles[48].y],
  [52, 28.68, 25.56],
  [54, 23.77, 27.24],
  [63, 7.32, 25.56],
  [65, 12.23, 27.24],
  [75, 4.2, 21.91],
  [77, 0.56, 21.94],
  [86, 4.2, 6.09],
  [88, 0.56, 6.06],
  [93, 1.76, tiles[93].y],
  [98, 17.52, 7.63],
  [103, 18.73, 10.35],
  [108, 18.73, 17.65],
  [113, 17.52, 20.37],
  [115, 10.47, 12.45],
  [117, 12.94, 14.35],
  [119, 16.15, 15.16],
  [122, 21.32, 13.03],
  [124, 22.79, 16.93],
  [126, 26.75, 16.88],
  [127, 18, 0.79],
  [128, 18, 27.21],
].map(([i, x, y]) => [
  i,
  x,
  y,
  ["school", "charge", "fate"].includes(tiles[i].base) ? 1.27 : 1.13,
]);
const reference = cityFor({});
function loadMap(state) {
  if (layout === cityFor(state)) return;
  layout = cityFor(state);
  displayCity(state);
  const autumn = layout.mapId === "maple";
  function place([i, x, y, w]) {
    if (!autumn) return [i, x, y, w];
    if (i === 5 || i === 50 || i === 0)
      return [i === 5 ? 16 : i === 50 ? 61 : 1, 36 - x, y, w];
    if (i >= 114 && i <= 126) return [i, 36 - x, y, w];
    const a = reference.tiles[i],
      b = tiles[i];
    return [i, x + b.x - a.x, y + b.y - a.y, w];
  }
  world = layout.docks ? { width: 46, height: 32 } : bayWorld;
  width = world.width + 3;
  height = world.height + 5;
  fronts = layout.fronts ?? bayFronts.map(place);
  sites = layout.sites ?? baySites.map(place);
  entrances = [...fronts, ...sites];
  gates = new Map(
    entrances.map(([i, x, y, w]) => [
      i,
      { x, y, w, h: w * (tiles[i].office ? 0.7 : 5 / 6) },
    ]),
  );
  pad = autumn
    ? canal(back, world, tracks(), tiles, entrances, layout.docks)
    : islands(back, world, roads, tiles);
  drawScenery = autumn ? null : createScenery(tiles, roads, entrances);
  streetView = null;
  map.setAttribute("aria-label", layout.name + "市可拖动地图");
  document.body.dataset.city = layout.mapId;
  document.title = "海湾大亨 · " + layout.name + "市";
}
function clearJunctions(curve) {
  const clear = (v, q) => Math.hypot(v.x - q.x, v.y - q.y) > 1.03;
  return curve.filter((v) => clear(v, curve[0]) && clear(v, curve.at(-1)));
}
function tracks() {
  if (!layout.docks) return roads;
  const r = roads[8];
  return [
    ...roads.slice(0, 8),
    { curve: r.curve.slice(0, 51) },
    { curve: r.curve.slice(60) },
  ];
}
function track(c, X, Y, size, small = false) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  function stroke(path, w, color, dash = []) {
    c.beginPath();
    for (const v of path) c.lineTo(X(v.x), Y(v.y));
    c.setLineDash(dash.map((a) => size * a));
    c.strokeStyle = color;
    c.lineWidth = w * size;
    c.stroke();
  }
  if (small) {
    for (const r of roads)
      stroke(r.curve, 0.58, r.shortcut ? "#e8ca8c" : "#c8e9eb");
    c.restore();
    return;
  }
  const routes = tracks();
  const pavement = layout.docks
    ? [
        "#658376",
        "#8f6957",
        "#557670",
        "#886356",
        "#9b594a",
        "#655966",
        "#3e7681",
        "#b85d36",
        "#99683e",
        "#99683e",
      ]
    : layout.mapId === "maple"
      ? [
          "#74636a",
          "#805b52",
          "#73685f",
          "#715657",
          "#577676",
          "#577676",
          "#a9543e",
          "#94786b",
          "#94786b",
        ]
      : [
          "#52627a",
          "#63768a",
          "#666779",
          "#536e75",
          "#598091",
          "#598091",
          "#d4985f",
        ];
  for (let layer = 0; layer < 6; layer++) {
    for (const [j, { curve }] of routes.entries()) {
      const bridge = layout.docks ? j === 6 : j === 4 || j === 5;
      const k = j === 2 || j === 3 ? 0.93 : 1;
      const [width, tint, dash] = [
        [1.045, bridge ? "#285976" : "#3a4653"],
        [1, bridge ? "#83c7d3" : "#e0b793"],
        [0.96, j === 0 ? "#f3dad0" : "#ffeac5"],
        [0.96, "#b48b775e", [0.018, 0.125]],
        [0.79, "#344453"],
        [0.745, pavement[j]],
      ][layer];
      if (j === (layout.docks ? 7 : 6) && layer === 5) {
        // Keep asphalt through both junctions. Trim the timber fill as well as the seams.
        stroke(curve, width * k, pavement[0]);
        c.lineCap = "butt";
        stroke(clearJunctions(curve), width * k, tint);
        c.lineCap = "round";
      } else stroke(curve, width * k, tint, dash);
    }
  }
  c.lineCap = "butt";
  for (const [j, { curve }] of routes.entries()) {
    const wood = j === (layout.docks ? 7 : 6),
      bridge = layout.docks ? j === 6 : j === 4 || j === 5;
    const k = j === 2 || j === 3 ? 0.93 : 1;
    // Keep the junction clear even when adjacent steps differ in length.
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const path = clearJunctions(curve);
    if (wood) {
      stroke(path, 0.735, "#945336", [0.018, 0.126]);
      stroke(path, 0.716, "#ffe2ae", [0.025, 0.119]);
    } else stroke(path, 0.029, "#fff4c6", [0.25, 0.18]);
    for (const sign of [-1, 1]) {
      const side = path.slice(1, -1).map((v, i) => {
        const a = path[i],
          b = path[i + 2],
          r = (sign * (bridge ? 0.437 : 0.323 * k)) / distance(a, b);
        return { x: v.x - (b.y - a.y) * r, y: v.y + (b.x - a.x) * r };
      });
      if (bridge) {
        stroke(side, 0.111, "#235874");
        stroke(side, 0.078, "#6dcad3");
        stroke(side, 0.051, "#f4ffee");
        stroke(side, 0.09, "#388498", [0.046, 0.35]);
      } else stroke(side, 0.013, wood ? "#ffeac3" : "#ffffffab");
      if (wood) continue;
      const a = sign === 1 ? curve[0] : curve.at(-1);
      const v = sign === 1 ? path[0] : path.at(-1);
      const angle = Math.atan2(v.y - a.y, v.x - a.x);
      c.save();
      c.translate(X(a.x), Y(a.y));
      c.rotate(angle);
      c.scale(size, size);
      c.fillStyle = "#fff9e2d9";
      for (let i = -3; i <= 3; i++)
        c.fillRect(0.79, (i * 0.091 - 0.028) * k, 0.19, 0.056 * k);
      c.restore();
    }
  }
  if (layout.docks) {
    const r = roads[8];
    stroke(r.curve.slice(50, 61), 0.045, "#f6f5c8", [0.16, 0.17]);
    layout.docks.forEach((i, j) =>
      pier(c, X(tiles[i].x), Y(tiles[i].y), size, j ? -1 : 1),
    );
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
  zoom = 1.03,
  infoMode = 1,
  savedMode = null,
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
  label(c, String(value), x, y, size, color, Infinity);
}
function context(el, w = el.clientWidth, h = el.clientHeight) {
  const dpr = Math.min(devicePixelRatio, 2);
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
  }
  const c = el.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.imageSmoothingEnabled = true;
  c.clearRect(0, 0, w, h);
  return c;
}
// Sample each Bezier once per move. Time tracks distance, including curved corners.
const samples = 24;
function walk(route, at, reduced) {
  const distances = [0];
  let length = 0,
    prev = tiles[route[0]];
  for (let i = 1; i < route.length; i++) {
    for (let j = 1; j <= samples; j++) {
      const point = roadPoint(route[i - 1], route[i], j / samples);
      length += Math.hypot(point.x - prev.x, point.y - prev.y);
      distances.push(length);
      prev = point;
    }
  }
  const pace = reduced ? 24 : 156 / motion.speed;
  return { route, at, distances, pace, end: at + length * pace };
}
function progress(a, ts) {
  if (ts < a.at || ts >= a.end) return -1;
  const d = (ts - a.at) / a.pace;
  const j = a.distances.findIndex((v) => v > d);
  if (j < 1) return -1;
  const start = a.distances[j - 1];
  return (j - 1 + (d - start) / (a.distances[j] - start)) / samples;
}
function position(p, ts) {
  const a = anim[p.id];
  if (a?.route?.length) {
    if (ts < a.at) return tiles[a.route[0]];
    const f = progress(a, ts),
      i = Math.floor(f);
    if (i >= 0 && i < a.route.length - 1) {
      const t = f - i,
        point = roadPoint(a.route[i], a.route[i + 1], t);
      return {
        x: point.x,
        y: point.y,
        ferry: ferryEdge(layout, a.route[i], a.route[i + 1])
          ? { t, sign: tiles[a.route[i]].x < tiles[a.route[i + 1]].x ? 1 : -1 }
          : null,
        dir: heading(a.route[i], a.route[i + 1], t),
        frame: Math.floor(((ts - a.at) / a.pace) * 5) % 6,
        moving: true,
      };
    }
  }
  const paths = layout.neighbors[p.pos];
  const dir = paths.includes(p.direction)
    ? heading(p.pos, p.direction, 0)
    : paths.includes(p.from)
      ? heading(p.from, p.pos, 0.99)
      : "down";
  return doorway(p, ts) || { ...tiles[p.pos], dir };
}
function heading(a, b, t) {
  const v = roadPoint(a, b, Math.min(1, t + 0.01)),
    u = roadPoint(a, b, t);
  return Math.abs(v.x - u.x) > Math.abs(v.y - u.y)
    ? v.x > u.x
      ? "right"
      : "left"
    : v.y > u.y
      ? "down"
      : "up";
}
// Property signs live off the walking surface. A wide plot has two curb cuts.
function drawLot(c, t, size, sale, lit, age) {
  if (!t.big) {
    c.save();
    c.scale(size / 100, size / 100);
    garden(
      c,
      g,
      t,
      lit,
      size > 54 && infoMode !== 1 && !overview,
      age,
      infoMode === 2 && !overview,
    );
    c.restore();
    return;
  }
  const x = t.plot.w * 50,
    y = t.plot.h * 50;
  const owner = visibleOwner(g, t),
    own = owner >= 0;
  const trim = own ? color(owner) : "#ffa830";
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
    "#ffe199",
    lit ? "#ff702e" : ink,
    lit ? 5 : 2,
  );
  box(c, -x + 4, -y + 4, x * 2 - 8, y * 2 - 10, 5, "#bad65b", trim, 4);
  // A few flowers and the fenced perimeter distinguish the site from a road tile.
  for (let side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const sx = side * (x - 12 - 5 * j),
        sy = -y + 12 + (j % 2) * 6;
      box(c, sx - 3, sy - 2, 6, 5, 1, j === 1 ? "#fff9be" : "#77b563");
    }
  }
  const detail = size > 54 && infoMode !== 1 && !overview;
  const cy = detail ? (vacant ? -19 : -24) : 0;
  if (vacant && own) {
    const d = 65;
    box(c, -5, cy + 3, 10, d * 0.65, 1, "#b5703d", ink, 2);
    box(c, -d / 2 - 3, cy - d / 2 - 3, d + 6, d + 6, 9, trim, ink, 3);
    box(c, -d / 2, cy - d / 2, d, d, 7, trim, "white", 2);
    c.drawImage(
      art("hero" + g.players[owner].role),
      -d * 0.46,
      cy - d * 0.46,
      d * 0.92,
      d * 0.92,
    );
  } else if (vacant) {
    const w = 104;
    if (overview) {
      box(c, -x + 6, -y + 6, x * 2 - 12, y * 2 - 12, 6, "#ffd460");
      text(c, "地", 0, 0, 55, "#b66128");
    } else {
      c.save();
      if (t.number % 2 === 0) c.scale(-1, 1);
      c.drawImage(art("plot"), -w / 2, cy - w * 0.4, w, w * 0.75);
      c.restore();
      {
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
    const w = detail ? 130 : Math.min(180, y * 2.95);
    c.drawImage(landmark(t.kind, t.lv), -w / 2, cy - w * 0.335, w, w * 0.66);
    if (t.kind === 7 && !detail && !overview) {
      box(c, -49, y - 24, 98, 22, 7, "#56368b", "#ffdb7c", 2);
      text(c, businessName(t), 0, y - 13, 16, "#fff7c9");
    }
    box(c, -x + 1, -y + 1, 28, 28, 8, trim, ink, 2);
    if (own)
      c.drawImage(art("hero" + g.players[owner].role), -x + 3, -y + 3, 24, 24);
    else text(c, "市", -x + 15, -y + 15, 18, "white");
    {
      box(c, x - 24, -y + 1, 23, 21, 5, ink);
      text(c, t.lv, x - 13, -y + 12, 15, "white");
    }
  }
  if (detail) {
    const label =
      infoMode === 2 && own
        ? g.players[owner].name
        : !vacant
          ? businessName(t) + (t.kind === 7 ? " " + t.lv + "级" : "")
          : t.name;
    const line = sale
      ? sale.phase === "join"
        ? "竞购中"
        : "暗标中"
      : t.sealed
        ? "查封"
        : t.boom
          ? "租金 +50%"
          : infoMode === 2
            ? "地价 ¥" + salePrice(g, t)
            : own
              ? vacant
                ? "地皮 · 免收"
                : t.kind === 7
                  ? "私人银行"
                  : "费" + (t.big ? feeRange(t) : rent(t, g))
              : (t.ask ? "市售 " : "¥") + salePrice(g, t);
    const band = 48;
    box(c, -x + 3, y - band - 5, x * 2 - 6, band, 4, "#fff9e3");
    text(c, label, 0, y - band * 0.74 - 5, label.length > 6 ? 16 : 21);
    text(
      c,
      line,
      0,
      y - band * 0.26 - 5,
      line.length > 8 ? 16 : 19,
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
const paymentQueue = [];
const wallet = document.querySelector("#wallet");
// Keep claimed icons in the renderer only. A net may catch one midway and
// the same segment can award a second item on the final square.
let pickupSerial = 0,
  ghosts = [],
  lastSlip = "",
  ticket = null;
export function pickupTiming(seq) {
  return ghosts.find((e) => e.who === id && e.seq === seq);
}
function collectPickups(reset) {
  if (reset) {
    pickupSerial = g.pickupSerial || 0;
    ghosts = [];
    return;
  }
  const now = performance.now();
  for (const e of g.pickups || []) {
    if (e.id <= pickupSerial) continue;
    pickupSerial = e.id;
    const a = anim[e.who];
    let arrival = now;
    if (a?.round === e.day && a.route?.length) {
      const index = e.step == null ? -1 : a.route.indexOf(e.pos, 1);
      arrival =
        index < 0 ? a.end : a.at + a.distances[index * samples] * a.pace;
    }
    const at = Math.max(arrival, now) + (quiet() ? 0 : 250 / motion.speed);
    ghosts.push({ ...e, at, hidden: !e.drop.card, drops: { [e.pos]: e.drop } });
  }
}
function showSlip(ts) {
  if (!ticket || ts < ticket.at) return;
  const { slip: s, at } = ticket;
  if (!ticket.node) {
    const owner = g.players[s.owner],
      node = document.createElement("div");
    ticket.node = node;
    node.className = "rentTicket";
    node.setAttribute("role", "status");
    const face = document.createElement("canvas");
    face.dataset.art = "hero" + owner.role;
    drawArt(face);
    const title = document.createElement("b");
    title.textContent = g.board[s.site].name + " → " + owner.name;
    const cost = document.createElement("strong");
    cost.textContent = s.amount ? "−¥ " + s.amount.toLocaleString() : "免付";
    const detail = document.createElement("small");
    detail.textContent =
      "本地 " +
      s.parts[0][1] +
      (s.parts.length > 1
        ? " ＋ 同街 " +
          (s.parts.length - 1) +
          " 处半租 " +
          (s.total - s.parts[0][1])
        : "") +
      (s.card ? " · " + s.card + " 省 " + (s.total - s.amount) : "");
    node.append(face, title, cost, detail);
    map.parentNode.append(node);
  }
  const el = ticket.node;
  const pos = actorPoints[id] || {
    x: map.clientWidth / 2,
    y: map.clientHeight / 2,
  };
  el.style.left =
    Math.min(
      map.clientWidth - el.offsetWidth - 10,
      Math.max(10, pos.x - el.offsetWidth / 2),
    ) + "px";
  el.style.top = (pos.y > 185 ? pos.y - 172 : pos.y + 65) + "px";
  el.style.opacity = Math.min(1, (at + 2400 - ts) / 320);
  if (ts >= at + 2400) {
    el.remove();
    ticket = null;
  }
}
function collectPayments(reset) {
  const slip = g.players[id].rentSlip;
  if (reset) {
    ticket?.node?.remove();
    ticket = null;
    lastSlip = slip?.key;
  }
  if (slip && lastSlip !== slip.key) {
    lastSlip = slip.key;
    ticket?.node?.remove();
    ticket =
      !slip.large && !slip.atBank
        ? { slip, at: performance.now() + arrivalDelay() }
        : null;
  }
  if (reset) {
    transfers = [];
    seenPayment = g.paymentId;
    paymentQueue.length = 0;
    wallet.querySelector("#tolls")?.replaceChildren();
    clearTimeout(flashTimer);
    delete wallet.dataset.payment;
    return;
  }
  for (const event of g.payments) {
    if (event.id <= seenPayment) continue;
    const move = anim[event.payer];
    const at = Math.max(
      performance.now(),
      move?.round === event.round ? move.end || 0 : 0,
    );
    transfers.push({ ...event, at });
    reaction(
      event.owner,
      "happy",
      at,
      "",
      event.amount > g.players[event.owner].cash * 0.1,
    );
    reaction(event.payer, "sad", at);
    seenPayment = event.id;
  }
}
function notifyPayment(e) {
  const income = e.owner === id;
  if (!income && e.payer !== id) return;
  if (!income && e.label === "过路费") {
    play("money");
    return;
  }
  if (income && e.label === "过路费") {
    const line =
      g.players[e.payer].name +
      " · " +
      g.board[e.site].name +
      " +" +
      e.amount +
      "　存款 " +
      (e.bankAfter - e.amount) +
      " → " +
      e.bankAfter;
    const prior = paymentQueue.at(-1);
    if (prior?.receipts) {
      prior.receipts.push(e);
      prior.title += "\n" + line;
      prior.querySelector("strong").textContent =
        "存款 +" +
        prior.receipts.reduce((sum, r) => sum + r.amount, 0).toLocaleString();
      prior.querySelector("span").textContent =
        prior.receipts.length + " 笔收租";
      if (prior === paymentQueue[0]) {
        clearTimeout(flashTimer);
        nextPayment();
      }
      return;
    }
    const row = document.createElement("div");
    row.className = "income";
    row.receipts = [e];
    row.title = line;
    const face = document.createElement("canvas");
    face.dataset.art = "hero" + g.players[e.payer].role;
    drawArt(face);
    const paid = document.createElement("strong");
    paid.textContent = "存款 +" + e.amount.toLocaleString();
    const note = document.createElement("span");
    note.textContent = g.players[e.payer].name + " · " + g.board[e.site].name;
    row.append(face, paid, note);
    play("money");
    if (paymentQueue.push(row) === 1) nextPayment();
    return;
  }
  const node = document.createElement("div");
  node.className = income ? "income" : "outgoing";
  const amount = document.createElement("strong");
  amount.textContent =
    (income ? "存款 +" : "现金 −") + e.amount.toLocaleString("en-US");
  const who = document.createElement("span");
  who.textContent = income
    ? "来自" + g.players[e.payer].name
    : "付给" + g.players[e.owner].name;
  node.title =
    `${g.players[e.payer].name}在${g.board[e.site].name}向${g.players[e.owner].name}支付了 ${e.amount} 元${e.label}。` +
    (income ? e.ledger || "" : "");
  node.append(amount, who);
  play("money");
  if (paymentQueue.push(node) === 1) nextPayment();
}
function nextPayment() {
  const node = paymentQueue[0];
  const notices = wallet.querySelector("#tolls");
  if (!node) {
    notices.replaceChildren();
    delete wallet.dataset.payment;
    return;
  }
  notices.replaceChildren(node);
  wallet.dataset.payment = node.className;
  flashTimer = setTimeout(() => {
    paymentQueue.shift();
    nextPayment();
  }, 3000);
}
function drawPayments(c, points, X, Y, ts) {
  transfers = transfers.filter(
    (e) => !e.shown || ts - e.at < 1650 / motion.speed,
  );
  const rows = new Map();
  for (const e of transfers) {
    if (ts < e.at) continue;
    if (!e.shown) {
      e.shown = true;
      e.at = ts;
      notifyPayment(e);
      if (e.owner === id || e.payer === id || motion.others) {
        const from = playerPoint(e.payer),
          to = playerPoint(e.owner);
        const ratio =
          e.amount / Math.max(1, g.players[e.payer].cash + e.amount);
        coins(
          from,
          to,
          ratio > 0.25 ? 8 : ratio > 0.1 ? 5 : ratio > 0.02 ? 3 : 1,
        );
        if (enabled("shake") && e.payer === id && ratio > 0.25)
          map.animate(
            [
              { translate: "0" },
              { translate: "4px" },
              { translate: "-4px" },
              { translate: "0" },
            ],
            200,
          );
      }
    }
    const f = (ts - e.at) / (1650 / motion.speed);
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
      if (who === id && e.label === "过路费") continue;
      const point = income ? points[who] : tiles[e.pos];
      const row = rows.get(point) || 0;
      rows.set(point, row + 1);
      const value =
        (income ? "存款 +" : "现金 −") + e.amount.toLocaleString("en-US");
      const x = X(point.x),
        y = Y(point.y) - unit * 0.32 - 34 - 28 * f - row * 30;
      const w = value.length * 13 + 32;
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

// Only reuse this layer for idle frames. Every input, resize and server
// snapshot invalidates it, including ownership changes and construction.
// Reuse road strokes and paths while hovering, panning or following a pawn.
// Cache only the viewport plus a small travel margin, at the current pixel ratio.
const roadLayer = document.createElement("canvas");

let streetView;
function drawRoads(target, w, h) {
  const dpr = Math.min(devicePixelRatio, 2);
  const margin = Math.round(Math.min(200, unit * 1.9));
  const offX = (center.x - streetView?.x) * unit;
  const offY = (center.y - streetView?.y) * unit;
  if (
    !streetView ||
    streetView.unit !== unit ||
    streetView.dpr !== dpr ||
    streetView.w !== w ||
    streetView.h !== h ||
    Math.abs(offX) > margin - 1 ||
    Math.abs(offY) > margin - 1
  ) {
    streetView = { x: center.x, y: center.y, unit, dpr, w, h };
    const c = context(roadLayer, w + 2 * margin, h + 2 * margin);
    const X = (x) => (x - center.x) * unit + w / 2 + margin,
      Y = (y) => (y - center.y) * unit + h / 2 + margin;
    drawScenery?.(c, X, Y, unit, w + 2 * margin, h + 2 * margin);
    // Connect each title sign to its frontage before painting the shared road surface.
    for (const point of tiles) {
      const t = tiles[point.parcel];
      if (!t.plot) continue;
      const dx = Math.max(-0.56, Math.min(0.56, point.x - t.plot.x));
      c.beginPath();
      c.moveTo(X(point.x), Y(point.y));
      c.lineTo(X(t.plot.x + (t.big ? dx : 0)), Y(t.plot.y));
      for (const [k, color] of [
        [0.235, "#946341"],
        [0.2, "#fff4cd"],
        [0.17, "#e9bc8a"],
      ]) {
        c.lineWidth = k * unit;
        c.strokeStyle = color;
        c.stroke();
      }
      c.setLineDash([unit * 0.014, unit * 0.13]);
      c.lineWidth = unit * 0.195;
      c.strokeStyle = "#fff9dd";
      c.stroke();
      c.setLineDash([]);
    }
    for (const [i, x, y] of entrances) {
      c.beginPath();
      c.moveTo(X(x), Y(y));
      c.lineTo(X(tiles[i].x), Y(tiles[i].y));
      c.lineWidth = unit * 0.22;
      c.strokeStyle = "#895e45";
      c.stroke();
      c.lineWidth = unit * 0.18;
      c.strokeStyle = "#ffdd9c";
      c.stroke();
    }
    track(c, X, Y, unit);
    if (layout.docks) {
      const [a, b] = layout.docks.map((i) => tiles[i]);
      const x = X((a.x + b.x) / 2),
        y = Y(a.y - 0.71),
        s = unit;
      box(
        c,
        x - 1.17 * s,
        y - 0.24 * s,
        2.34 * s,
        0.48 * s,
        s * 0.19,
        "#123f51",
        "#ffdda0",
        2,
      );
      text(c, "乌篷渡 · 1 步", x, y, 0.27 * s, "#fff6d6");
    }
  }
  const sx = margin + (center.x - streetView.x) * unit,
    sy = margin + (center.y - streetView.y) * unit;
  target.drawImage(roadLayer, sx * dpr, sy * dpr, w * dpr, h * dpr, 0, 0, w, h);
}
const front = document.createElement("canvas");
let lastMini = 0;
function miniDue(ts) {
  if (ts - lastMini < 80 && anim.some((a) => a?.route?.length && ts < a.end))
    return false;
  lastMini = ts;
  return true;
}
function draw(ambient = false) {
  ambient =
    ambient === true &&
    front.width === map.width &&
    front.height === map.height;
  if (!g) return;
  cancelAnimationFrame(frame);
  clearTimeout(idleTimer);
  const w = map.clientWidth,
    h = map.clientHeight,
    c = context(map),
    ts = performance.now();
  if (!w || !h) return;
  ghosts = ghosts.filter((e) => ts < e.at + 550 / motion.speed);
  const points = g.players.map((p) => position(p, ts));
  const a = doors.get(id),
    stay = lastStay.get(id),
    duringExit = a?.out && ts < a.outside;
  const showRoom =
    !workShot &&
    !g.sale &&
    !g.over &&
    (duringExit || (stay && !a && !anim[id]?.route?.length));
  const watching = showRoom && !touring && !duringExit;
  const outdoorCamera = watching && { center, overview, unit };
  if (watching) {
    overview = false;
    center = points[tv.follow(g.players, id, points)];
  } else tv.hide(!stay);
  // On a phone, keep the local intersection readable in either orientation.
  const compact = w <= 960 || h <= 540;
  unit = overview
    ? Math.min(
        (w - (compact ? 24 : 135)) / width,
        Math.max(1, h - (compact ? 150 : 110)) / height,
      )
    : watching
      ? Math.min(w / 8.7, h / 6.4) * 1.22
      : (compact
          ? Math.min(w / 5.7, h / 5.6, 90)
          : Math.min(w / 12.8, h / 8.2)) * zoom;
  if (!watching && focusId != null) center = { ...points[focusId] };
  if (overview) center = { x: world.width / 2, y: world.height / 2 };
  let returned = false;
  if (workShot) {
    const { site, from, at, duration } = workShot;
    const to = g.board[site]?.plot ?? points[id];
    const progress = duration ? Math.min(1, (ts - at) / duration) : 1;
    const k = progress * progress * (3 - 2 * progress);
    center = {
      x: from.x + (to.x - from.x) * k,
      y: from.y + (to.y - from.y) * k,
    };
    if (site == null && progress === 1) {
      workShot = null;
      returned = true;
    }
  }
  const X = (x) => (x - center.x) * unit + w / 2,
    Y = (y) => (y - center.y) * unit + h / 2;
  c.fillStyle =
    layout.mapId === "maple" ? riverWater(c, Y(0), Y(28)) : "#2ab4cf";
  c.fillRect(0, 0, w, h);
  c.drawImage(
    back,
    X(-pad),
    Y(-pad),
    (world.width + 2 * pad) * unit,
    (world.height + 2 * pad) * unit,
  );
  const time = enabled("water") ? ts / 1000 : 0;
  if (layout.mapId !== "maple")
    for (const [boat, [x, y]] of [
      [12.85, 11.35],
      [20.83, 17.35],
      [29.6, 5.8],
      [6.4, 23],
      [15.55, 11.24],
      [24.6, 15.4],
      [6.4, 5.9],
      [29.6, 22.8],
      [11, 30.3],
      [1, 4],
      [24, -1],
      [33, 19.4],
      [-2, 13],
      [38, 17],
      [11.6, -1.3],
      [23, 30.5],
    ].entries()) {
      const sx = X(x),
        sy = Y(y);
      if (sx < -unit || sy < -unit || sx > w + unit || sy > h + unit) continue;
      for (let j = 1; j <= 3; j++) {
        const offset = Math.sin(time * 1.8 + j + x);
        ellipse(
          c,
          sx + (j - 2 + offset * 0.09) * unit * 0.42,
          sy + unit * 0.06 * j,
          unit * (0.14 + offset * 0.05),
          unit * 0.014,
          "#b1faffcc",
        );
      }
      if (!overview && time) {
        const r = unit * (0.024 + 0.018 * Math.cos(time * 2 + y));
        const gx = sx + unit * 0.58,
          gy = sy + unit * 0.2;
        ellipse(c, gx, gy, r, r * 0.22, "#e8ffff");
        ellipse(c, gx, gy, r * 0.18, r, "#e8ffff");
      }
      ellipse(c, sx, sy, unit * 0.44, unit * 0.08, "#15658c77");
      const boatType = boat % 3;
      const swell = time ? Math.sin(time * 1.7 + x) : 0;
      c.save();
      c.translate(sx, sy + swell * unit * 0.035);
      c.rotate(swell * 0.055);
      if (boatType === 1) c.scale(-1, 1);
      c.drawImage(
        art("boat" + boatType),
        -0.43 * unit,
        -0.76 * unit,
        0.86 * unit,
        0.86 * unit,
      );
      c.restore();
    }
  const me = g.players[id],
    highlight = g.sale
      ? null
      : hover >= 3000
        ? g.traps[hover - 3000]
          ? { parcel: hover - 3000, drop: true, trap: true }
          : null
        : hover >= 2000
          ? { parcel: hover - 2000, drop: true }
          : hover >= 1000
            ? asFacility(g.board[hover - 1000])
            : g.board[hover];
  const park = me.postcard >= g.round ? closestPark(me) : null;
  const choices = availableExits();
  const preview = choices.includes(pointedExit) ? pointedExit : me.direction;
  if (!ambient) {
    const c = context(front, w, h);
    drawRoads(c, w, h);
    for (const [i, [x, y]] of (layout.docks
      ? [
          [6.8, 10],
          [38, 21],
          [35.5, 6],
          [8, 23],
        ]
      : [
          [13.35, 5.45],
          [22.6, 5.1],
          [13.35, 22.65],
          [21.3, 23.15],
        ]
    ).entries()) {
      const a = X(x),
        b = Y(y),
        sz = overview ? 12 : Math.min(18, unit * 0.21);
      box(c, a - 3.25 * sz, b - sz, sz * 6.5, sz * 2, sz, ink, "#fff8d7", 1.5);
      box(c, a - 2.94 * sz, b - 0.35 * sz, sz * 0.7, sz * 0.7, sz, tints[i]);
      text(c, districts[i], a + 0.37 * sz, b, sz, "#fffbdd");
    }
    if (overview) {
      for (const [route, x, y] of layout.docks
        ? [
            [roads[6], 19.9, 1],
            [roads[7], 22, 18.9],
            [roads[8], 25, 25.8],
          ]
        : [
            ...(unit > 14
              ? [
                  [roads[0], 18, -0.58],
                  [roads[2], 18, 28.58],
                  [roads[1], 31, 11.6],
                  [roads[3], 5, 11.6],
                ]
              : []),
            ...(layout.mapId === "maple"
              ? unit > 18
                ? [
                    [roads[4], 18, 10.64],
                    [roads[5], 18, 17.2],
                    [roads[7], 12.5, 12.3],
                    [roads[8], 23.6, 17.3],
                  ]
                : []
              : [
                  [roads[4], 20.5, 11.43],
                  [roads[5], 15.25, 17.48],
                  [roads[6], 17.85, 16.23],
                ]),
          ]) {
        const label = route.name + " · " + (route.path.length - 1) + " 步";
        box(c, X(x) - 59, Y(y) - 10, 118, 20, 8, "#156675");
        text(c, label, X(x), Y(y), 12, "white");
      }
    }
    const route = anim[id]?.route;
    const step = route?.length ? Math.floor(progress(anim[id], ts)) : -1;
    for (const [i, t] of g.board.entries()) {
      if (!t.plot) continue;
      const x = X(t.plot.x),
        y = Y(t.plot.y);
      if (x < -unit * 1.2 || x > w + unit * 1.2 || y < -unit || y > h + unit)
        continue;
      const lit =
        workShot?.site === i ||
        g.sale?.site === i ||
        i === hover ||
        (!inMotion() && i === parcel(me.pos)) ||
        (highlight?.owner >= 0 &&
          highlight.owner === t.owner &&
          highlight.street === t.street);
      c.save();
      c.translate(x, y);
      const fx = changes.get(i),
        age = fx && ts >= fx.at ? ((ts - fx.at) * motion.speed) / 1000 : 2;
      drawLot(c, t, unit, g.auctions[i], lit, fx?.build || !t.lv ? age : 2);
      if (!overview && t.renovation && t.lv) {
        c.save();
        c.scale(unit / 100, unit / 100);
        for (const [j, [dx, dy]] of [
          [-28, -28],
          [23, -19],
          [33, 8],
        ].entries()) {
          const r = enabled("building")
            ? 7 + 3 * Math.sin(ts / 325 + j * 2)
            : 8;
          c.save();
          c.translate(dx, dy);
          c.beginPath();
          for (let a = 0; a < 8; a++) {
            const length = a % 2 ? r * 0.29 : r;
            c.lineTo(
              Math.cos((a * Math.PI) / 4) * length,
              Math.sin((a * Math.PI) / 4) * length * 1.2,
            );
          }
          c.closePath();
          c.lineJoin = "round";
          c.strokeStyle = "#9a5606";
          c.lineWidth = 3.5;
          c.stroke();
          c.strokeStyle = "#ffbf0c";
          c.lineWidth = 2;
          c.stroke();
          c.fillStyle = "#fffbb4";
          c.fill();
          c.restore();
        }
        c.restore();
      }
      if (!overview && infoMode === 1 && unit > 48) {
        const tag = t.queued
          ? "拍"
          : g.auctions[i]
            ? "⌛"
            : t.sealed
              ? "封"
              : t.boom
                ? "↑"
                : g.streets[t.street].sale >= g.round
                  ? "折"
                  : t.lv === 5
                    ? "♛"
                    : "";
        if (tag) {
          const x = (t.plot.w * 0.5 - 0.085) * unit,
            y = -(t.plot.h * 0.5 - 0.1) * unit,
            r = Math.min(15, Math.max(9, unit * 0.117));
          ellipse(
            c,
            x,
            y,
            r,
            r,
            tag === "♛" ? "#ffd04d" : "#ac3d29",
            "#fff6cf",
            2,
          );
          text(c, tag, x, y, r * 1.23, tag === "♛" ? "#603616" : "#fff");
        }
      }
      if (workShot?.site === i) {
        const radius =
          unit * (0.56 + (quiet() ? 0 : 0.035 * Math.sin(ts / 125)));
        c.save();
        c.strokeStyle = "#fffac8";
        c.lineWidth = 7;
        c.beginPath();
        c.roundRect(-radius, -radius, 2 * radius, 2 * radius, unit * 0.17);
        c.stroke();
        c.strokeStyle = "#f59c09";
        c.lineWidth = 4;
        c.stroke();
        c.restore();
      }
      if (fx && !overview) {
        c.scale(unit / 100, unit / 100);
        effect(c, age, fx.build, t.big, fx.special, fx.gain);
      }
      c.restore();
    }
    for (const [i, cx, cy, scale] of sites) {
      const x = X(cx),
        y = Y(cy),
        sw = scale * unit,
        sh = (sw * 5) / 6;
      if (x < -sw || x > w + sw || y < -sh || y > h + sh) continue;
      if (hover === i)
        box(
          c,
          x - sw / 2 - 2,
          y - sh / 2 - 2,
          sw + 4,
          sh + 4,
          10,
          "#fff3a7",
          "#ff713d",
          2,
        );
      c.drawImage(
        venue(tiles[i].base, layout.name),
        x - sw / 2,
        y - sh / 2,
        sw,
        sh,
      );
    }
    for (const [i, cx, cy, scale] of fronts) {
      const x = X(cx),
        y = Y(cy),
        size = unit * scale;
      if (x < -size || x > w + size || y < -size || y > h + size) continue;
      const key = tiles[i].office || tiles[i].civic;
      c.save();
      c.translate(x, y);
      c.scale(size / 100, size / 100);
      box(
        c,
        -49,
        -27,
        98,
        62,
        10,
        "#82c8ad",
        hover === i + 1000 ? "#ff713d" : ink,
        2,
      );
      box(c, -48, -29, 96, 60, 9, "#ffe7af", "#fffbd6", 2);
      c.drawImage(landmark(key), -50, -36, 100, 66);
      if (!overview) {
        const label = {
          hospital: "海湾医院",
          police: "警察局",
          market: "工厂交易所",
          stock: "证券交易所",
          shop: "道具商城",
          bank: "港口银行",
          insurance: "保险公司",
        }[key];
        box(c, -34, 19, 68, 16, 5, ink, "#fff6c7", 1);
        signText(c, label, 0, 27, 11, "#ffefb0", 60, 12);
      }
      c.restore();
    }
    for (const [i, point] of tiles.entries()) {
      const x = X(point.x),
        y = Y(point.y);
      if (x < -unit || x > w + unit || y < -unit || y > h + unit) continue;
      const t = g.board[point.parcel],
        here = !inMotion() && me.pos === i;
      const lit =
        hover === point.parcel ||
        here ||
        me.direction === i ||
        (step >= 0 && route[step + 1] === i);
      const trim =
        visibleOwner(g, t) >= 0
          ? color(visibleOwner(g, t))
          : t.big
            ? "#e69726"
            : tints[t.d];
      c.save();
      c.translate(x, y);
      c.scale(unit / 100, unit / 100);
      if (lit && !overview && !here)
        ellipse(c, 0, 0, 18, 14, "#ffc8438c", "#fff3ac", 2);
      const arrowHere = choices.includes(i),
        giftHere = g.boxes.includes(i),
        trap = g.traps[i];
      const marker = hasRoadMark(t);
      if (marker && !overview && !arrowHere) paintMark(c, t.civic || t.base);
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
      } else if (gates.has(i) && !arrowHere) {
        // The painted curb is on the side facing the venue.
        const gate = gates.get(i);
        c.save();
        c.rotate(Math.atan2(gate.y - point.y, gate.x - point.x));
        box(
          c,
          32,
          -18,
          10,
          36,
          3,
          lit ? "#ff6034" : t.office ? "#ffcd46" : "#fff5cd",
          ink,
          1,
        );
        if (t.base === "start") {
          for (let j = 0; j < 2; j++)
            for (let k = 0; k < 8; k++)
              box(
                c,
                13 + j * 8,
                k * 8 - 32,
                8,
                8,
                0,
                (j + k) % 2 ? "#fff9e7" : ink,
              );
        }
        c.restore();
      }
      if (trap) {
        const { x, y, size } = trapPlace(marker, giftHere, arrowHere);
        c.drawImage(art(trap), x - size / 2, y - size / 2, size, size);
      }
      c.restore();
      if (i === park) {
        box(c, x - 36, y - 41, 72, 21, 6, "#077b72", "#fff3b5", 2);
        text(c, "公园盖章", x, y - 30, 13, "white");
      } else if (overview && (t.office || t.civic)) {
        const label = offices[t.office || t.civic],
          w = label.length * 12 + 10;
        box(c, x - w / 2, y - 10, w, 20, 7, "#173a50", "#ffed99", 1);
        text(c, label, x, y, 12, "#ffefab");
      } else if (overview && (i < 4 || t.base === "fork")) {
        box(c, x - 11, y - 11, 22, 22, 11, ink, "#fff", 1);
        text(c, i < 4 ? String(i + 1) : "岔", x, y, 13, "#fff");
      }
    }
  }
  c.drawImage(front, 0, 0, w, h);
  drawSweeps(c, X, Y, ts);
  const waitingDrops = ghosts.filter(
    (e) => ts < e.at && !g.boxes.includes(e.pos),
  );
  for (const i of [...g.boxes, ...waitingDrops.map((e) => e.pos)]) {
    const t = tiles[i],
      x = X(t.x),
      y = Y(t.y);
    if (x < -unit || y < -unit || x > w + unit || y > h + unit) continue;
    c.save();
    c.translate(x, y);
    c.scale(unit / 100, unit / 100);
    paintDrop(
      c,
      waitingDrops.find((e) => e.pos === i) || g,
      i,
      dropPlace(g, i, hasRoadMark(t), choices.includes(i)),
      ts,
      overview,
      births.get(i),
    );
    c.restore();
  }
  // Only trace forced continuations. The next junction remains random.
  if (choices.includes(preview)) {
    let from = me.pos,
      to = preview;
    for (let j = 0; j < 3; j++) {
      for (const fraction of [0.38, 0.57, 0.76]) {
        const pt = roadPoint(from, to, fraction);
        const radius =
          unit *
          (enabled("guides")
            ? 0.042 + 0.012 * Math.cos(ts * 0.006 - 3 * j - fraction * 4)
            : 0.045);
        ellipse(c, X(pt.x), Y(pt.y), radius, radius, "#ffe27c", "#874a23", 1.2);
      }
      const next = exits({
        pos: to,
        from,
        mapId: g.mapId,
        roadVersion: g.roadVersion,
      });
      if (next.length !== 1) break;
      from = to;
      to = next[0];
    }
  }
  for (const i of choices) {
    const a = tiles[i];
    c.save();
    c.translate(X(a.x), Y(a.y));
    const scale = unit / 100;
    c.scale(scale, scale);
    const pulse =
      enabled("guides") &&
      !document.querySelector(
        "dialog[open],#offer:not([hidden]),#audioControls:popover-open",
      ) &&
      preview == null
        ? 0.5 - 0.5 * Math.cos(ts * 0.004 * motion.speed)
        : 0;
    exitButton(c, arrow(me.pos, i), i === preview, pulse);
    c.restore();
  }
  const seats = document.getElementById("crew").children;
  const groups = landingGroups(g.players, points, anim, ts);
  for (const group of groups.values())
    group
      .sort((a, b) => Number(a === id) - Number(b === id))
      .forEach((i, rank) => {
        const p = g.players[i],
          q = points[i],
          n = group.length;
        seats[i]?.classList.toggle("walking", !!q.moving);

        const s = Math.max(
          overview ? 16 : 26,
          unit *
            (n === 1
              ? 0.82
              : n === 2
                ? 0.63
                : n === 3
                  ? 0.53
                  : n === 4
                    ? 0.5
                    : n > 6
                      ? 0.38
                      : 0.45),
        );
        const [dx, dy] = stationOffset(n, rank);
        const x = X(q.x) + dx * s,
          y = Y(q.y) + dy * s;
        actorPoints[i] = { x, y };
        if (q.indoors && !overview) {
          const d = Math.max(24, s * 0.48);
          ellipse(c, x, y, d * 0.51, d * 0.51, color(i), ink, 2);
          c.drawImage(art("hero" + p.role), x - d / 2, y - d / 2, d, d);
          return;
        }
        if (
          !overview &&
          q.moving &&
          enabled("actors") &&
          (i === id || motion.others)
        ) {
          const angle =
            (["right", "down", "left", "up"].indexOf(q.dir) * Math.PI) / 2;
          if (p.moveId === "acceleration") {
            c.save();
            c.translate(x, y);
            c.rotate(angle);
            for (let k = -1; k <= 1; k++)
              box(
                c,
                -s * (0.78 + 0.03 * q.frame),
                s * k * 0.11,
                s * (k === 0 ? 0.47 : 0.35),
                3,
                2,
                "#fff2a2",
              );
            c.restore();
          }
        }
        if (overview) {
          box(
            c,
            x - 8,
            y - 8,
            16,
            16,
            8,
            color(i),
            i === id ? "white" : ink,
            1.6,
          );
          c.drawImage(art("hero" + p.role), x - 8, y - 8, 16, 16);
        } else {
          const pickup = ghosts.find((x) => x.who === i && x.at <= ts);
          const e =
            enabled("actors") &&
            (pickup && (i === id || motion.others)
              ? { at: pickup.at, kind: "happy", message: "" }
              : expressions.get(i));
          const age = e
            ? (ts - e.at) * motion.speed * (pickup ? 730 / 550 : 1)
            : Infinity;
          const live = age >= 0 && age < 1150;
          const mood = live
            ? e.kind
            : !enabled("actors")
              ? "idle"
              : p.hotelDay === g.round
                ? "sleep"
                : p.ready
                  ? "wait"
                  : anim[i]?.at > ts
                    ? "roll"
                    : "idle";
          if (q.ferry) ferryBoat(c, x, y, s, q.ferry, ts, false);
          pawn(
            c,
            p,
            x,
            y + s * (n === 1 ? 0.29 : 0.39),
            s,
            i === id,
            q.ferry ? { ...q, moving: false } : q,
            enabled("actors") ? ts : 0,
            mood,
            n > 1 || unit < 57 || infoMode === 1,
            age,
            e?.double,
          );
          if (q.ferry) ferryBoat(c, x, y, s, q.ferry, ts, true);
          if (live && e.message) {
            const value = e.message;
            const ty = y - s * 0.86 - 27 - 30 * (age / 1150);
            c.save();
            c.globalAlpha = Math.min(1, (1150 - age) / 260);
            const w = Math.max(75, value.length * 13);
            box(
              c,
              x - w / 2,
              ty - 14,
              w,
              28,
              13,
              value.startsWith("−") ? "#bb4934" : "#116655",
              "#fff5cb",
              2,
            );
            text(c, value, x, ty, 16, "white");
            c.restore();
          }
        }
      });
  if (choices.includes(pointedExit) && !drag) {
    const q = tiles[pointedExit],
      tx = Math.max(133, Math.min(w - 133, X(q.x)));
    const ty =
      Y(q.y) > h / 2 ? Y(q.y) - unit * 0.45 - 58 : Y(q.y) + unit * 0.45;
    box(c, tx - 130, ty, 260, 56, 11, "#12394ef7", "#ffda75", 1.5);
    text(c, signpost(me.pos, pointedExit), tx, ty + 16, 13, "white");
    text(c, "点击箭头选定方向", tx, ty + 38, 13, "#ffda75");
  }
  if (!ambient)
    showPreview(
      !drag && !overview && pointedExit == null && highlight,
      me,
      X,
      Y,
      w,
      h,
    );
  drawPayments(c, points, X, Y, ts);
  showSlip(ts);
  const overviewButton = document.querySelector('[data-cmd="overview"]');
  if (overviewButton.getAttribute("aria-pressed") !== String(overview)) {
    overviewButton.setAttribute("aria-pressed", String(overview));
    document.querySelector("#viewport").classList.toggle("overview", overview);
  }
  if (!watching && !mini.hidden && !ambient && miniDue(ts)) {
    const m = context(mini),
      mw = mini.clientWidth,
      mh = mini.clientHeight;
    const mx = (x) => ((x + 1.5) * mw) / width,
      my = (y) => ((y + 2.5) * mh) / height;
    track(m, mx, my, mw / width, true);
    for (const t of g.board) {
      const size = t.big ? 5 : Math.max(2, mw / width);
      if (
        g.policy?.district === t.d &&
        t.price &&
        (g.policy.type === "shop") === !!t.big
      ) {
        m.fillStyle = g.policy.pct > 0 ? "#ff943b" : "#4beaf5";
        m.fillRect(
          mx(t.plot.x) - size / 2 - 2,
          my(t.plot.y) - size / 2 - 2,
          size + 4,
          size + 4,
        );
      }
      m.fillStyle =
        visibleOwner(g, t) >= 0
          ? color(visibleOwner(g, t))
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
    for (const t of tiles)
      if (t.civic || t.office === "shop" || t.office === "bank") {
        box(m, mx(t.x) - 6, my(t.y) - 6, 12, 12, 3, "#ac3943");
        text(
          m,
          t.civic
            ? t.civic === "hospital"
              ? "医"
              : "警"
            : t.office === "shop"
              ? "商"
              : "银",
          mx(t.x),
          my(t.y),
          10,
          "white",
        );
      }
    if (park != null) {
      const t = tiles[park];
      ellipse(m, mx(t.x), my(t.y), 7, 7, "#077b72", "#fff3b5", 1);
      text(m, "章", mx(t.x), my(t.y), 10, "white");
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
      m.strokeStyle = color(i);
      m.beginPath();
      m.moveTo(x, y);
      m.lineTo(best.x + tw / 2, best.y + 7);
      m.stroke();
      box(m, best.x, best.y, tw, 14, 4, ink, color(i), 1.5);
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
        color(i),
        i === id ? "white" : ink,
        1,
      ),
    );
  }
  if (warping)
    for (const [i, t] of tiles.entries()) {
      const x = X(t.x),
        y = Y(t.y),
        s = Math.min(26, unit * 0.95);
      box(
        c,
        x - s / 2,
        y - s * 0.42,
        s,
        s * 0.84,
        4,
        "#183550",
        "#ffcd58",
        1.3,
      );
      text(c, i, x, y, Math.min(13, s * 0.48), "white");
    }
  if (watching) {
    tv.broadcast(map, w, h);
    ({ center, overview, unit } = outdoorCamera);
  }
  roomToggle.hidden = !showRoom || !!a;
  roomToggle.textContent = touring ? "回到室内" : "查看地图";
  inside = showRoom && !touring;
  if (inside) {
    card.hidden = true;
    interior(
      c,
      w,
      h,
      me,
      duringExit ? a.stay : stay,
      enabled("actors") ? ts : 0,
      duringExit ? (ts - a.start) / (a.outside - a.start) : 0,
    );
  }
  map.parentNode.classList.toggle("indoors", !!inside);
  const movingBefore = anyoneMoving();
  const landed = inMotion() && ts >= (a?.end ?? anim[id].end);
  for (const [who, step] of doors) if (ts >= step.end) doors.delete(who);
  if (ts >= serviceUntil && (!anim[id]?.route?.length || ts >= anim[id].at))
    dice.hidden = true;
  for (const a of anim) if (a?.route?.length && ts >= a.end) a.route = [];
  for (const [k, e] of changes)
    if ((ts - e.at) * motion.speed >= 1450) changes.delete(k);
  for (const [k, e] of expressions)
    if ((ts - e.at) * motion.speed >= 1150) expressions.delete(k);
  if (
    returned ||
    (workShot && ts < workShot.at + workShot.duration + 1000) ||
    ts < serviceUntil ||
    landed ||
    doors.size ||
    sweepRuns.length ||
    transfers.length ||
    ghosts.length ||
    ticket ||
    changes.size ||
    expressions.size ||
    anim.some((a) => a?.route?.length)
  )
    frame = requestAnimationFrame(draw);
  else if (
    !overview &&
    ((enabled("items") && g.boxes.length) ||
      enabled("water") ||
      enabled("actors") ||
      (enabled("guides") && choices.length)) &&
    !document.hidden &&
    !document.querySelector("#dialog").open
  )
    idleTimer = setTimeout(
      () => {
        frame = requestAnimationFrame(() => draw(true));
      },
      choices.length && enabled("guides") ? 60 : 130,
    );

  if (movingBefore && !anyoneMoving())
    map.dispatchEvent(new Event("allArrived"));
  if (landed) map.dispatchEvent(new Event("arrived"));
}
let workShot = null;
export function showWork(site, renovated = false) {
  if (!g || g.sale || (site == null && !workShot)) return 0;
  const t = g.board[site];
  const duration = quiet() ? 0 : 550 / motion.speed;
  workShot = { site, from: { ...center }, at: performance.now(), duration };
  focusId = id;
  overview = false;
  touring = false;
  hover = -1;
  if (t && enabled("building") && !renovated)
    changes.set(site, {
      at: workShot.at + duration,
      build: true,
      special: true,
    });
  draw();
  return duration + (quiet() ? 0 : 1050 / motion.speed);
}
let savedCamera = null;
export function updateMap(newGame, me, reset) {
  if (reset || newGame.sale) workShot = null;
  if (reset) {
    savedCamera = null;
    tv.hide();
  }
  if (reset || newGame.players[me].ready || newGame.sale || newGame.over)
    warping = false;
  loadMap(newGame);
  trackSweeps(newGame, me, reset);
  g = newGame;
  id = me;
  if (reset) {
    actorPoints.length = 0;
    savedMode = null;
    infoMode = 1;
    document.querySelector("#labels b").textContent = "精简地图";
    document.querySelector("#labels").setAttribute("aria-pressed", "false");
    drag = null;
    hover = -1;
    focusId = id;
    overview = false;
    anim = [];
    zoom = 1.03;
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
      const reduced = quiet();
      const at =
        performance.now() +
        (local ? (reduced ? 260 : spinTime / motion.speed) : 0);

      if (local) showDice(p);
      anim[p.id] = {
        ...walk([p.segmentStart, ...p.route], at, reduced),
        remaining: p.remaining,
        round: g.round,

        pos: p.pos,
      };
    }
  }
  syncDoors(reset);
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
  captureLots(reset);
  collectPayments(reset);
  collectPickups(reset);
  if (lastRound !== g.round && lastStay.get(id)) touring = false;
  if (lastRound !== g.round || inMotion() || reset) {
    hover = -1;
    pointedExit = null;
  }
  lastRound = g.round;
  draw();
}
let warping = false;
document.addEventListener("keydown", (e) => {
  if (warping && e.key === "Escape") {
    warping = false;
    camera("focus");
  }
});
export function refreshMap() {
  draw();
}
export function camera(cmd, n) {
  if (cmd === "warp") {
    warping = true;
    overview = true;
    focusId = null;
    draw();
    return;
  }
  if (cmd === "overview" || (cmd === "focus" && n != null && n !== id))
    touring = true;
  if (cmd === "focus") warping = false;
  if (g.sale) return;
  if (cmd === "labels") {
    savedMode = null;
    setLayer([2, 0, 1][infoMode]);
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
  if (
    warping ||
    overview ||
    inMotion() ||
    g.over ||
    g.sale ||
    p.ready ||
    p.remaining ||
    p.rentDue ||
    resting(g, p)
  )
    return [];
  const choices = exits(p);
  return choices.length > 1 ? choices : [];
}
// Only the arrow itself selects the route. The rest of the tile remains inspectable.
function arrowHit(e) {
  const b = map.getBoundingClientRect();
  const x = (e.clientX - b.left - b.width / 2) / unit + center.x;
  const y = (e.clientY - b.top - b.height / 2) / unit + center.y;
  const radius =
    e.pointerType === "touch"
      ? Math.min(0.45, Math.max(0.29, 23 / unit))
      : 0.29;
  return (
    availableExits().find(
      (i) => Math.hypot(x - tiles[i].x, y - tiles[i].y) <= radius,
    ) ?? null
  );
}
// A sweep is a server receipt. Ghosts are paint only and never enter the hit list.
let sweepSeq = 0,
  sweepRuns = [];
function trackSweeps(state, me, reset) {
  if (reset) {
    sweepSeq = state.sweepSeq || 0;
    sweepRuns = [];
  }
  for (const run of state.sweeps || []) {
    if (run.seq <= sweepSeq) continue;
    sweepSeq = run.seq;
    if (!enabled("items") || (run.who !== me && !motion.others)) continue;
    itemImage("sweeper");
    for (const { trap, drop } of run.steps) {
      if (trap) itemImage(trap);
      if (drop) itemImage(drop.card || "gift");
    }
    sweepRuns.push({ ...run, at: performance.now(), ms: 195 / motion.speed });
  }
}
function drawSweeps(c, X, Y, ts) {
  sweepRuns = sweepRuns.filter(
    (run) => ts - run.at < run.ms * (run.steps.length + 2),
  );
  for (const run of sweepRuns) {
    const f = (ts - run.at) / run.ms;
    const draw = (key, pt, x, y, size, angle = 0, alpha = 1) => {
      const img = itemImage(key);
      if (!img.naturalWidth) return;
      c.save();
      c.globalAlpha = alpha;
      c.translate(X(pt.x) + (unit * x) / 100, Y(pt.y) + (unit * y) / 100);
      c.rotate(angle);
      const side = (size * unit) / 100;
      c.drawImage(img, -side / 2, -side / 2, side, side);
      c.restore();
    };
    run.steps.forEach(({ pos, trap, drop }, i) => {
      const t = Math.max(0, (f - i - 1) / 2);
      if (t >= 1 || (!trap && !drop)) return;
      const pt = tiles[pos],
        marker = hasRoadMark(pt),
        arrow = availableExits().includes(pos);
      function kick(key, { x, y, size }, sign) {
        draw(
          key,
          pt,
          x + sign * t * 98,
          y - 130 * t * (1.8 - t),
          size * (1 + 0.45 * t),
          sign * t * 5,
          1 - t,
        );
      }
      if (trap) kick(trap, trapPlace(marker, drop, arrow), 1);
      if (drop)
        kick(
          drop.card || "gift",
          dropPlace(
            { traps: { [pos]: trap }, board: g.board },
            pos,
            marker,
            arrow,
          ),
          -1,
        );
    });
    const i = Math.floor(f);
    if (i < run.steps.length) {
      const a = i ? run.steps[i - 1].pos : run.start,
        b = run.steps[i].pos;
      draw(
        "sweeper",
        roadPoint(a, b, f - i),
        0,
        -14 - 12 * Math.sin(Math.PI * (f - i)),
        76,
        0.19 * Math.sin(2 * Math.PI * f),
      );
    }
  }
}
function hasRoadMark(t) {
  return (
    !!t.civic ||
    (!t.office &&
      ["park", "school", "charge", "plaza", "fate", "start"].includes(t.base))
  );
}
function hit(e, road = true) {
  const b = map.getBoundingClientRect(),
    x = (e.clientX - b.left - b.width / 2) / unit + center.x,
    y = (e.clientY - b.top - b.height / 2) / unit + center.y;
  if (!road && !overview) {
    const exits = availableExits();
    const touches = (i, trap) => {
      const t = tiles[i],
        arrow = exits.includes(i);
      const marker = hasRoadMark(t);
      const a = trap
        ? trapPlace(marker, g.boxes.includes(i), arrow)
        : dropPlace(g, i, marker, arrow);
      return (
        Math.hypot((x - t.x) * 100 - a.x, (y - t.y) * 100 - a.y) < a.size * 0.48
      );
    };
    for (const i of Object.keys(g.traps).map(Number))
      if (touches(i, true)) return 3000 + i;
    for (const i of g.boxes) if (touches(i, false)) return 2000 + i;
  }
  const lot = tiles.findIndex(
    (t) =>
      t.plot &&
      Math.abs(t.plot.x - x) <= t.plot.w / 2 &&
      Math.abs(t.plot.y - y) <= t.plot.h / 2,
  );
  if (lot >= 0) return lot;
  for (const [i, gate] of gates)
    if (Math.abs(x - gate.x) < gate.w / 2 && Math.abs(y - gate.y) < gate.h / 2)
      return (tiles[i].office || tiles[i].civic) && !overview ? 1000 + i : i;
  if (!road) return -1;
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

function setLayer(mode) {
  infoMode = mode;
  const b = document.querySelector("#labels");
  b.setAttribute("aria-pressed", String(mode !== 1));
  b.querySelector("b").textContent = ["租金地图", "精简地图", "资产地图"][mode];
  draw();
}
function releaseLayer() {
  if (savedMode === null) return;
  const mode = savedMode;
  savedMode = null;
  setLayer(mode);
}
document.addEventListener("keydown", (e) => {
  if (
    e.key !== "Tab" ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    e.target.closest("input,select,textarea,dialog,[popover]") ||
    document.querySelector("dialog[open]") ||
    g?.sale
  )
    return;
  e.preventDefault();
  if (!e.repeat && savedMode === null) {
    savedMode = infoMode;
    setLayer(0);
  }
});
document.addEventListener("keyup", (e) => {
  if (e.key === "Tab") releaseLayer();
});
window.addEventListener("blur", releaseLayer);

const card = document.querySelector("#mapCard");
let waitingFor = null,
  showAfter = 0,
  delay,
  markup = "";
function showPreview(t, p, X, Y, w, h) {
  if (!t || inMotion() || document.querySelector("dialog[open]")) {
    card.hidden = true;
    waitingFor = null;
    clearTimeout(delay);
    return;
  }
  if (hover !== waitingFor) {
    waitingFor = hover;
    showAfter = performance.now() + 180;
    card.hidden = true;
  }
  if (performance.now() < showAfter) {
    clearTimeout(delay);
    delay = setTimeout(
      () => draw(),
      Math.ceil(showAfter - performance.now()) + 1,
    );
    return;
  }
  const content = t.drop
    ? dropHint(g, t.parcel, t.trap)
    : quickCard(g, t, p) + "<footer>左键查看完整详情　›</footer>";
  if (content !== markup) {
    markup = content;
    card.innerHTML = content;
    card.querySelectorAll("canvas").forEach(drawArt);
  }
  card.hidden = false;
  const a = t.drop ? tiles[t.parcel] : t.plot || gates.get(t.parcel) || t,
    x = X(a.x),
    y = Y(a.y),
    dx = (a.w || 0.8) * unit * 0.5 + 12,
    dy = (a.h || 0.8) * unit * 0.5 + 12;
  const cw = card.offsetWidth,
    ch = card.offsetHeight;
  // Place the card alongside its building, avoiding open sheets and floating controls.
  const obstacles = [
    ...document.querySelectorAll(
      ".sheet:not([hidden]),#wallet,#bar,#mode,#menuKey,#camera,#rail,.turnBar",
    ),
  ].map((e) => e.getBoundingClientRect());
  const candidates = [
    [x + dx, y - ch / 2],
    [x - dx - cw, y - ch / 2],
    [x - cw / 2, y + dy],
    [x - cw / 2, y - dy - ch],
  ];
  let best = Infinity;
  for (const [cx, cy] of candidates) {
    const left = Math.max(8, Math.min(w - cw - 8, cx)),
      top = Math.max(8, Math.min(h - ch - 8, cy));
    let cost = (Math.abs(cx - left) + Math.abs(cy - top)) * 3;
    for (const r of obstacles) {
      cost +=
        Math.max(0, Math.min(left + cw, r.right) - Math.max(left, r.left)) *
        Math.max(0, Math.min(top + ch, r.bottom) - Math.max(top, r.top));
    }
    if (cost < best) {
      best = cost;
      card.style.left = left + "px";
      card.style.top = top + "px";
    }
    if (!cost) break;
  }
}
map.onwheel = (e) => {
  e.preventDefault();
  camera("zoom", e.deltaY < 0 ? 0.1 : -0.1);
};
// Pinching cancels the tap for both fingers, even when the last one lifts
// over a junction arrow. Keep the world point under the midpoint stable.
const fingers = new Map();
let pinch;
function span() {
  const [a, b] = fingers.values();
  const rect = map.getBoundingClientRect();
  return {
    x: (a.clientX + b.clientX - rect.left - rect.right) / 2,
    y: (a.clientY + b.clientY - rect.top - rect.bottom) / 2,
    distance: Math.max(
      12,
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    ),
  };
}
function releaseFinger(e) {
  fingers.delete(e.pointerId);
  if (fingers.size < 2) pinch = null;
}
map.onpointerdown = (e) => {
  if (e.pointerType === "touch" && !g.sale) {
    fingers.set(e.pointerId, e);
    if (fingers.size > 1) {
      map.setPointerCapture(e.pointerId);
      pinch = null;
      drag = null;
      if (fingers.size !== 2 || overview || workShot) return;
      const { x, y, distance } = span();
      pinch = {
        x: center.x + x / unit,
        y: center.y + y / unit,
        distance,
        zoom,
        unit,
      };
      return;
    }
  }
  if (!e.isPrimary) {
    drag = null;
    return;
  }
  if (e.button !== 0) return;
  card.hidden = true;
  waitingFor = null;
  if (g.sale) return;
  map.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, c: center };
};
map.onpointermove = (e) => {
  if (fingers.has(e.pointerId)) {
    fingers.set(e.pointerId, e);
    if (pinch && !g.sale && !workShot && !overview) {
      const { x, y, distance } = span();
      zoom = Math.max(
        0.63,
        Math.min(1.7, (pinch.zoom * distance) / pinch.distance),
      );
      const next = (pinch.unit * zoom) / pinch.zoom;
      focusId = null;
      center = {
        x: Math.max(0, Math.min(world.width, pinch.x - x / next)),
        y: Math.max(0, Math.min(world.height, pinch.y - y / next)),
      };
      draw();
      return;
    }
  }
  if (!drag) {
    if (e.pointerType === "touch") return;
    const exit = arrowHit(e);
    const i = exit == null && !overview && !inMotion() ? hit(e, false) : -1;
    map.style.cursor =
      i >= 0 || exit != null || (overview && hit(e) >= 0) ? "pointer" : "";
    if (i !== hover || pointedExit !== exit) {
      pointedExit = exit;
      hover = i;
      draw();
    }
    return;
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > (e.pointerType === "touch" ? 9 : 4)) {
    if (overview) {
      drag.moved = true;
      return;
    }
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
map.onpointercancel = (e) => {
  releaseFinger(e);
  drag = null;
};
map.onlostpointercapture = releaseFinger;
map.onpointerup = (e) => {
  releaseFinger(e);
  if (e.button !== 0 || !drag) return;
  if (g.sale) return;
  if (!drag.moved && dismissOnMap()) {
    drag = null;
    return;
  }
  if (warping && !drag.moved) {
    const r = map.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / unit + center.x,
      y = (e.clientY - r.top - r.height / 2) / unit + center.y;
    const pos = tiles.findIndex((t) => Math.hypot(t.x - x, t.y - y) <= 0.5);
    drag = null;
    if (pos >= 0) {
      warping = false;
      map.dispatchEvent(new CustomEvent("warpTo", { detail: pos }));
    }
    return;
  }
  const item = hit(e, false);
  const i = item >= 2000 ? item : hit(e);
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
document.querySelector("#dialog").addEventListener("close", () => draw());
document.addEventListener("baymotion", () => {
  if (quiet()) {
    changes.clear();
    expressions.clear();
  }
  draw();
});
document.addEventListener("visibilitychange", draw);
new ResizeObserver(draw).observe(map);
// Android Chrome can swallow the first synthetic click just after a pan.
// Handle touch releases on the camera buttons, leaving mouse and keyboard alone.
const cameraPanel = document.querySelector("#camera");
cameraPanel.addEventListener(
  "touchend",
  (e) => {
    const b = e.target.closest("button");
    if (
      !b ||
      e.touches.length ||
      e.changedTouches.length !== 1 ||
      !e.cancelable
    )
      return;
    e.preventDefault();
    const pt = e.changedTouches[0];
    if (b.contains(document.elementFromPoint(pt.clientX, pt.clientY)))
      b.click();
  },
  { passive: false },
);
