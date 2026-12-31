// Source pixels in commerce-source.png / commerce.webp, indexed by business ID
// and level - 1. Each row grows in width, so the cells are not a regular grid.
export const commercialCuts = [
  [
    [37, 62, 139, 113],
    [231, 50, 176, 126],
    [456, 32, 201, 144],
    [688, 21, 245, 155],
    [959, 5, 292, 171],
  ],
  [
    [22, 232, 143, 127],
    [201, 220, 200, 138],
    [429, 204, 223, 155],
    [678, 198, 248, 161],
    [943, 188, 311, 171],
  ],
  [
    [14, 405, 162, 143],
    [206, 398, 205, 150],
    [432, 384, 225, 164],
    [677, 377, 250, 171],
    [944, 368, 306, 179],
  ],
  [
    [20, 606, 146, 118],
    [205, 593, 191, 131],
    [425, 576, 223, 148],
    [669, 571, 255, 153],
    [937, 555, 314, 169],
  ],
  [
    [17, 767, 155, 119],
    [207, 754, 199, 132],
    [430, 748, 219, 138],
    [676, 741, 245, 144],
    [941, 730, 306, 155],
  ],
  [
    [19, 914, 156, 134],
    [205, 913, 196, 134],
    [427, 902, 224, 146],
    [668, 892, 261, 156],
    [943, 885, 307, 163],
  ],
  [
    [17, 1111, 145, 132],
    [192, 1098, 196, 145],
    [408, 1083, 214, 160],
    [638, 1074, 287, 169],
    [933, 1057, 318, 186],
  ],
];

let sheet;
export function loadCommerce(
  onReady,
  src = window.seaside?.commerce || "commerce.webp",
) {
  const image = new Image();
  image.onload = () => {
    sheet = image;
    onReady();
  };
  image.src = src;
}

// Fit the seven silhouettes to the same entrance and baseline as the plot.
// Draw the pavement separately so the exported PNGs can be reused elsewhere.
export function drawCommerce(c, kind, level) {
  const cut = commercialCuts[kind]?.[level - 1];
  if (!sheet || !cut) return false;
  const [, , sw, sh] = cut;
  const scale = Math.min(
    [102, 116, 131, 147, 166][level - 1] / sw,
    [78, 83, 89, 94, 99][level - 1] / sh,
  );
  const w = sw * scale,
    h = sh * scale;
  c.imageSmoothingQuality = "high";
  c.fillStyle = "#152c503d";
  c.beginPath();
  const half = Math.min(82, w / 2 + 8);
  c.ellipse(89, 100, half + 2, 12, 0, 0, Math.PI * 2);
  c.fill();
  for (const [y, fill] of [
    [91, "#b87548"],
    [87, "#ffedbc"],
  ]) {
    c.beginPath();
    c.roundRect(88 - half, y, half * 2, 15, 6);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = "#283853";
    c.lineWidth = 2;
    c.stroke();
  }
  c.fillStyle = "#fff8df";
  c.fillRect(73, 99, 30, 8);
  c.drawImage(sheet, ...cut, 88 - w / 2, 102 - h, w, h);
  return true;
}
