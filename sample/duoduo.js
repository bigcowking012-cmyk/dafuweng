// Local coordinates are in design pixels. Ground contact is (0, 0).
const ink = "#291f34",
  skin = "#ffd3a0",
  gold = "#ffc127",
  brown = "#714025",
  dark = "#251e31";
export const directions = ["down", "right", "up", "left"];
export function pose(c, dir, phase = 0, mood = "idle", blink = false) {
  const side = dir === "left" || dir === "right",
    back = dir === "up",
    happy = mood === "happy",
    sad = mood === "sad",
    walk = mood === "walk";
  const step = walk ? Math.sin(phase) : 0,
    lift = walk ? Math.cos(phase) : 0;
  const bounce = walk ? -4 * Math.abs(lift) : 0;
  c.save();
  if (dir === "left") c.scale(-1, 1);
  c.lineJoin = c.lineCap = "round";
  function paint(fill, stroke = ink, width = 2.6, p) {
    if (fill) {
      c.fillStyle = fill;
      p ? c.fill(p) : c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      p ? c.stroke(p) : c.stroke();
    }
  }
  const path = (d, fill, stroke = ink, width = 2.6) =>
    paint(fill, stroke, width, new Path2D(d));
  function oval(x, y, w, h, ...args) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    paint(...args);
  }
  function box(x, y, w, h, r, ...args) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(...args);
  }
  function line(a, b, col, w) {
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    paint(null, col, w);
  }
  function limb(a, b, width, color) {
    line(a, b, ink, width + 4.5);
    line(a, b, color, width);
  }
  function leg(k) {
    // Swing foot rises through the passing pose and extends for heel strike.
    const f = step * k,
      rise = Math.max(0, lift * k);
    const hip = [(side ? 3 : 8) * k, -25 + bounce],
      ankle = [
        side ? k * 3 + f * 19 : k * 10,
        -7 - rise * 10 + (side ? 0 : (back ? -1 : 1) * f * 4),
      ];
    const knee = [
      (hip[0] + ankle[0]) / 2 + (side ? 5 * rise : 0),
      (hip[1] + ankle[1]) / 2 - 2,
    ];
    limb(hip, knee, 11, k < 0 ? "#e49119" : gold);
    limb(knee, ankle, 10, k < 0 ? "#e49119" : gold);
    c.save();
    c.translate(...ankle);
    c.rotate(side ? -0.26 * f : 0);
    box(-6, -3, side ? 18 : 14, 10, 4, brown);
    line([-4, 4], [side ? 10 : 6, 4], dark, 2.8);
    if (!back) line([2, 0], [5, 0], "#f4b25d", 1.8);
    c.restore();
  }
  function arm(k) {
    const bag = k === (back || dir === "left" ? 1 : -1);
    const raised = happy && !bag;
    let x = side ? k * 4 : k * 17,
      y = -46;
    const hx = raised
        ? k * 34
        : side
          ? k * 6 - step * k * 17
          : k * (25 + (happy ? 7 : 0)),
      hy = raised ? -63 : -26 - Math.abs(step) * 4 - (happy ? 7 : 0);
    const joint = [(hx + x) / 2 + (side ? -4 : k * 4), raised ? -40 : -36];
    limb([x, y], joint, 10, "#ffac15");
    limb(joint, [hx, hy], 10, gold);
    line([hx - 3, hy - 4], [hx + 3, hy - 4], "white", 3);
    if (bag) {
      c.save();
      c.translate(hx, hy + 1);
      c.rotate(side ? 0.18 * step : 0.09);
      box(-6, 1, 12, 12, 4, null, dark, 3);
      box(-16, 6, 32, 20, 3, "#703927");
      box(-16, 6, 32, 10, 3, "#ae5426", ink, 2.3);
      box(-3, 13, 6, 6, 1, "#ffe064", ink, 1.6);
      line([-11, 9], [8, 9], "#ffab55", 1.6);
      c.restore();
    }
    oval(hx, hy, 6, 6, skin, ink, 2.2);
    oval(hx - 3, hy - 2, 2.8, 2, "#fff1c0", null);
  }
  leg(-1);
  leg(1);
  c.translate(0, bounce);
  if (side) arm(1);
  c.save();
  if (side) c.scale(0.8, 1);
  path(
    "M-12 -54 Q0 -59 13 -54 Q20 -49 18 -37 L20 -21 Q11 -17 4 -20 L0 -24 L-4 -20 Q-10 -17 -20 -21 L-18 -37 Q-20 -50 -12 -54Z",
    gold,
  );
  path(
    "M-18 -24 Q-4 -20 4 -33 L17 -43 L18 -23 L5 -21 L0 -26 L-5 -21 L-17 -22Z",
    "#ec8317",
    null,
  );
  if (!back) {
    path("M-11 -53 L11 -53 L1 -32Z", "white", ink, 2);
    path(
      "M-3 -49 L3 -49 L2 -45 L4 -40 L0 -33 L-4 -40 L-2 -45Z",
      "#183e65",
      ink,
      1.3,
    );
    path(
      "M-14 -49L-8 -41L-12 -40L0 -29L13 -42L9 -42L14 -49",
      null,
      "#92501a",
      2,
    );
    oval(0, -28, 1.7, 1.7, "#fff097", ink, 1.4);
    line([10, -32], [15, -32], "white", 2.3);
  } else line([-14, -24], [14, -24], "#ffe567", 2);
  c.restore();
  if (!side) arm(1);
  arm(-1);
  c.translate(side ? 3 : 0, -80 + (sad ? 6 : 0));
  c.rotate(sad ? 0.13 : walk ? 0.026 * step : happy ? -0.08 : 0);
  // Tousled pompadour, ears and rounded gold spectacles.
  oval(-1, -5, 37, 31, dark);
  if (!back) {
    oval(-33, 10, 7, 9, "#ffac80");
    oval(33, 10, 7, 9, "#ffac80");
    path(
      "M-31 -8 Q-28 -30 0 -27 Q34 -31 34 -1 Q39 30 8 32 Q-31 35 -32 13Z",
      skin,
    );
    path(
      "M-30 6 Q-24 28 5 28 Q24 28 32 16 Q26 31 6 31 Q-31 34 -30 6Z",
      "#f2a16a",
      null,
    );
    const face = side ? 14 : 2;
    for (const k of [-1, 1]) {
      let x = face + k * (side ? 12 : 15),
        w = side && k === 1 ? 9 : 13;
      oval(x, 13, w * 0.7, 3.4, "#fc956f", null);
      path(
        "M" + (x - 6) + " -7 q6 " + (sad ? k * 5 : -4) + " 12 0",
        null,
        ink,
        2.6,
      );
      oval(x, 4, w, 11, "#ffebbf", ink, 3.8);
      oval(x, 4, w, 10.9, null, "#ffb414", 1.9);
      if (blink || happy || sad)
        path("M" + (x - 5) + " 5 q5 " + (sad ? 5 : -7) + " 10 0", null, ink, 3);
      else {
        oval(x + 1, 4, 3.8, 5.6, dark, null);
        oval(x, 2, 1.55, 1.65, "white", null);
      }
      line([x - w + 3, 1], [x - w + 6, -2], "white", 1.7);
    }
    line([face - 2, 3], [face + 2, 3], ink, 2.5);
    line([-31, 4], [side ? -12 : -25, 3], ink, 3);
    c.save();
    c.translate(face, 19);
    if (happy) {
      path("M-10 -2Q0 1 9 -3Q7 8 1 8Q-7 8 -10 -2Z", "#b53238", ink, 2);
      oval(0, 4, 5, 2, "#ff8383", null);
    } else path("M-6 0 q6 " + (sad ? -6 : 6) + " 12 -1", null, ink, 2.5);
    c.restore();
  }
  if (back)
    path("M-35 -9Q-38 24 -17 29L-18 25Q0 34 20 25L19 29Q37 23 35 -9Z", dark);
  if (side) path("M-33 -12Q-39 18 -23 22L-23 6L-15 4L-8 -23Z", dark);
  path(
    "M-32 5 Q-44 -6 -34 -22 L-40 -21 Q-28 -40 -11 -37 Q-13 -41 -19 -44 Q-4 -46 8 -39 Q32 -48 38 -24 L32 -26 Q41 -15 35 -5 Q23 -10 19 -24 Q10 -10 -10 -9 L-4 -16 Q-30 -10 -32 5Z",
    "#30273b",
    ink,
    3,
  );
  path(
    "M-34 -20Q-22 -36 0 -33Q-11 -35 -13 -39Q0 -39 5 -35Q-14 -30 -27 -18 L-24 -24Z",
    "#615063",
    null,
  );
  path("M-14 -18 Q10 -41 22 -34 Q8 -33 0 -21L2 -26Z", "#806774", null);
  path("M22 -35Q34 -34 35 -27L31 -29L32 -24Z", "#705867", null);
  if (side) oval(-17, 8, 6, 8, skin, ink, 2);
  c.restore();
}

// Cache 24 independent limb poses plus the stationary expressions at high DPI.
export function actors() {
  const frames = new Map();
  return (direction = "down", mood = "idle", index = 0) => {
    const key = direction + mood + index;
    if (!frames.has(key)) {
      const frame = document.createElement("canvas");
      frame.width = 256;
      frame.height = 288;
      const c = frame.getContext("2d");
      c.scale(2, 2);
      c.translate(64, 136);
      pose(
        c,
        direction,
        (index * Math.PI) / 3,
        mood,
        index === 1 && mood === "idle",
      );
      frames.set(key, frame);
    }
    return frames.get(key);
  };
}
