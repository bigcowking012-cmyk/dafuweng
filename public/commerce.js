// Pixel bounds in commerce-source.png and commerce.webp. Rows use business
// IDs. A tower and its wider successor need independent trims.
export const commercialCuts = [
  [
    [51, 125, 94, 79],
    [224, 70, 147, 131],
    [405, 79, 245, 126],
    [688, 9, 177, 192],
    [902, 4, 344, 195],
  ],
  [
    [51, 300, 86, 90],
    [217, 246, 134, 142],
    [397, 281, 249, 108],
    [670, 223, 199, 164],
    [892, 230, 356, 155],
  ],
  [
    [20, 503, 143, 80],
    [196, 458, 188, 121],
    [404, 436, 229, 141],
    [671, 398, 208, 178],
    [899, 391, 343, 186],
  ],
  [
    [32, 660, 109, 98],
    [193, 641, 181, 116],
    [422, 613, 190, 145],
    [657, 578, 198, 180],
    [886, 580, 362, 177],
  ],
  [
    [34, 830, 109, 99],
    [208, 803, 139, 127],
    [391, 773, 224, 151],
    [630, 773, 232, 152],
    [876, 757, 372, 168],
  ],
  [
    [25, 991, 104, 107],
    [192, 972, 169, 118],
    [379, 979, 246, 109],
    [646, 929, 193, 159],
    [866, 928, 388, 159],
  ],
  [
    [4, 1141, 127, 106],
    [181, 1124, 166, 124],
    [375, 1116, 248, 132],
    [636, 1088, 224, 162],
    [868, 1093, 379, 157],
  ],
  [
    [16, 1364, 200, 215],
    [258, 1339, 222, 242],
    [502, 1339, 338, 241],
    [860, 1280, 268, 297],
    [1148, 1270, 387, 314],
  ],
  [
    [4, 1726, 207, 192],
    [239, 1666, 244, 254],
    [499, 1667, 349, 253],
    [849, 1598, 293, 323],
    [1144, 1620, 390, 301],
  ],
  [
    [10, 2045, 198, 220],
    [245, 2032, 234, 233],
    [500, 2042, 339, 223],
    [868, 1956, 255, 309],
    [1154, 1943, 380, 321],
  ],
];

// Width, height and (for asymmetric facades) walkway position in the 176×116
// landmark frame. A low, wide arcade can follow a tall tower. Grow footprint
// area from tier to tier without forcing all businesses into one silhouette.
export const commercialFrames = [
  [
    [72, 60],
    [88, 78],
    [130, 68],
    [96, 100],
    [166, 96],
  ],
  [
    [60, 63],
    [74, 78, 75],
    [136, 65, 81],
    [118, 98, 77],
    [166, 84],
  ],
  [
    [88, 51, 80],
    [106, 70, 76],
    [122, 77, 78],
    [119, 100, 75],
    [166, 93],
  ],
  [
    [68, 61, 96],
    [104, 68],
    [110, 84],
    [112, 100],
    [166, 84],
  ],
  [
    [68, 62, 82],
    [86, 78],
    [119, 81],
    [136, 90, 69],
    [166, 84],
  ],
  [
    [61, 63],
    [100, 72],
    [136, 65],
    [119, 98],
    [166, 83],
  ],
  [
    [74, 62, 97],
    [99, 74],
    [129, 70],
    [128, 94],
    [166, 84],
  ],
  [
    [60, 64],
    [78, 83],
    [117, 84],
    [105, 100],
    [133, 100],
  ],
  [
    [70, 64],
    [82, 84],
    [120, 87],
    [109, 100],
    [144, 100],
  ],
  [
    [60, 62],
    [83, 81],
    [128, 85],
    [112, 100],
    [133, 100],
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

// Fit the silhouettes to the same entrance and baseline as the plot.
// Draw the pavement separately so the exported PNGs can be reused elsewhere.
export function drawCommerce(c, kind, level) {
  const cut = commercialCuts[kind]?.[level - 1];
  if (!sheet || !cut) return false;
  const [w, h, entrance = 88] = commercialFrames[kind][level - 1];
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
  c.fillRect(entrance - 12, 99, 24, 8);
  c.fillStyle = "#cd9359";
  c.fillRect(entrance - 12, 104, 24, 1.5);
  c.drawImage(sheet, ...cut, 88 - w / 2, 102 - h, w, h);
  // Extend the banquet hall's entrance across the narrow canal.
  if (kind === 5 && level === 5) {
    c.fillStyle = "#243751";
    c.fillRect(80, 95, 16, 8);
    c.fillStyle = "#fff8df";
    c.fillRect(82, 95, 12, 8);
    c.fillStyle = "#cd9359";
    c.fillRect(82, 99, 12, 1.5);
  }
  return true;
}
