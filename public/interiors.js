import { roomScale } from "./television.js";
import { pawn } from "./neighborhood.js";
import { facilities } from "./stays.js";

// Keep the stage still while the role idles, so furniture is only painted once.
const cache = new Map();
function backdrop(type) {
  if (cache.has(type)) return cache.get(type);
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1100;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.lineCap = c.lineJoin = "round";
  const ink = "#14314c",
    ivory = "#fff6d8",
    hotel = type === "hotel",
    police = type === "police",
    accent = hotel ? "#ef7958" : police ? "#3279bb" : "#27b3a1",
    tint = hotel ? "#ffdf9c" : police ? "#9bb8cd" : "#b7ecdf";
  function rect(x, y, w, h, color, r = 6, b = 4) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
    if (b) {
      c.strokeStyle = ink;
      c.lineWidth = b;
      c.stroke();
    }
  }
  function line(x, y, a, b, color = ink, width = 4) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function dot(x, y, r, color) {
    rect(x - r, y - r, 2 * r, 2 * r, color, r, 0);
  }
  function label(str, x, y, s, color = ivory) {
    c.fillStyle = color;
    c.font = "900 " + s + "px sans-serif";
    c.textAlign = "center";
    c.fillText(str, x, y);
  }
  rect(0, 0, 900, 560, tint, 0, 0);
  for (let x = 0; x < 900; x += 34) rect(x, 0, 13, 300, "#ffffff25", 0, 0);
  rect(0, 260, 900, 300, hotel ? "#c68964" : "#80b1bd", 0, 0);
  for (let y = 260; y < 560; y += 47) line(0, y, 900, y, "#14314c26", 3);
  for (let x = -400; x < 1400; x += 88)
    line(x, 260, x + (x - 450) * 0.56, 560, "#14314c33", 3);
  rect(-5, 242, 920, 25, accent, 0);
  // Deep window sill and the same harbour visible from all three buildings.
  rect(121, 52, 245, 154, ivory, 10);
  rect(132, 62, 223, 130, "#8ee4ff", 6, 3);
  dot(294, 96, 22, "#fff4a0");
  for (const [x, y] of [
    [177, 91],
    [234, 107],
    [314, 126],
  ]) {
    dot(x, y, 10, "white");
    rect(x - 18, y, 39, 7, "white", 6, 0);
  }
  rect(134, 140, 219, 50, "#27b7c9", 0, 0);
  for (let j = 0; j < 6; j++)
    line(
      140 + 35 * j,
      153 + (j % 2) * 17,
      155 + 35 * j,
      153 + (j % 2) * 17,
      "#ccfbfa",
      3,
    );
  line(201, 133, 201, 168);
  line(197, 143, 181, 158, ivory, 7);
  line(177, 168, 217, 168, "#da5940", 8);
  line(243, 64, 243, 190);
  rect(109, 193, 268, 15, ivory);
  if (police)
    for (let x = 142; x <= 344; x += 24) rect(x, 55, 6, 144, "#638399", 2, 2);
  else
    for (const x of [107, 324]) {
      rect(x, 45, 56, 151, accent, 13);
      line(x + 16, 59, x + 16, 181, "#fff6d973", 6);
      rect(x - 3, 124, 62, 14, ivory);
    }
  // Door
  rect(592, 48, 164, 223, ink, 10);
  rect(600, 56, 148, 204, police ? "#48779b" : "#b27551", 5, 2);
  rect(614, 72, 120, 76, "#bde9ef");
  rect(616, 160, 116, 87, police ? "#396081" : "#9f5c43");
  if (police)
    for (let j = 0; j < 5; j++) line(626 + 24 * j, 73, 626 + 24 * j, 146);
  dot(721, 185, 11, ink);
  dot(721, 185, 7, "#ffcb53");
  rect(621, 22, 109, 38, ink);
  label("出 口", 676, 49, 20);
  rect(596, 270, 159, 30, accent, 8);
  line(618, 285, 733, 285, ivory, 3);
  // The TV occupies the centre of the wall. Keep the clock by the door.
  c.save();
  c.translate(360, -15);
  dot(464, 140, 43, ink);
  dot(464, 140, 38, ivory);
  line(464, 141, 464, 115);
  line(464, 141, 483, 148);
  for (let i = 0; i < 12; i++)
    dot(
      464 + 31 * Math.sin((i * Math.PI) / 6),
      140 + 31 * Math.cos((i * Math.PI) / 6),
      2,
      ink,
    );
  c.restore();
  if (police) {
    rect(110, 242, 264, 60, "#b97c56");
    rect(110, 328, 21, 55, ink);
    rect(337, 328, 21, 55, ink);
    for (let j = 0; j < 3; j++) rect(95, 292 + j * 18, 293, 18, "#d49a6f", 3);
    rect(689, 343, 210, 107, "#4a6c88");
    rect(675, 328, 240, 24, ivory);
    rect(743, 369, 115, 42, ink);
    label("值班台", 801, 397, 20);
    rect(746, 255, 98, 58, "#538ea6");
    rect(784, 313, 18, 14, ink);
    rect(703, 304, 30, 23, ivory);
  } else {
    rect(86, 235, 228, 123, hotel ? "#854936" : "#719fa6", 19);
    rect(100, 278, 240, 80, ivory, 19);
    rect(130, 262, 118, 49, "white", 16);
    rect(107, 328, 275, 80, "#865040", 14);
    rect(101, 318, 284, 76, "#fff9ea", 17);
    rect(128, 300, 242, 83, accent, 18);
    rect(125, 299, 240, 25, ivory, 13);
    for (let i = 0; i < 3; i++)
      line(164 + i * 77, 333, 167 + i * 77, 366, "#ffffff63", 5);
    if (hotel) {
      rect(725, 331, 104, 51, ink);
      rect(750, 312, 53, 75, ink);
      rect(707, 352, 137, 105, "#fdb246", 18);
      for (const x of [734, 801]) rect(x, 350, 14, 109, "#904633", 3);
      rect(375, 278, 67, 55, "#d78959");
      rect(370, 272, 77, 12, ivory);
      line(409, 214, 409, 270, ink, 7);
      rect(381, 209, 56, 44, "#ffc54e", 12);
      dot(408, 295, 5, ivory);
    } else {
      rect(702, 322, 132, 92, ivory);
      rect(695, 311, 146, 16, accent);
      rect(722, 231, 86, 77, "#214d64");
      line(733, 267, 748, 267, "#7fefa0", 3);
      line(748, 267, 755, 250, "#7fefa0", 3);
      line(755, 250, 769, 286, "#7fefa0", 3);
      line(769, 286, 777, 267, "#7fefa0", 3);
      line(777, 267, 795, 267, "#7fefa0", 3);
      rect(750, 340, 32, 52, "#ec6353", 1, 0);
      rect(740, 351, 52, 30, "#ec6353", 1, 0);
      line(394, 322, 394, 211);
      line(394, 211, 427, 211);
      rect(406, 215, 35, 52, "#f2ffff");
      rect(410, 241, 27, 19, "#6ccedc", 3, 0);
    }
  }
  c.beginPath();
  c.ellipse(510, 410, 128, 51, 0, 0, Math.PI * 2);
  c.fillStyle = accent;
  c.fill();
  c.strokeStyle = ivory;
  c.lineWidth = 5;
  c.stroke();
  cache.set(type, canvas);
  return canvas;
}
export function interior(c, w, h, p, stay, ts, leaving = 0) {
  const s = roomScale(w, h);
  c.fillStyle = "#16324a";
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate((w - s * 900) / 2, (h - s * 550) / 2);
  c.scale(s, s);
  const room = backdrop(stay.type);
  const extra = (h / s - 550) / 2;
  if (extra > 0 && w <= 960) {
    // Continue the wallpaper and floor beyond the original wide stage.
    c.drawImage(room, 0, 0, 1800, 2, 0, -extra, 900, extra + 1);
    c.fillStyle = stay.type === "hotel" ? "#c68964" : "#80b1bd";
    c.fillRect(0, 549, 900, extra + 2);
    c.beginPath();
    for (let y = 260 + 7 * 47; y < 550 + extra; y += 47) {
      c.moveTo(0, y);
      c.lineTo(900, y);
    }
    for (let x = -400; x < 1400; x += 88) {
      const slope = ((x - 450) * 0.56) / 300;
      c.moveTo(x + 290 * slope, 550);
      c.lineTo(x + (290 + extra) * slope, 550 + extra);
    }
    c.lineWidth = 3;
    c.strokeStyle = "#14314c26";
    c.stroke();
  }
  c.drawImage(room, 0, 0, 900, 550);
  pawn(
    c,
    p,
    510 + leaving * 159,
    406 - leaving * 124,
    148 - leaving * 26,
    false,
    { moving: leaving > 0, dir: "up", frame: Math.floor(ts / 92) % 6 },
    ts,
    "idle",
    false,
    0,
    false,
  );
  const title = facilities[stay.type]?.name || "海景大酒店";
  c.fillStyle = "#123650";
  c.beginPath();
  c.roundRect(263, 472, 438, 51, 20);
  c.fill();
  c.textAlign = "center";
  c.font = "bold 21px sans-serif";
  c.fillStyle = "#fff2bd";
  c.fillText(title + "　·　第 " + stay.until + " 天恢复移动", 482, 505);
  c.restore();
}
