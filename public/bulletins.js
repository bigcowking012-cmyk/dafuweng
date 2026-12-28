import { fateArt, drawReaction } from "./event-art.js";
import { valueOfLot } from "./auction.js";

const box = document.querySelector("#bulletin");
let pending = [],
  seen = new Set(),
  active = null,
  task,
  storage = "";
export function resetCards(g, p, room) {
  clearTimeout(task);
  box.hidePopover();
  active = null;
  pending = [];
  storage = room ? "bay-read/" + room + "/" + p.id : "";
  if (g.round === 1 && storage && !p.fate && !g.headlines)
    sessionStorage.removeItem(storage);
  seen = new Set(
    storage ? JSON.parse(sessionStorage.getItem(storage) || "[]") : [],
  );
}
function remember(key) {
  seen.add(key);
  if (seen.size > 80) seen.delete(seen.values().next().value);
  if (storage) sessionStorage.setItem(storage, JSON.stringify([...seen]));
}
function closeCard() {
  if (!active) return;
  remember(active.key);
  active = null;
  box.hidePopover();
  clearTimeout(task);
  pump();
}
let pressed = false;
box.onpointerdown = () => {
  pressed = performance.now() >= active?.at + 1500;
};
box.onclick = (e) => {
  e.stopPropagation();
  if (e.target.closest("details")) return;
  if ((!e.detail || pressed) && performance.now() >= active?.at + 1500)
    closeCard();
};
function pump() {
  clearTimeout(task);
  if (!active && !pending.length) return;
  const pause =
    document.hidden ||
    document.querySelector(
      "dialog[open]:not([data-page=result]),#publicSale:not([hidden]),#offer:not([hidden]),#noticeDay:not([hidden])",
    );
  if (pause) {
    if (active) {
      pending.unshift(active);
      active = null;
      box.hidePopover();
    }
    task = setTimeout(pump, 250);
    return;
  }
  if (!active) {
    active = pending.shift();
    active.at = performance.now();
    pressed = false;
    box.className = "tone" + active.tone;
    box.innerHTML = active.html;
    const c = box.querySelector("canvas");
    if (c) drawReaction(c, active.role, active.tone);
    box.showPopover();
  }
  if (performance.now() - active.at >= active.duration) return closeCard();
  task = setTimeout(pump, 160);
}
function push(row) {
  if (
    !seen.has(row.key) &&
    active?.key !== row.key &&
    !pending.some((a) => a.key === row.key)
  )
    pending.push(row);
}
function label(c) {
  return c.player
    ? "海湾快讯 · 第 " + c.day + " 天 · " + c.player
    : c.part
      ? "晴港连载 · " + c.part + " / 3"
      : "命运 · " +
        ["常见", "稀有", "罕见"][c.tier ?? 0] +
        " · " +
        ["幸运", "厄运", "普通"][c.tone];
}
export function announce(g, p, esc) {
  const messages = [...g.announcements, ...(p.warnings || [])];
  if (p.swapNotice?.day === g.round) messages.push(p.swapNotice.result);
  for (const c of [
    ...(g.headlines || []).filter(
      (n) => n.day === g.round - 1 || (g.over && n.day === g.round),
    ),
    ...(p.journal || []).filter((c) => c.day === g.round).reverse(),
  ]) {
    const html =
      fateArt(c) +
      "<small>" +
      esc(label(c)) +
      "</small><b>" +
      esc(c.title) +
      "</b>" +
      (c.previous
        ? "<details><summary>前情提要</summary>" +
          esc(c.previous) +
          "</details>"
        : "") +
      "<p>" +
      esc(c.body) +
      "</p>" +
      (c.result ? "<strong>" + esc(c.result) + "</strong>" : "") +
      '<button aria-label="关闭事件">×</button>';
    push({
      key: c.key,
      html,
      tone: c.tone,
      role: c.role ?? p.role,
      duration: c.player ? 5000 : 6000,
    });
  }
  if (messages.length)
    push({
      key: "msg/" + g.round + "/" + messages.length,
      html: "<b>海湾动态</b>" + messages.map(esc).join("<br>"),
      tone: 0,
      duration: 4200,
    });
  if (!active && pending.length) pump();
}
export function archive(g, p, esc) {
  const rows = [...(p.journal || []), ...(g.headlines || [])].sort(
    (a, b) => b.day - a.day,
  );
  return rows.length
    ? '<details class="journal"><summary>晴港故事 · ' +
        rows.length +
        " 条</summary>" +
        rows
          .map(
            (c) =>
              "<p><b>第 " +
              c.day +
              " 天 · " +
              esc(c.title) +
              (c.part ? " · " + c.part + "/3" : "") +
              "</b><br>" +
              esc(c.body) +
              "<br><strong>" +
              esc(c.result || "") +
              "</strong></p>",
          )
          .join("") +
        "</details>"
    : "";
}
export function eventBar(g, p, esc) {
  const bar = document.querySelector("#eventBar"),
    swap = document.querySelector("#proposal"),
    s = g.swap;
  const chips = [];
  if (g.policy)
    chips.push(g.policy.label + " · 剩" + (g.policy.end - g.round + 1) + "天");
  if (g.relay)
    chips.push(
      "点亮灯塔 · " +
        (g.relay.visits.length
          ? "等另一人在不同区落脚"
          : "两人在不同区住宅落脚") +
        " · 至第" +
        g.relay.end +
        "天",
    );
  if (p.postcard >= g.round)
    chips.push("公园盖章 +350 · 至第" + p.postcard + "天");
  if (p.released?.day === g.round && !p.roll)
    chips.push(
      { hospital: "出院", police: "解除拘留", hotel: "退房" }[p.released.type] +
        " · 从门口出发",
    );
  bar.textContent = g.sale ? "" : chips.join("　/　");
  swap.hidden = !s?.ids.includes(p.id) || g.sale || p.ready;
  if (swap.hidden) return;
  const lots = s.sites.map((i) => g.board[i]);
  const summaries = lots.map((t, i) => {
    const count = (a) =>
      g.board.filter((x) => x.owner === t.owner && x.street === a.street)
        .length;
    return (
      esc(g.players[t.owner].name) +
      " · " +
      t.name +
      " Lv." +
      t.lv +
      " · ¥" +
      valueOfLot(t) +
      "<br>原街 " +
      count(t) +
      "→" +
      (count(t) - 1) +
      " · 新街 " +
      count(lots[1 - i]) +
      "→" +
      (count(lots[1 - i]) + 1)
    );
  });
  swap.innerHTML =
    "<b>地产互换 · 不补差价</b> <small data-time='" +
    s.end +
    "'></small><p>" +
    summaries.join("</p><p>") +
    "</p>" +
    (s.voted || s.votes?.[s.ids.indexOf(p.id)] != null
      ? "已答复，等待结果"
      : [1, 0]
          .map(
            (n) =>
              '<button data-cmd="swap:' +
              n +
              '" data-offer="' +
              s.end +
              '">' +
              (n ? "同意互换" : "保留原地") +
              "</button>",
          )
          .join(" "));
}
