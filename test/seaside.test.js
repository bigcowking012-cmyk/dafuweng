import test from "node:test";
import assert from "node:assert/strict";
import { street, points, front } from "../sample/street.js";
import { cost, fee } from "../public/city.js";
test("seaside sample: only buy once, revisit to build, no repeated debit", () => {
  const s = street(),
    price = s.current.price,
    cash = s.p.cash;
  assert.deepEqual(
    s.lots.map((t) => t.lv),
    [0, 1, 2, 3, 4, 5],
  );
  assert.equal(s.offer().op, "buy");
  assert(!s.confirm("build"));
  assert(s.confirm("buy"));
  assert.equal(s.current.owner, 0);
  assert(!s.confirm("buy"));
  assert(!s.confirm("build"));
  assert.equal(s.p.cash, cash - price);
  s.arrive(2);
  assert(!s.offer());
  s.arrive(3);
  const charge = cost(s.current);
  assert(s.confirm("build"));
  assert(!s.confirm("build"));
  assert.equal(s.current.lv, 1);
  assert.equal(s.p.cash, cash - price - charge);
});
test("seaside sample: signed rent uses the same street and ownership, five is the cap", () => {
  const s = street(),
    before = s.p.cash;
  const expected = fee(s.lots[3]) + Math.round(fee(s.lots[5]) / 2);
  assert.equal(s.arrive(6), expected);
  assert.equal(s.p.cash, before - expected);
  assert.equal(s.g.players[1].cash, before + expected);
  assert(!s.offer());
  s.arrive(7);
  assert(s.confirm("build"));
  s.arrive(9);
  s.arrive(7);
  assert.equal(s.current.lv, 5);
  assert(!s.offer());
  assert.deepEqual(
    s.lots.map((l) => l.parcel),
    front,
  );
});
test("seaside sample: walking and bouncing at the two piers never skips a point", (ctx) => {
  const s = street();
  const random = ctx.mock.method(Math, "random", () => 0);
  for (const r of [0, 1]) {
    random.mock.mockImplementation(() => r);
    for (const i of points.keys()) {
      s.arrive(i);
      const route = s.roll(6);
      assert.equal(route.length, 6);
      route.forEach((v, j) => {
        assert(points[v]);
        assert.equal(Math.abs(v - (j ? route[j - 1] : i)), 1);
      });
    }
  }
});
