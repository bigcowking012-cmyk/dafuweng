import { roles } from "./roles.js";
// Local coordinates are in design pixels. Ground contact is (0, 0).
const ink = "#291f34",
  peach = "#ffd3a0",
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
  seated = false,
) {
  const { color: gold, shadow } = roles[role];
  const potter = role === 11,
    maker = role === 12;
  const manager = role === 10,
    captain = role === 6,
    chef = role === 7,
    diver = role === 8,
    photographer = role === 9;
  const skin = chef ? "#e7a274" : diver ? "#efb680" : peach;
  const ivory = "#fffaf0",
    navy = "#183453",
    brass = "#ffca46";
  const hair = [
    "#30273b",
    "#582d46",
    "#7c3c23",
    "#813628",
    "#ede2d2",
    "#433031",
    "#80362d",
    "#572937",
    "#134a5c",
    "#f9c068",
    "#27213b",
    "#243450",
    "#6c2532",
  ][role];
  const specs = [0, 2, 4, 10].includes(role);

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
    if (diver) {
      box(-6, -3, side ? 23 : 15, 10, 4, navy);
      line([0, 2], [side ? 13 : 5, 2], gold, 3.5);
    } else box(-6, -3, side ? 18 : 14, 10, 4, brown);
    line([-4, 4], [side ? 10 : 6, 4], dark, 2.8);
    if (!back) line([2, 0], [5, 0], "#f4b25d", 1.8);
    c.restore();
  }
  function arm(k) {
    const bag =
      role !== 3 && !photographer && k === (back || dir === "left" ? 1 : -1);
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
      if (potter) {
        path("M-6 2H6L5 8Q17 14 8 23H-8Q-16 14 -5 8Z", ivory);
        path("M-9 12Q0 19 9 12M-8 19H8", null, "#2f77bf", 3);
      } else if (maker) {
        line([0, -2], [0, 9], ink, 3);
        path("M5 12L16 5V21L5 16Z", brass);
        oval(-2, 14, 12, 9, "#ff5737");
        oval(-6, 12, 3, 3, ivory, ink, 1.6);
        line([-3, 23], [-3, 27], brass, 3);
      } else if (captain) {
        // Brass spyglass with an azure end lens.
        c.rotate(-0.49);
        box(-4, -11, 8, 30, 2, navy);
        box(-6, 3, 12, 17, 2, brass);
        box(-8, 15, 16, 8, 2, "#2885a1");
        line([-4, 18], [2, 18], "#98ffff", 2);
      } else if (chef) {
        line([0, -3], [-1, 11], ink, 7);
        oval(-3, 14, 12, 11, navy);
        oval(-3, 14, 8, 7, "#ffa12a", null);
        oval(-2, 14, 4, 4, ivory, null);
        line([-8, 10], [-5, 12], "#ec5940", 3);
        line([-8, 17], [-5, 16], "#ec5940", 3);
        path("M3 14L10 9L9 15L11 19L3 17Z", "#ff7755", ink, 1.7);
      } else if (diver) {
        box(-9, 5, 18, 17, 4, "#6bdfef");
        box(-7, 1, 14, 6, 1, brass);
        path(
          "M-5 12L0 14L4 11L2 15L5 19L0 17L-4 19L-3 15Z",
          "#ff6b39",
          ink,
          1.2,
        );
        line([-6, 10], [-6, 14], ivory, 2);
      } else if (manager) {
        line([0, 2], [0, 17], ink, 4);
        oval(0, 18, 11, 11, "#ffcc51");
        oval(0, 18, 6, 6, ivory, ink, 1.6);
        line([0, 15], [0, 21], ink, 2);
      } else if (role === 4) {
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
  if (!seated) {
    leg(-1);
    leg(1);
  }
  c.translate(0, bounce);
  if (side && !seated) arm(1);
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
  if (potter || maker) {
    path("M-15 -50L0 -38L15 -50V-23H-15Z", potter ? navy : shadow);
    path("M-11 -49L2 -38L11 -49", null, ivory, 3);
    box(-16, -31, 32, 6, 2, brass);
    if (potter) oval(-8, -34, 3, 2, "#89d3ee", null);
  } else if (role === 3) {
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
  } else if (captain) {
    path("M-16 -51L16 -51L17 -22L-17 -22Z", navy);
    path("M-15 -51L0 -36L15 -51Z", ivory);
    if (back) line([-10, -30], [10, -30], gold, 4);
    else
      for (const k of [-1, 1])
        for (const y of [-32, -26]) oval(k * 7, y, 2, 2, brass, null);
  } else if (chef) {
    box(-15, -49, 30, 27, 3, ivory);
    path("M-15 -49L16 -49L5 -39L10 -32L4 -31L-2 -39Z", gold, ink, 1.8);
    if (!back)
      for (const k of [-1, 1])
        for (const y of [-32, -26]) oval(k * 8, y, 1.7, 1.7, ink, null);
    else line([-14, -29], [14, -29], shadow, 4);
  } else if (diver) {
    box(-13, -50, 26, 30, 6, navy);
    if (back || side) {
      for (const k of [-1, 1]) {
        const x = side ? -13 : k * 7;
        box(x - 6, -51, 12, 32, 6, "#92dbed");
        box(x - 6, -37, 12, 7, 1, brass, ink, 1.6);
        if (side) break;
      }
    } else {
      line([0, -47], [0, -22], "#7fcaea", 3);
      line([-12, -34], [12, -34], gold, 5);
      box(-4, -37, 8, 7, 1, brass, ink, 1.6);
    }
  } else if (photographer) {
    box(-14, -50, 28, 25, 4, back ? "#f59339" : ivory);
    if (!back) {
      path("M-14 -50L-8 -33H9L14 -50", null, navy, 4);
      box(-14, -39, 28, 19, 3, navy);
      box(-13, -38, 26, 5, 2, "#96bbdc", null);
      oval(2, -30, 8, 8, "#64cef3");
      oval(2, -30, 5, 5, "#235394", null);
      oval(4, -32, 2, 2, ivory, null);
      oval(-9, -30, 1.8, 1.8, "#fa7460", null);
    } else {
      box(-13, -39, 26, 14, 4, brass);
      box(-3, -42, 6, 8, 2, navy);
    }
  } else if (manager) {
    if (!back) {
      path("M-11 -52H11L0 -29Z", ivory);
      path("M-9 -48L0 -44L9 -48V-38L0 -42L-9 -38Z", "#e94f44", ink, 1.6);
      box(6, -35, 9, 5, 1, brass, ink, 1.5);
      for (const y of [-33, -26]) oval(0, y, 1.8, 1.8, brass, ink, 1);
    }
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
  if (!seated) {
    if (!side) arm(1);
    arm(-1);
  }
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
  if (potter)
    for (const sign of [-1, 1]) {
      oval(32 * sign, -25, 12, 14, hair);
      oval(33 * sign, -30, 7, 5, "#506383", null);
      oval(32 * sign, -14, 6, 6, gold);
      line([34 * sign, -10], [36 * sign, 7], brass, 3);
    }
  // Rear hair moves with the head. Keep the face clear on side views.
  if (captain) {
    const k = back ? 1 : -1;
    c.save();
    c.scale(k, 1);
    path("M-26 -10Q-52 -14 -46 14Q-44 28 -52 32Q-26 40 -26 4Z", hair);
    path("M-39 9Q-38 27 -45 29", null, "#c56242", 3);
    oval(-34, 0, 6, 7, brass);
    c.restore();
  }
  if (chef)
    for (const k of [-1, 1]) {
      oval(33 * k, -6, 8, 11, hair);
      oval(31 * k, 4, 8, 9, hair);
    }
  if (diver)
    path(
      "M-32 -11 Q-40 6 -39 22L-46 24 Q-39 34 -22 30 H24Q39 34 44 24L38 22Q39 -3 31 -9Z",
      hair,
    );
  if (photographer)
    path(
      "M-33 -12L-40 12L-35 10L-36 25L-25 20L-26 29H25L24 20L35 26L33 8Z",
      hair,
    );
  if (role === 1) path("M-32 -9Q-40 9 -37 25Q0 36 38 25L33 -9Z", hair);
  if (role === 3)
    for (const k of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        oval(k * (31 - i * 2), 17 + 8 * i, 6, 7, hair, ink, 2);
      oval(28 * k, 38, 6, 4, "#ffd04c");
    }
  if (manager)
    path(
      "M-37 12V-29Q-37 -38 -28 -38H28Q37 -38 37 -29V12Q37 31 22 31H-22Q-37 31 -37 12Z",
      hair,
    );
  else oval(-1, -5, 37, 31, hair);
  if (!back) {
    oval(-33, 10, 7, 9, "#ffac80");
    oval(33, 10, 7, 9, "#ffac80");
    path(
      manager
        ? "M-34 -15H34V19Q34 32 22 32H-21Q-34 32 -34 19Z"
        : "M-31 -8 Q-28 -30 0 -27 Q34 -31 34 -1 Q39 30 8 32 Q-31 35 -32 13Z",
      skin,
    );
    path(
      "M-30 6 Q-24 28 5 28 Q24 28 32 16 Q26 31 6 31 Q-31 34 -30 6Z",
      chef || diver ? "#ca7450" : "#f2a16a",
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
      if (captain) {
        line([x - 4, 1], [x - 7, -1], ink, 1.9);
      } else if (diver)
        for (const dx of [-3, 1, 5])
          oval(x + dx, 13 + (dx === 1 ? 1.5 : 0), 1, 1, "#a9463c", null);
      else if (photographer && !blink && !happy && !sad && mood !== "sleep") {
        oval(x + 2, 6, 2, 1.5, shadow, null);
      }
      if (specs) line([x - w + 3, 1], [x - w + 6, -2], "white", 1.7);
    }
    if (specs) {
      line([face - 2, 3], [face + 2, 3], ink, 2.5);
      line([-31, 4], [side ? -12 : -25, 3], ink, 3);
    }
    c.save();
    c.translate(face, manager ? 22 : 19);
    if (manager) path("M-12 -8H11V-4H-12Z", hair, ink, 1.6);
    if (chef) {
      oval(0, -10, 5, 4, "#ef8354", ink, 1.6);
      for (const k of [-1, 1]) {
        c.save();
        c.scale(k, 1);
        path(
          "M0 -6Q3 -10 10 -8Q18 -4 19 -9Q23 -1 14 0Q4 1 0 -6Z",
          hair,
          ink,
          1.8,
        );
        c.restore();
      }
    }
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
  if (manager) {
    path(
      "M-36 0V-31Q-36 -39 -27 -39H27Q36 -39 36 -31V0L30 -6V-15H-30V-6Z",
      hair,
    );
    path("M-29 -32H23L15 -27H-29Z", "#554e74", null);
    if (!back) {
      path("M-33 -7H-29V3H-33ZM29 -7H33V3H29Z", "#a6989c", null);
    }
  } else if (role === 1) {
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
  if (captain) {
    if (!back)
      path(
        "M-35 -19L-34 9L-25 -7L-26 3L-10 -15L-12 -8L8 -19Q16 -11 36 -4L32 -22Z",
        hair,
      );
    path("M-32 -16 Q-57 -35 -22 -43 Q-3 -55 21 -44Q53 -39 34 -17Z", ivory);
    path("M-32 -26 Q1 -33 34 -26L34 -15Q1 -23 -32 -15Z", gold);
    if (!back) {
      path("M-30 -17Q0 -25 34 -17Q33 -6 6 -10Q-20 -12 -30 -17", navy);
      c.save();
      c.translate(side ? 17 : 1, -30);
      oval(0, 0, 10, 10, navy);
      oval(0, -4, 2, 2, null, brass, 2);
      path("M0 -2V6M-5 0H5M-6 2Q0 10 6 2", null, brass, 2);
      c.restore();
    }
  } else if (chef) {
    if (!back)
      for (const x of [-27, -17, -7, 3, 13, 23, 31])
        oval(x, -15, 7, 6, hair, ink, 2);
    path(
      "M-32 -18 L-34 -24 C-53 -28 -39 -50 -20 -42 C-12 -52 8 -52 16 -42 C39 -50 54 -29 33 -23L31 -15Z",
      ivory,
    );
    path("M-22 -41Q-26 -33 -21 -24 M20 -40Q25 -32 20 -25", null, "#c6d3e1", 4);
    box(-33, -24, 66, 11, 4, ivory);
    if (!back) {
      const dx = side ? 13 : 0;
      c.save();
      c.translate(dx, -19);
      oval(-1, 0, 7, 4, gold, ink, 1.7);
      path("M5 0L11 -4V4Z", gold, ink, 1.5);
      oval(-4, -1, 1, 1, ink, null);
      c.restore();
    }
  } else if (diver) {
    if (!back)
      path(
        "M-34 -29L-34 12L-21 -9L-21 -3L-5 -14L-8 -7L11 -13L21 -7L23 -12L34 1L32 -29Z",
        hair,
      );
    path("M-35 -19Q1 -27 35 -19", null, ink, 12);
    path("M-35 -19Q1 -27 35 -19", null, gold, 7);
    if (!back) {
      c.save();
      c.translate(side ? 9 : 0, 0);
      if (side) c.scale(0.83, 1);
      path(
        "M-31 -33 Q0 -40 31 -33Q36 -28 31 -12Q20 -7 7 -11L0 -18L-7 -11Q-24 -7 -31 -12Q-36 -24 -31 -33Z",
        gold,
      );
      for (const k of [-1, 1]) {
        box(k * 16 - 11, -31, 22, 16, 6, "#33bde4", ink, 2);
        line([k * 16 - 6, -20], [k * 16, -27], ivory, 3);
        line([k * 16, -18], [k * 16 + 4, -23], "#b6fafa", 2);
      }
      c.restore();
    }
    const x = back ? 39 : -39;
    box(x - 4, -38, 8, 41, 4, gold);
    box(x - 6, -43, 12, 11, 3, "#ff7035");
  } else if (photographer) {
    if (!back)
      path(
        "M-33 -24L-35 3L-13 -12L-18 -4L8 -14L6 -9L18 -17Q25 -8 35 -3L32 -25Z",
        hair,
      );
    path(
      "M-34 -14Q-55 -31 -25 -42Q-13 -49 2 -44Q37 -45 39 -25Q40 -13 25 -15Z",
      gold,
    );
    path("M-33 -15 Q-12 -14 29 -19L36 -27Q31 -38 -19 -22Z", shadow, null);
    path("M-34 -15Q-5 -23 34 -20L34 -13Q1 -17 -34 -8Z", navy);
    box(-13, -49, 13, 7, 3, shadow);
    path("M-30 -32Q-16 -42 -3 -39", null, "#afbfff", 4);
    if (!back)
      path(
        "M20 -35L23 -29L31 -29L25 -24L27 -17L20 -21L13 -17L15 -24L9 -29L17 -29Z",
        brass,
        ink,
        1.9,
      );
  }
  if (potter) {
    path(
      "M-34 5Q-46 -31 -12 -39Q34 -49 36 -3L24 -9L22 -16L14 -8L-8 -11L-4 -19Q-16 -7 -26 -8L-28 6Z",
      hair,
    );
    path("M-22 -25Q-9 -36 8 -32", null, "#486288", 4);
    for (let i = 0; i < 5; i++)
      oval(
        26 + Math.cos(i * 1.257) * 6,
        -20 + Math.sin(i * 1.257) * 6,
        4,
        4,
        ivory,
        ink,
        1.3,
      );
    oval(26, -20, 4, 4, brass);
  } else if (maker) {
    path(
      "M-34 2L-40 -28L-29 -25L-19 -41L-2 -36L16 -45L24 -31L37 -26L35 3L23 -14L12 -7L4 -14L-12 -6L-20 -14Z",
      hair,
    );
    path("M-35 -24Q0 -33 35 -24L36 -13Q0 -20 -35 -13Z", "#ff5336");
    path("M-30 -18Q0 -25 30 -18", null, brass, 3);
    oval(1, -22, 10, 10, ivory);
    path("M-5 -22L1 -28L7 -22L1 -16Z", "#ea4025", null);
    path("M-32 -20L-48 -27L-43 -14L-49 -5L-33 -10Z", gold);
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
