// The server already knows the destination while the local pawn is walking.
export function landingGroups(players, points, anim, now) {
  const groups = new Map();
  for (const p of players) {
    const a = anim[p.id],
      q = points[p.id];
    const moving = p.remaining || q.moving || (a?.route?.length && now < a.end);
    const key = moving
      ? "walking/" + p.id
      : (q.indoors ? "inside/" : "road/") + p.pos;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p.id);
  }
  return groups;
}
export function stationOffset(n, rank) {
  const cols = n <= 4 ? 2 : 3,
    row = Math.floor(rank / cols),
    count = Math.min(cols, n - row * cols);
  return [
    ((rank % cols) - (count - 1) / 2) * (n > 6 ? 1.08 : 0.98),
    (row - (Math.ceil(n / cols) - 1) / 2) * (n > 6 ? 1.12 : 1.02),
  ];
}
