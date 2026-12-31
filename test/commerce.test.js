import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { commercialCuts } from "../public/commerce.js";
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
