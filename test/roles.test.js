import test from "node:test";
import assert from "node:assert/strict";
import { freeRole, roles } from "../public/roles.js";
import { game, view } from "../public/game.js";

test("six seats get different characters even when the same role is requested", () => {
  const seats = [];
  for (let i = 0; i < 6; i++) {
    const role = freeRole(seats, 3);
    assert.ok(roles[role]);
    seats.push({ role });
  }
  assert.equal(seats[0].role, 3);
  assert.equal(new Set(seats.map((p) => p.role)).size, 6);
  assert.equal(new Set(roles.map((r) => r.color)).size, 6);
});
test("role selection is public and independent of player seat, name and starting balance", () => {
  const ids = [5, 3, 2, 4, 1, 0];
  const names = ids.map((_, i) => "好友" + i);
  const g = game(names, 300, ids);
  for (let i = 0; i < 6; i++) {
    const players = view(g, i).players;
    assert.deepEqual(
      players.map((p) => p.role),
      ids,
    );
    assert.deepEqual(
      players.map((p) => p.name),
      names,
    );
    assert.equal(players[i].id, i);
    assert.equal(players[i].cash, players[0].cash);
    assert.equal(players[i].bank, players[0].bank);
  }
});
