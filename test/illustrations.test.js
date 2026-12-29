import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fates } from "../public/deck.js";
import { scenes, panorama, fateArt } from "../public/event-art.js";

test("event sheet has six distinct windows and both source and browser atlas", () => {
  const cells = scenes.map((id) => panorama(id).match(/style="([^"]+)"/)[1]);
  assert.equal(new Set(cells).size, 6);
  const src = readFileSync(
    new URL("../assets/events-source.png", import.meta.url),
  );
  assert.equal(src.readUInt32BE(16), 1536);
  assert.equal(src.readUInt32BE(20), 1024);
  const webp = readFileSync(new URL("../public/events.webp", import.meta.url));
  assert.equal(webp.toString("ascii", 8, 12), "WEBP");
});

test("every fate has a reaction canvas and a drawable foreground symbol", () => {
  for (const f of fates) {
    const html = fateArt(f);
    assert.match(html, /<canvas/);
    assert.match(html, /<i><svg/);
    assert.doesNotMatch(html, /undefined|NaN/, f.id);
  }
});

test("all 176 event positions resolve to a scene and a usable foreground", async () => {
  const { news, list } = await import("../public/story-data.js");
  const { illustration } = await import("../public/event-art.js");
  const md = readFileSync(
    new URL("../docs/event-art-backlog.md", import.meta.url),
    "utf8",
  );
  const rows = new Set(),
    used = new Set();
  function check(event, label) {
    const { scene, item } = illustration(event);
    assert.ok(Number.isInteger(scene) && scene >= 0 && scene < 40, label);
    assert.doesNotMatch(fateArt(event), /undefined|NaN|stageBay/, label);
    assert.ok(md.includes("| " + label + " |"), label);
    assert.ok(
      md
        .split("\n")
        .find((line) => line.startsWith("| " + label + " |"))
        .endsWith("`" + item + "` | " + scene + " |"),
      label,
    );
    used.add(scene);
    rows.add(label);
    return scene;
  }
  for (const f of fates) check(f, f.id);
  for (const [id, n] of Object.entries(news)) check({ id, story: n.id }, n.id);
  for (const s of list) {
    const event = { id: s.key, story: s.id, part: s.next ? 1 : 0 };
    const scene = check(event, s.id + (s.next ? "-1" : ""));
    if (s.next)
      for (const part of [2, 3])
        assert.equal(check({ ...event, part }, s.id + "-" + part), scene);
  }
  for (const id of ["vehicle_loss", "vehicle_gift"])
    for (const vehicle of ["ebike", "car"])
      check({ id, vehicle }, id + "_" + vehicle);
  assert.equal(rows.size, 176);
  assert.equal(used.size, 40);
  for (let i = 1; i <= 4; i++) {
    const png = readFileSync(
      new URL("../assets/stories-" + i + ".png", import.meta.url),
    );
    assert.deepEqual(
      [png.readUInt32BE(16), png.readUInt32BE(20)],
      [1254, 1254],
    );
  }
  const art = readFileSync(new URL("../public/stories.webp", import.meta.url));
  assert.equal(art.toString("ascii", 8, 12), "WEBP");
  assert.deepEqual([art.readUInt16LE(26), art.readUInt16LE(28)], [2000, 1960]);
});

test("a shield, a paid hospital claim and property insurance are distinct outcomes", async () => {
  const { illustration } = await import("../public/event-art.js");
  assert.deepEqual(illustration({ id: "fall", blocked: true }), {
    scene: 4,
    item: "shield",
  });
  assert.deepEqual(illustration({ id: "crash", covered: true }), {
    scene: 30,
    item: "insurance",
  });
  assert.deepEqual(
    illustration({ id: "property_damage", protectedLot: true }),
    { scene: 28, item: "property_insurance" },
  );
});
