// x,y,w,h in coast.png. Rows are intentionally trimmed independently.
export const cuts = [
  [16, 45, 381, 363],
  [441, 3, 366, 405],
  [831, 42, 421, 359],
  [39, 425, 344, 413],
  [434, 412, 387, 423],
  [866, 420, 370, 410],
  [1, 887, 415, 350],
  [431, 838, 389, 413],
  [865, 847, 372, 404],
];
// One row per district, in level order. Coordinates in the original texture.
export const neighborhoods = [
  [
    [38, 211, 217, 143],
    [308, 138, 231, 216],
    [585, 121, 300, 234],
    [921, 78, 275, 277],
    [1247, 9, 241, 345],
  ],
  cuts,
  [
    [37, 517, 221, 189],
    [293, 468, 241, 238],
    [569, 455, 321, 251],
    [914, 414, 289, 292],
    [1247, 357, 245, 349],
  ],
  [
    [37, 882, 216, 132],
    [301, 804, 248, 211],
    [569, 803, 326, 212],
    [900, 769, 307, 246],
    [1237, 707, 262, 308],
  ],
];
let coast, districts;
export function loadAtlas(redraw) {
  function load(key) {
    const img = new Image();
    img.onload = redraw;
    img.src = window.seaside?.[key] || key + ".png";
    return img;
  }
  coast = load("coast");
  districts = load("districts");
}
function stamp(c, img, clip, x, y, width, height) {
  if (!img?.naturalWidth) return false;
  c.drawImage(img, ...clip, x - width / 2, y - height, width, height);
  return true;
}
export function scenery(c, index, x, y, width) {
  const clip = cuts[index];
  return stamp(c, coast, clip, x, y, width, (width * clip[3]) / clip[2]);
}
// Cache only powers of two, never a new bitmap for every wheel tick.
const levels = new Map();
function house(img, clip, pixels) {
  if (!img?.naturalWidth) return null;
  let chain = levels.get(clip);
  if (!chain) {
    const [, , w, h] = clip;
    const source = document.createElement("canvas");
    source.width = w;
    source.height = h;
    source.getContext("2d").drawImage(img, ...clip, 0, 0, w, h);
    chain = [source];
    levels.set(clip, chain);
  }
  let layer = chain[0];
  for (let i = 1; layer.width >= 2 * Math.max(16, pixels); i++) {
    if (!chain[i]) {
      const smaller = document.createElement("canvas");
      smaller.width = Math.ceil(layer.width / 2);
      smaller.height = Math.ceil(layer.height / 2);
      const ctx = smaller.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(layer, 0, 0, smaller.width, smaller.height);
      chain.push(smaller);
    }
    layer = chain[i];
  }
  return layer;
}
export function building(c, d, lv, x, y, w, h, flip = false) {
  const clip = neighborhoods[d][lv - 1];
  const width = Math.min(w, (h * clip[2]) / clip[3]);
  const bitmap = house(
    d === 1 ? coast : districts,
    clip,
    width * Math.abs(c.getTransform().a),
  );
  if (!bitmap) return false;
  const height = (width * clip[3]) / clip[2];
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.drawImage(bitmap, -width / 2, -height, width, height);
  c.restore();
  return true;
}
