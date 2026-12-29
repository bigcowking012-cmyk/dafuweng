import test from "node:test";
import assert from "node:assert/strict";
import { liveSubject } from "../public/television.js";

const players = [{ id: 0, stay: { type: "hospital" } }, { id: 1 }, { id: 2 }];
const idle = {};
const walking = { moving: true };

test("room TV follows another player and holds the shot during simultaneous moves", () => {
  const pick = (points, previous) =>
    liveSubject(players, 0, points, previous).id;
  assert.equal(pick([walking, idle, idle]), 1);
  assert.equal(pick([idle, idle, walking], 1), 2);
  assert.equal(pick([idle, walking, walking], 2), 2);
  assert.equal(pick([idle, walking, idle], 2), 1);
  assert.equal(pick([idle, idle, idle], 2), 2);
});

test("room TV returns to the street when its subject goes indoors", () => {
  const cast = players.map((p) => ({ ...p }));
  const points = [idle, idle, idle];
  cast[1].stay = { type: "police" };
  assert.equal(liveSubject(cast, 0, points, 1).id, 2);
  cast[2].stay = { type: "hotel" };
  assert.equal(liveSubject(cast, 0, points, 2).id, 2);
  assert.equal(liveSubject(cast, 1, points, 1).id, 0);
});
