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

test("all 172 event slots have an art backlog entry and all news icons render", async () => {
  const { news, list } = await import("../public/story-data.js");
  const md = readFileSync(
    new URL("../docs/event-art-backlog.md", import.meta.url),
    "utf8",
  );
  assert.equal(md.match(/\| 待绘制 \|/g)?.length, 172);
  for (const [id, n] of Object.entries(news)) {
    assert(md.includes("| " + n.id + " |"));
    assert.match(fateArt({ id, tone: 1 }), /<i><svg/);
  }
  for (const s of list)
    assert(md.includes("| " + s.id + (s.next ? "-1" : "") + " |"));
});
