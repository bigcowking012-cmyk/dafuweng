// One cached ink-and-colour canal landscape, drawn in board units.
export function canal(canvas, world, roads, tiles, entrances) {
  const pad = 6,
    k = 84;
  canvas.width = (world.width + pad * 2) * k;
  canvas.height = (world.height + pad * 2) * k;
  const c = canvas.getContext("2d");
  c.scale(k, k);
  c.translate(pad, pad);
  let seed = 974;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ink = "#493448",
    brick = "#c34730",
    cream = "#fff2bc",
    slate = "#253956",
    gold = "#ffc454";
  c.lineJoin = c.lineCap = "round";
  function paint(color, line, w = 0.045) {
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function oval(x, y, w, h, color, line) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    paint(color, line);
  }
  function box(x, y, w, h, color, line) {
    c.beginPath();
    c.rect(x, y, w, h);
    paint(color, line);
  }
  function path(d, ...args) {
    c.beginPath();
    const p = new Path2D(d);
    if (args[0]) {
      c.fillStyle = args[0];
      c.fill(p);
    }
    if (args[1]) {
      c.lineWidth = args[2] || 0.045;
      c.strokeStyle = args[1];
      c.stroke(p);
    }
  }
  function at(x, y, s, fn) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    fn();
    c.restore();
  }
  function lantern() {
    box(-0.07, -0.25, 0.14, 0.45, gold, ink);
    oval(0, 0, 0.18, 0.2, brick, ink);
    oval(0, 0, 0.104, 0.191, "#ff7043");
    oval(-0.04, -0.048, 0.034, 0.08, "#ffda74");
    box(-0.04, 0.21, 0.08, 0.13, gold);
  }
  function tree() {
    const [a, b, d] = [
      ["#af4029", "#ed5935", "#ff9c34"],
      ["#c57227", "#ffb833", "#ffe277"],
      ["#376657", "#679560", "#b4c964"],
    ][Math.floor(rand() * 3)];
    oval(0, 0.03, 0.44, 0.12, "#76502655");
    box(-0.06, -0.64, 0.12, 0.62, "#a15332", ink);
    for (const [x, y, s] of [
      [-0.22, -0.45, 0.24],
      [0.2, -0.5, 0.28],
      [0, -0.72, 0.31],
    ]) {
      oval(x, y, s, s, a, ink);
      oval(x, y - 0.061, s * 0.955, s * 0.79, b);
      oval(x - 0.044, y - 0.144, s * 0.67, s * 0.39, d);
    }
    for (let j = 0; j < 6; j++)
      oval(rand() - 0.5, rand() * 0.2 - 0.08, 0.05, 0.025, b);
  }
  function house() {
    oval(0, 0.05, 0.94, 0.14, "#60423555");
    box(-0.68, -0.79, 1.36, 0.84, cream, ink);
    box(-0.24, -0.6, 0.48, 0.65, brick, ink);
    box(-0.025, -0.6, 0.05, 0.65, gold);
    for (const sign of [-1, 1]) {
      box(sign * 0.46 - 0.13, -0.48, 0.26, 0.29, "#719ca4", slate);
      box(sign * 0.46 - 0.02, -0.48, 0.04, 0.29, cream);
      at(sign * 0.76, -0.5, 0.62, lantern);
    }
    roof();
  }
  function roof() {
    path(
      "M-1 -.9 Q-.55 -.77 -.36 -1.18 H.36 Q.6 -.78 1 -.9 L.78 -.68 Q0 -.56 -.78 -.68Z",
      slate,
      ink,
    );
    path("M-.92 -.87 Q0 -.68 .92 -.87", null, "#6d9395", 0.064);
    box(-0.38, -1.22, 0.76, 0.07, gold, ink);
  }
  function pagoda() {
    house();
    for (let i = 1; i < 4; i++)
      at(0, -0.57 * i, 1 - 0.1 * i, () => {
        box(-0.52, -0.72, 1.04, 0.58, brick, ink);
        for (let j = -1; j <= 1; j++)
          box(j * 0.31 - 0.08, -0.6, 0.16, 0.3, gold, slate);
        roof();
      });
    box(-0.03, -2.88, 0.06, 0.33, ink);
    oval(0, -2.87, 0.083, 0.083, gold, ink);
  }
  function bridge() {
    path(
      "M-1.75 .22L-1.75 -.16 Q0 -1.69 1.75 -.16V.22H1.13 C.92 -.84 -.92 -.84 -1.13 .22Z",
      "#cb8758",
      ink,
    );
    path("M-1.76 -.16Q0 -1.69 1.76 -.16", null, cream, 0.14);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.52,
        y = -1.31 + x * x * 0.25;
      box(x - 0.045, y, 0.09, 0.52, brick, ink);
      oval(x, y, 0.08, 0.08, gold, ink);
      if (i % 2 === 0) at(x, y - 0.16, 0.82, lantern);
    }
    path("M-1.78 -.42Q0 -1.96 1.78 -.42", null, brick, 0.08);
  }
  function sampan() {
    oval(0, 0.06, 0.85, 0.13, "#17677977");
    path("M-.9 -.23Q0 -.02 .9 -.23L.58 .08H-.59Z", "#ad512f", ink);
    path("M-.79 -.18Q0 -.04 .79 -.18", null, gold, 0.055);
    path("M-.48 -.17Q-.43 -.72 -.13 -.72H.28Q.52 -.71 .52 -.17Z", slate, ink);
    path("M.06 -.18Q.08 -.61 .26 -.61Q.43 -.58 .44 -.18Z", "#b76b39", ink);
    path("M-.42 -.42H.12M-.34 -.55H.17", null, "#729489");
    at(-0.59, -0.41, 0.58, lantern);
    path("M.42 -.12L1 .16", null, "#623731", 0.06);
    path("M-.88 .19H-.25 M.12 .24H.5", null, "#fff8ce", 0.035);
  }
  function lampString() {
    for (const x of [-1.3, 1.3]) {
      box(x - 0.055, -0.83, 0.11, 1.07, brick, ink);
      box(x - 0.12, -0.83, 0.24, 0.1, gold, ink);
      box(x - 0.12, 0.11, 0.24, 0.17, slate, ink);
    }
    path("M-1.29 -.74Q0 -.26 1.29 -.74", null, ink, 0.035);
    for (let j = -2; j <= 2; j++)
      at(j * 0.48, -0.32 - j * j * 0.04, j === 0 ? 0.95 : 0.68, lantern);
  }
  const bg = c.createLinearGradient(0, 0, 0, 28);
  bg.addColorStop(0, "#81c9b0");
  bg.addColorStop(0.55, "#46aca7");
  bg.addColorStop(1, "#217f8c");
  box(-pad, -pad, 48, 40, bg);
  for (let j = 0; j < 2000; j++)
    box(
      rand() * 48 - pad,
      rand() * 40 - pad,
      0.05 + rand() * 0.54,
      0.025,
      rand() > 0.4 ? "#fff6c359" : "#2166763b",
    );
  const islands = [
    "M-3 0Q8 -5 14 1T25 1Q35 -3 39 2L34 7Q22 5 17 7T-2 5Z",
    "M-2 29L1 21Q9 20 13 22T25 22Q33 18 38 24L39 30Q31 32 23 28T5 29Z",
    "M-2 8Q3 6 7 9Q10 11 7 16Q6 18 1 20L-3 18Z",
    "M28 10Q31 5 38 9V18Q31 21 28 17Q26 13 28 10Z",
    "M10 11Q14 9 19 11Q21 12 18 14L12 15Q10 15 10 11Z",
    "M18 17Q22 12 26 14Q28 18 23 18Z",
  ];
  for (const d of islands) {
    path(d, "#eec076", "#176973", 0.76);
    path(d, "#eec076", "#b3f2cf", 0.61);
    path(d, "#e9c078", "#9c613d", 0.45);
    path(d, "#c3c976", "#ffe5a1", 0.3);
  }
  for (const r of roads) {
    c.beginPath();
    for (const p of r.curve) c.lineTo(p.x, p.y);
    paint(null, "#955a3e", 1.52);
    paint(null, "#ffdc93", 1.42);
  }
  const blocks = tiles
    .flatMap((t) => [
      [t.x, t.y, 0.5],
      ...(t.plot ? [[t.plot.x, t.plot.y, t.big ? 1.14 : 0.65]] : []),
    ])
    .concat(entrances.map(([, x, y, w]) => [x, y, w * 0.58]));
  function free(x, y, r) {
    return blocks.every(([a, b, d]) => Math.hypot(a - x, b - y) > r + d);
  }
  for (const [x, y, s, fn] of [
    [18, 17.35, 0.76, bridge],
    [18, 7.13, 0.95, pagoda],
    [5.95, 14.3, 1.29, pagoda],
    [29.94, 14.3, 1.22, bridge],
    [23, 23.6, 1.04, pagoda],
    [12, 5.7, 1, bridge],
    [8.2, 21.7, 0.9, pagoda],
    [27.95, 7.38, 0.75, pagoda],
  ]) {
    at(x, y, s, fn);
    blocks.push([x, y - s, 1.45 * s]);
  }
  for (const [x, y, s] of [
    [23.48, 7.35, 0.8],
    [9.46, 15.7, 0.66],
    [16.2, 15.98, 0.73],
    [19.3, 20.05, 0.65],
  ])
    at(x, y, s, sampan);
  at(28.37, 10.44, 0.83, lampString);
  at(10, 5.73, 0.92, lampString);
  at(5.95, 14.57, 0.95, lampString);
  at(30, 14.7, 0.88, lampString);
  const grove = [];
  const coast = islands.map((d) => new Path2D(d));
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 40 - 2,
      y = rand() * 32 - 2,
      s = 0.58 + rand() * 0.6;
    if (!coast.some((d) => c.isPointInPath(d, (x + pad) * k, (y + pad) * k)))
      continue;
    const cottage = i < 200,
      r = (cottage ? 0.92 : 0.44) * s;
    if (!free(x, y - r, r)) continue;
    blocks.push([x, y - r, r * 0.76]);
    grove.push([x, y, s, cottage ? house : tree]);
  }
  for (const entry of grove.sort((a, b) => a[1] - b[1])) at(...entry);
  for (const { curve } of roads)
    for (let i = 7; i < curve.length - 6; i += 16) {
      const { x, y } = curve[i],
        a = curve[i - 1],
        th = Math.atan2(y - a.y, x - a.x);
      for (const side of [-1, 1]) {
        const u = x + 0.78 * side * Math.sin(th),
          v = y - 0.78 * side * Math.cos(th);
        if (!free(u, v - 0.16, 0.24)) continue;
        box(u - 0.035, v - 0.52, 0.07, 0.58, ink);
        at(u, v - 0.53, 0.78, lantern);
      }
    }
  return pad;
}
