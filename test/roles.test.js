import test from "node:test";
import assert from "node:assert/strict";
import { freeRole, roles } from "../public/roles.js";
import { setupGame as game, view } from "../public/game.js";

test("six seats get different characters even when the same role is requested", () => {
  const seats = [];
  for (let i = 0; i < 6; i++) {
    const role = freeRole(seats, 3);
    assert.ok(roles[role]);
    seats.push({ role });
  }
  assert.equal(seats[0].role, 3);
  assert.equal(new Set(seats.map((p) => p.role)).size, 6);
  assert.equal(new Set(roles.map((r) => r.color)).size, roles.length);
});
test("role selection is public and independent of player seat, name and starting balance", () => {
  const ids = [5, 6, 7, 8, 9, 0];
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

test("the harbor and canal characters are selectable without changing legacy IDs", () => {
  assert.deepEqual(
    roles.map((r) => r.name),
    [
      "钱多多",
      "苏小满",
      "阿浪",
      "林小芽",
      "陆先生",
      "铁大力",
      "沈星帆",
      "胡椒叔",
      "夏泡泡",
      "阿镜","谢得子","陶小釉","丁灯",
    ],
  );
  const seats = [
    { role: 0 },
    { role: 1 },
    { role: 2 },
    { role: 3 },
    { role: 4 },
  ];
  for (let id = 6; id < roles.length; id++) assert.equal(freeRole(seats, id), id);
});
