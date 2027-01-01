import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { commercialCuts, commercialFrames } from "../public/commerce.js";
import { businesses } from "../public/city.js";

test("all seven businesses have five distinct, non-overlapping sprite cells", () => {
  const source = readFileSync(
    new URL("../assets/commerce-source.png", import.meta.url),
  );
  const webp = readFileSync(
    new URL("../public/commerce.webp", import.meta.url),
  );
  const w = source.readUInt32BE(16),
    h = source.readUInt32BE(20);
  assert.equal(webp.toString("ascii", 12, 16), "VP8X");
  assert.equal(webp.readUIntLE(24, 3) + 1, w);
  assert.equal(webp.readUIntLE(27, 3) + 1, h);
  assert.ok(webp[20] & 16, "the browser atlas needs alpha");
  assert.equal(commercialCuts.length, businesses.length);
  const used = [];
  for (const row of commercialCuts) {
    assert.equal(row.length, 5);
    for (const [x, y, a, b] of row) {
      assert.ok(x >= 0 && y >= 0 && a > 0 && b > 0 && x + a <= w && y + b <= h);
      for (const [u, v, c, d] of used)
        assert.ok(x >= u + c || u >= x + a || y >= v + d || v >= y + b);
      used.push([x, y, a, b]);
    }
  }
});

test("each new tier grows in area and keeps the facade and steps on the plot", () => {
  assert.equal(commercialFrames.length, businesses.length);
  for (const [id, row] of commercialFrames.entries()) {
    assert.equal(row.length, commercialCuts[id].length);
    let area = 0;
    for (const [w, h, door = 88] of row) {
      assert.ok(w <= 166 && h <= 100 && w > 0 && h > 0);
      assert.ok(Math.abs(88 - door) + 12 < w / 2);
      assert.ok(w * h > area, businesses[id][0]);
      area = w * h;
    }
  }
});
