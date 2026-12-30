// Transparent 96-unit drawings. Map sprites are cached at 2×, including boats.
const ink = "#142f4a",
  ivory = "#fffae7",
  gold = "#ffbf28",
  red = "#ff5943",
  aqua = "#72f3ff";
const drawings = {
  start: flag,
  park,
  plaza: fountain,
  fate: chance,
  roadblock,
  mine,
  boat0: (p) => sloop(p, red, "#c92e50"),
  boat1: (p) => sloop(p, "#1ccaaa", "#0c85a5"),
  boat2: (p) => sloop(p, "#ffba19", "#f1642e"),
};
export function drawStreet(canvas, key) {
  if (!Object.hasOwn(drawings, key)) return false;
  canvas.width = canvas.height = 192;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.lineCap = "round";
  function paint(shape, fill, edge = ink, width = 4) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(shape);
    }
    if (edge) {
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke(shape);
    }
  }
  function path(d, ...style) {
    paint(new Path2D(d), ...style);
  }
  function dot(x, y, r, ...style) {
    const shape = new Path2D();
    shape.arc(x, y, r, 0, 2 * Math.PI);
    paint(shape, ...style);
  }
  function box(x, y, w, h, r, ...style) {
    const shape = new Path2D();
    shape.roundRect(x, y, w, h, r);
    paint(shape, ...style);
  }
  drawings[key]({ path, dot, box, c });
  return true;
}

function flag({ path, box, dot }) {
  path("M19 73H45L55 83Q59 89 48 89H13Q6 89 12 81Z", "#245473");
  box(17, 73, 30, 8, 4, gold);
  path("M29 74V10", null, ink, 10);
  path("M28 72V12", null, ivory, 4);
  path(
    "M32 14Q45 3 61 13Q74 21 89 11L83 34L89 55Q73 65 56 56Q44 49 32 58Z",
    red,
  );
  path(
    "M34 44Q46 35 61 44Q72 51 84 44L87 54Q72 62 57 54Q44 47 34 55Z",
    "#cd2446",
    null,
  );
  path("M37 18Q45 12 52 15", null, "#ffab74", 4);
  path(
    "M61 19L65 29L76 30L67 37L69 47L60 42L50 47L52 37L44 30L55 29Z",
    ivory,
    null,
  );
  dot(29, 10, 6, gold);
  dot(27, 8, 2, ivory, null);
}
function park({ path, box, dot }) {
  path(
    "M8 80Q13 69 26 73L51 70Q60 63 71 70Q87 69 91 84L83 87H13Q6 86 8 80Z",
    "#78ce4a",
  );
  box(27, 43, 12, 36, 4, "#db8d44");
  path(
    "M32 60Q16 70 8 57Q0 43 12 34Q9 14 28 14Q47-2 57 20Q72 24 66 41Q75 61 51 62Q41 66 32 60Z",
    "#189368",
  );
  path(
    "M31 50Q13 60 9 42L16 35Q13 17 30 17Q46 3 55 23Q66 25 63 39Q58 48 49 46Q38 55 31 50Z",
    "#81d839",
    null,
  );
  path("M20 30Q22 22 31 22L36 18", null, "#e2ff81", 6);
  dot(43, 35, 5, "#ffe373", null);
  for (const x of [51, 78]) path("M" + x + " 67v14", null, ink, 6);
  box(43, 51, 43, 14, 4, "#ff9335");
  box(41, 67, 48, 9, 4, "#ffc041");
  path("M48 55H80", null, "#ffdc84", 3);
  dot(17, 78, 4, ivory, null);
  dot(23, 74, 3, gold, null);
}
function fountain({ path, dot }) {
  path("M7 64Q41 43 89 64L86 77C77 94 18 94 10 77Z", "#79b1dc");
  path("M7 64C9 46 87 46 89 64C89 85 7 85 7 64Z", aqua);
  path("M15 65C19 54 77 54 81 65C77 75 20 75 15 65Z", "#259ade", null);
  path("M37 47L32 65Q48 74 64 65L59 47Z", "#bed8ec");
  path("M43 51L40 64", null, ivory, 5);
  path("M23 36Q48 26 73 36Q70 54 48 54Q26 54 23 36Z", ivory);
  path("M26 37Q48 31 70 37Q66 43 48 43Q30 43 26 37Z", "#28b7e9", null);
  for (const [d, w] of [
    ["M48 35V9", 8],
    ["M40 33Q25 7 13 30M56 33Q71 7 83 30", 6],
    ["M36 39Q24 45 24 61M60 39Q72 45 72 61", 5],
  ]) {
    path(d, null, ink, w + 5);
    path(d, null, aqua, w);
  }
  dot(48, 12, 7, ivory, ink, 3);
  dot(48, 13, 4, aqua, null);
  for (const x of [12, 84]) dot(x, 40, 4, aqua, ink, 3);
}
function chance({ c, path, box, dot }) {
  c.translate(48, 48);
  c.rotate(-0.24);
  box(-30, -38, 55, 72, 8, "#ff753e");
  c.rotate(0.38);
  box(-25, -36, 55, 72, 8, "#ffe569");
  box(-20, -31, 45, 61, 5, "#713bc5", "#bf6425", 2);
  path("M-19-6V-25Q-19-30-14-30H19Q23-30 24-27L-19 10Z", "#ac6af2", null);
  path("M-9-11C-9-26 19-24 14-9C12-3 2-4 2 5", null, ink, 14);
  path("M-9-11C-9-26 19-24 14-9C12-3 2-4 2 5", null, ivory, 8);
  dot(2, 18, 6, ivory, ink, 3);
  c.rotate(-0.14);
  path("M37-41L40-34L47-31L40-28L37-21L34-28L27-31L34-34Z", gold, ink, 2);
}
function roadblock({ path, box, dot }) {
  for (const x of [21, 75]) {
    box(x - 5, 26, 10, 58, 4, "#abc4d6");
    box(x - 13, 78, 26, 8, 3, "#7891a9");
    box(x - 8, 10, 16, 22, 8, "#ff6335");
    dot(x - 2, 17, 3, "#ffe891", null);
  }
  box(5, 29, 86, 36, 5, ivory);
  for (const x of [8, 34, 60]) {
    path("M" + x + " 62l13 -30h14l-13 30Z", red, null);
  }
  path("M9 59H87", null, "#98433a61", 6);
  for (const x of [15, 81]) dot(x, 46, 3, ink, null);
}
function mine({ path, dot }) {
  path("M5 49Q48 26 91 49V70C84 90 12 90 5 70Z", ink);
  path("M5 49L14 34C22 19 74 19 82 34L91 49C88 71 8 71 5 49Z", "#697fa1");
  path("M15 37C15 11 81 11 81 37V43C79 62 17 62 15 43Z", "#b71742");
  path("M15 36C15 12 81 12 81 36C81 55 15 55 15 36Z", red);
  path("M26 32Q33 26 46 26", null, ivory, 5);
  for (const [x, y] of [
    [11, 61],
    [27, 67],
    [44, 69],
    [61, 67],
    [77, 61],
  ])
    path("M" + x + " " + y + "l8 1-5 10-8-1Z", gold, null);
  path("M9 14L17 21M48 5V12M87 14L79 21", null, red, 5);
}
function sloop({ path, dot, box }, cloth, shade) {
  path("M12 88H82", null, "#a4ebf6", 3);
  path("M47 73V6", null, ink, 4);
  path("M46 5L23 10L46 15Z", cloth, ink, 2);
  path("M51 14Q78 37 84 60L51 63Q59 39 51 14Z", ivory, ink, 3);
  path("M56 37Q66 42 76 45L80 53Q67 51 56 46Z", cloth, null);
  path("M43 18Q15 34 10 62L43 62Q36 38 43 18Z", cloth, ink, 3);
  path("M40 22Q27 38 25 61L42 61Q35 37 40 22Z", shade, null);
  path("M15 51Q25 48 39 49L40 55Q24 54 13 58Z", ivory, null);
  box(31, 61, 29, 12, 4, "#e6f7fd", ink, 3);
  box(48, 64, 7, 6, 2, "#1961a2", null);
  path("M7 66Q49 73 90 65Q82 85 68 86L24 85Q13 82 7 66Z", "#24538d", ink, 3);
  path("M10 68Q49 75 87 67L82 74Q41 80 13 74Z", gold, null);
  for (const x of [28, 39, 50]) dot(x, 80, 2, ivory, null);
  path(
    "M8 83Q13 80 17 85Q22 89 27 86M68 86Q74 88 78 84Q82 81 88 84",
    null,
    "#d9fcff",
    3,
  );
}

// A serviced site has a paved forecourt, a building or garden and a fixed sign.
// The separate path joins it to the stop. Portable items stay on the roadway.
const grounds = new Map();
export function venue(kind, city = "晴港") {
  const key = kind === "school" ? city + kind : kind;
  if (grounds.has(key)) return grounds.get(key);
  const site = document.createElement("canvas");
  site.width = 360;
  site.height = 300;
  const c = site.getContext("2d");
  c.scale(3, 3);
  c.lineJoin = "round";
  c.lineCap = "round";
  const [title, trim, ground] = {
    start: ["起点", "#bf422f", "#ffcb68"],
    park: ["公园", "#086447", "#90d451"],
    school: [city + "夜校", "#24467c", "#94cc64"],
    charge: ["充电站", "#08616e", "#71dbc9"],
    plaza: ["广场", "#135b87", "#8ddce4"],
    fate: ["命运", "#60329c", "#bea2ff"],
  }[kind];
  function shape(p, fill, line = ink, w = 2.2) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) {
      c.lineWidth = w;
      c.strokeStyle = line;
      c.stroke(p);
    }
  }
  function rect(x, y, w, h, r, ...style) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    shape(p, ...style);
  }
  function path(d, ...style) {
    shape(new Path2D(d), ...style);
  }
  function ball(x, y, r, ...style) {
    const p = new Path2D();
    p.arc(x, y, r, 0, Math.PI * 2);
    shape(p, ...style);
  }
  // Stepped masonry and an inset walkway.
  rect(2, 36, 116, 60, 16, trim);
  rect(2, 31, 116, 59, 16, ivory);
  rect(7, 36, 106, 49, 12, ground, trim, 1.4);
  path("M50 85L55 58H65L70 85Z", "#ffe4a7", null);
  for (const x of [12, 83]) {
    rect(x, 68, 25, 10, 4, "#318457", ink, 1.7);
    rect(x, 67, 25, 6, 3, "#77cb45", null);
    for (let i = 0; i < 3; i++)
      ball(x + 5 + i * 7, 70, 1.9, i === 1 ? "#ff7460" : ivory, null);
  }
  if (kind === "school") {
    rect(15, 32, 90, 34, 4, "#ffe7ac");
    path("M10 36L19 21H101L110 36Z", "#347bca");
    for (const x of [21, 33, 79, 91]) rect(x, 43, 8, 14, 1, "#52c8fa");
    rect(46, 26, 28, 42, 2, ivory);
    path("M39 29L60 8L81 29Z", "#f76745");
    ball(60, 33, 10, ivory);
    path("M60 27V33L65 36", null, trim, 2.5);
    rect(52, 49, 16, 19, 3, "#a35332");
    path("M60 50V67", null, ink, 2);
    rect(44, 66, 32, 5, 2, "#abc0de");
  } else if (kind === "charge") {
    rect(15, 19, 90, 46, 7, "#18888c");
    rect(21, 28, 78, 33, 3, "#124966");
    for (const x of [27, 74]) {
      rect(x, 32, 19, 34, 4, ivory);
      rect(x + 3, 36, 13, 9, 2, "#27e0b4");
      rect(x + 4, 50, 10, 12, 2, "#218298");
      path("M" + (x + 19) + " 42q9 -1 8 8v8q0 8 -6 4v-10", null, ink, 3);
    }
    path("M5 21L16 7H104L115 21V29H5Z", trim);
    path("M5 21L16 7H104L115 21Z", "#28daba");
    rect(9, 22, 102, 5, 1, "#ffdc52", null);
    ball(60, 21, 18, ivory);
    ball(60, 21, 15, trim, null);
    path("M61 8L49 24H58L57 34L71 17H62L66 8Z", gold, null);
  } else if (kind === "park" || kind === "plaza") {
    for (const x of [17, 103]) {
      rect(x - 2, 43, 4, 21, 2, "#99542f");
      if (kind === "park") {
        path("M" + (x - 12) + " 53l5-11h-3l10-22 10 22h-3l5 11z", "#149271");
        path("M" + (x - 7) + " 41l7-17 4 10Z", "#adf249", null);
      } else {
        rect(x - 4, 33, 8, 15, 3, "#fff38e");
        rect(x - 6, 31, 12, 4, 2, trim);
        ball(x, 28, 3, gold);
      }
    }
    const object = document.createElement("canvas");
    drawStreet(object, kind);
    c.drawImage(object, 23, 0, 74, 74);
  } else if (kind === "fate") {
    // Stargazer's theatre with a domed roof, crescent and velvet doorway.
    rect(27, 34, 66, 34, 3, "#9473df");
    path("M29 38Q32 12 60 12Q88 12 91 38Z", "#583ba8");
    path("M37 33Q42 16 57 16L48 33Z", "#a486ff", null);
    path("M62 3A10 10 0 1 0 71 16Q55 18 62 3Z", gold);
    rect(20, 33, 80, 7, 3, gold);
    for (const x of [28, 82]) {
      rect(x, 40, 10, 26, 1, ivory);
      rect(x - 2, 62, 14, 6, 1, gold);
    }
    rect(17, 66, 86, 5, 2, "#fff0c2");
    path("M41 66V51C41 28 79 28 79 51V66Z", "#312962", "#ffda62", 3);
    path("M54 49C54 41 68 41 66 49Q65 52 60 54V55", null, ivory, 4);
    ball(60, 61, 2.3, gold, null);
    for (const x of [15, 105])
      path("M" + x + " 41l3 7 5 2-5 2-3 7-3-7-5-2 5-2Z", gold, trim, 1.5);
  } else {
    for (const x of [22, 98]) {
      rect(x - 6, 25, 12, 42, 2, red);
      rect(x - 9, 60, 18, 8, 2, ivory);
      rect(x - 2, 5, 4, 22, 1, ivory);
      path("M" + (x + 1) + " 7l16 4-16 6Z", red);
    }
    path("M11 36V23Q60 3 109 23V36Q60 23 11 36Z", "#f96940");
    rect(33, 39, 54, 24, 3, ivory);
    for (let row = 0; row < 3; row++)
      for (let i = row % 2; i < 7; i += 2)
        rect(34 + i * 7.5, 40 + row * 7.5, 7.5, 7.5, 0, ink, null);
    ball(60, 22, 13, gold);
    path("M60 13l3 6 6 1-5 5 1 6-5-3-6 3 1-6-5-5 7-1Z", ivory, "#ba6518", 1.2);
  }
  const width = Math.max(60, title.length * 16 + 16);
  rect(60 - width / 2, 74, width, 24, 7, trim, ink, 2);
  rect(62 - width / 2, 75.5, width - 4, 21, 6, null, ivory, 1.4);
  signText(c, title, 60, 86, 16, ivory, width - 12, 16);
  grounds.set(key, site);
  return site;
}

// Fit the painted glyphs, including CJK descenders, inside the actual sign.
export function signText(c, title, x, y, size, color, w, h) {
  c.save();
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.font = `900 ${size}px "Noto Sans CJK SC",sans-serif`;
  const m = c.measureText(title);
  const scale = Math.min(
    1,
    w / Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
    h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
  );
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = color;
  c.fillText(
    title,
    (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
    (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
  );
  c.restore();
}
