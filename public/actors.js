import { roles } from "./roles.js";
// Local coordinates are in design pixels. Ground contact is (0, 0).
const ink = "#291f34",
  skin = "#ffd3a0",
  brown = "#714025",
  dark = "#251e31";
export const directions = ["down", "right", "up", "left"];
export function pose(
  c,
  dir,
  phase = 0,
  mood = "idle",
  blink = false,
  role = 0,
) {
  const { color: gold, shadow } = roles[role];
  const hair = [
    "#30273b",
    "#582d46",
    "#7c3c23",
    "#813628",
    "#ede2d2",
    "#433031",
  ][role];
  const specs = [0, 2, 4].includes(role);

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
    limb(hip, knee, 11, k < 0 ? shadow : gold);
    limb(knee, ankle, 10, k < 0 ? shadow : gold);
    c.save();
    c.translate(...ankle);
    c.rotate(side ? -0.26 * f : 0);
    box(-6, -3, side ? 18 : 14, 10, 4, brown);
    line([-4, 4], [side ? 10 : 6, 4], dark, 2.8);
    if (!back) line([2, 0], [5, 0], "#f4b25d", 1.8);
    c.restore();
  }
  function arm(k) {
    const bag = role !== 3 && k === (back || dir === "left" ? 1 : -1);
    const raised =
      (happy && (!bag || [0, 1, 5].includes(role))) ||
      (mood === "roll" && !bag) ||
      (mood === "wait" && k === 1);
    let x = side ? k * 4 : k * 17,
      y = -46;
    const hx = raised
        ? k * 34
        : side
          ? k * 6 - step * k * 17
          : k * (25 + (happy ? 7 : 0)),
      hy = raised
        ? mood === "wait"
          ? -42
          : bag
            ? -57
            : -63
        : -26 - Math.abs(step) * 4 - (happy ? 7 : 0);
    const joint = [(hx + x) / 2 + (side ? -4 : k * 4), raised ? -40 : -36];
    limb([x, y], joint, 10, shadow);
    limb(joint, [hx, hy], 10, gold);
    line([hx - 3, hy - 4], [hx + 3, hy - 4], "white", 3);
    if (bag) {
      c.save();
      c.translate(hx, hy + 1);
      c.rotate(side ? 0.18 * step : 0.09);
      if (role === 4) {
        line([1, -4], [3, 26], ink, 6);
        line([1, -4], [3, 26], "#904528", 3);
        oval(0, -4, 5, 5, "#fff097");
      } else if (role === 1) {
        box(-12, -3, 24, 22, 4, "#16395b");
        box(-9, 0, 18, 15, 1, "#83e4fb", null);
        line([-7, 8], [0, 2], "#fff", 2);
      } else if (role === 2) {
        oval(2, -1, 8, 27, "#f15936");
        line([2, -22], [2, 21], "#ffdf81", 3);
      } else if (role === 5) {
        line([0, -14], [0, 21], ink, 7);
        line([0, -14], [0, 21], "#bc6740", 3);
        box(-12, -19, 24, 10, 2, "#9cb4c9");
      } else {
        box(-6, 1, 12, 12, 4, null, dark, 3);
        box(-16, 6, 32, 20, 3, "#703927");
        box(-16, 6, 32, 10, 3, "#ae5426", ink, 2.3);
        box(-3, 13, 6, 6, 1, "#ffe064", ink, 1.6);
        line([-11, 9], [8, 9], "#ffab55", 1.6);
      }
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
    shadow,
    null,
  );
  if (role === 3) {
    box(-13, -47, 26, 21, 5, back ? "#ad6431" : "#176455");
    for (const k of [-1, 1]) {
      line([11 * k, -48], [10 * k, -36], "#ffcd49", 4);
      oval(k * 10, -36, 2, 2, "#fff7ab", ink, 1);
    }
  } else if (role === 2) {
    for (const [x, y] of [
      [-10, -42],
      [5, -32],
      [-8, -25],
      [10, -44],
    ]) {
      oval(x, y, 5, 2, "white", null);
      oval(x, y, 2, 5, "white", null);
      oval(x, y, 2, 2, "#ffe026", null);
    }
  } else if (role === 5) {
    box(-13, -46, 26, 22, 3, "#335576");
    line([-17, -31], [17, -31], "#ffda40", 4);
  } else if (!back) {
    path("M-11 -53 L11 -53 L1 -32Z", "white", ink, 2);
    path(
      "M-3 -49 L3 -49 L2 -45 L4 -40 L0 -33 L-4 -40 L-2 -45Z",
      "#183e65",
      ink,
      1.3,
    );
    path("M-14 -49L-8 -41L-12 -40L0 -29L13 -42L9 -42L14 -49", null, shadow, 2);
    oval(0, -28, 1.7, 1.7, "#fff097", ink, 1.4);
    line([10, -32], [15, -32], "white", 2.3);
  } else line([-14, -24], [14, -24], "#ffe567", 2);
  c.restore();
  if (!side) arm(1);
  arm(-1);
  c.translate(side ? 3 : 0, -80 + (sad ? 6 : 0));
  c.rotate(
    mood === "sleep"
      ? 0.24
      : mood === "wait"
        ? 0.09
        : sad
          ? 0.13
          : walk
            ? 0.026 * step
            : happy
              ? -0.08
              : 0,
  );
  // Tousled pompadour, ears and rounded gold spectacles.
  if (role === 1) path("M-32 -9Q-40 9 -37 25Q0 36 38 25L33 -9Z", hair);
  if (role === 3)
    for (const k of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        oval(k * (31 - i * 2), 17 + 8 * i, 6, 7, hair, ink, 2);
      oval(28 * k, 38, 6, 4, "#ffd04c");
    }
  oval(-1, -5, 37, 31, hair);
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
      if (specs) {
        oval(x, 4, w, 11, role === 2 ? "#104260" : "#ffebbf", ink, 3.8);
        oval(x, 4, w, 10.9, null, role === 2 ? "#122a46" : "#ffb414", 1.9);
      }
      if (role === 2) line([x - 5, 10], [x + 4, -4], "#64ddeb", 3);
      else if (blink || happy || sad || mood === "sleep")
        path("M" + (x - 5) + " 5 q5 " + (sad ? 5 : -7) + " 10 0", null, ink, 3);
      else {
        oval(x + 1, 4, 3.8, 5.6, dark, null);
        oval(x, 2, 1.55, 1.65, "white", null);
      }
      if (specs) line([x - w + 3, 1], [x - w + 6, -2], "white", 1.7);
    }
    if (specs) {
      line([face - 2, 3], [face + 2, 3], ink, 2.5);
      line([-31, 4], [side ? -12 : -25, 3], ink, 3);
    }
    c.save();
    c.translate(face, 19);
    if (role === 4) {
      for (const k of [-1, 1]) {
        c.save();
        c.scale(k, 1);
        path("M0 -4Q5 -7 10 -1L16 -3Q12 6 0 1Z", hair, ink, 1.5);
        c.restore();
      }
    }
    if (happy) {
      path("M-10 -2Q0 1 9 -3Q7 8 1 8Q-7 8 -10 -2Z", "#b53238", ink, 2);
      oval(0, 4, 5, 2, "#ff8383", null);
    } else path("M-6 0 q6 " + (sad ? -6 : 6) + " 12 -1", null, ink, 2.5);
    c.restore();
  }
  if (back)
    path("M-35 -9Q-38 24 -17 29L-18 25Q0 34 20 25L19 29Q37 23 35 -9Z", hair);
  if (side) path("M-33 -12Q-39 18 -23 22L-23 6L-15 4L-8 -23Z", hair);
  if (role === 1) {
    path(
      "M-34 10 Q-48 -21 -20 -37 Q11 -50 32 -26 L37 1 Q27 -3 17 -19 L18 -8 L-8 -14 L-19 -9 L-18 -20Z",
      hair,
    );
    line([-26, -20], [-6, -31], "#935063", 5);
    oval(-28, -12, 5, 6, "#ff79a4");
    oval(-19, -14, 5, 5, "#ff79a4");
  } else if (role === 2) {
    path(
      "M-35 2L-43 -22L-30 -19L-29 -39L-14 -35L-5 -48L1 -38L26 -45L22 -34L41 -29L34 -5L22 -20L6 -10L-14 -13L-8 -22Z",
      hair,
    );
    path("M-29 -24L-15 -32L-21 -22L4 -34L-6 -22Z", "#ffae45", null);
  } else if (role === 0)
    path(
      "M-32 5 Q-44 -6 -34 -22 L-40 -21 Q-28 -40 -11 -37 Q-13 -41 -19 -44 Q-4 -46 8 -39 Q32 -48 38 -24 L32 -26 Q41 -15 35 -5 Q23 -10 19 -24 Q10 -10 -10 -9 L-4 -16 Q-30 -10 -32 5Z",
      "#30273b",
      ink,
      3,
    );
  if (role === 0) {
    path(
      "M-34 -20Q-22 -36 0 -33Q-11 -35 -13 -39Q0 -39 5 -35Q-14 -30 -27 -18 L-24 -24Z",
      "#615063",
      null,
    );
    path("M-14 -18 Q10 -41 22 -34 Q8 -33 0 -21L2 -26Z", "#806774", null);
    path("M22 -35Q34 -34 35 -27L31 -29L32 -24Z", "#705867", null);
  }
  if (role === 3) {
    oval(0, -21, 34, 24, "#ffcd61");
    rectHat(-34, -26, 68, 11, "#1c9d56");
    oval(0, -15, 45, 8, "#ffce77");
    oval(28, -22, 8, 6, "#24ac66");
    oval(34, -30, 6, 8, "#a6e747");
  }
  if (role === 4) {
    rectHat(-26, -51, 52, 36, "#372b52");
    rectHat(-27, -31, 54, 11, gold);
    oval(0, -18, 40, 7, "#47366a");
    line([-19, -44], [12, -44], "#7e669e", 4);
  }
  if (role === 5) {
    oval(0, -25, 36, 20, "#ffae18");
    rectHat(-6, -48, 12, 31, "#ffe75a");
    rectHat(-41, -21, 82, 10, "#ffc127");
    box(-8, -35, 16, 15, 4, ink);
    line([-5, -27], [5, -27], "white", 3);
    line([0, -32], [0, -22], "white", 3);
  }
  function rectHat(x, y, w, h, col) {
    box(x, y, w, h, 5, col);
  }
  if (side) oval(-17, 8, 6, 8, skin, ink, 2);
  c.restore();
}

// Cache 24 independent limb poses plus the stationary expressions at high DPI.
export function actors(role = 0) {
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
        role,
      );
      frames.set(key, frame);
    }
    return frames.get(key);
  };
}

export const cast = roles.map((_, i) => actors(i));
export function portrait(c, role, x, y, size) {
  const frame = cast[role]();
  c.drawImage(frame, 34, 1, 188, 188, x, y, size, size);
}
