import { pictogram, rarityNames } from "./icons.js";
import { landmark, landmarkId } from "./landmarks.js";
import { deck, cards } from "./deck.js";
import { cityFor, tiles, serviceDiceNames } from "./city.js";
import { protect, release, continueHint } from "./notices.js";
import {
  fateArt,
  drawReaction,
  illustration,
  storyBackdrop,
} from "./event-art.js";
import { valueOfLot } from "./auction.js";

// Keep the small inspection target separate from the dismissible card.
function summary(c, esc) {
  if (!c.result) return "";
  const items = (c.items ?? []).map((id) => deck[cards[id]]).filter(Boolean);
  const lines = [];
  const b = c.basis;
  if (b) {
    lines.push(
      `${b.label}为 ${b.value} 元。按 ${b.pct}% 计算，不足 1 元的部分舍去，最多 ${b.cap} 元。`,
    );
    if (b.limit < b.amount)
      lines.push(`当时只有 ${b.limit} 元存款，实际扣款不超过这笔存款。`);
  }
  for (const item of items)
    lines.push(
      `${item.name} · ${rarityNames[item.tier]} · ${item.timing}。${item.description}`,
    );
  if (c.odds) lines.push(c.odds);
  if (c.extra) lines.push(c.extra);
  const result = items.map((i) => pictogram(i.id)).join("") + esc(c.result);
  if (!lines.length)
    return c.title && c.level
      ? `<div class="serviceResult">${result}</div>`
      : "<strong>" + result + "</strong>";
  return `<span class="resultNote"><span class="resultValue" tabindex="0">${result}</span><button class="noteToggle" type="button" aria-expanded="false">详情</button><span class="resultInfo" role="tooltip">${lines.map((x) => "<span>" + esc(x) + "</span>").join("")}</span></span>`;
}
// Keep secondary explanations readable on touch without dismissing the receipt.
for (const el of document.querySelectorAll("#bulletin,#dialog")) {
  el.addEventListener("click", (e) => {
    const toggle = e.target.closest(".noteToggle");
    if (!toggle && !e.target.closest(".noteToggle[aria-expanded=true] + .resultInfo")) return;
    e.stopImmediatePropagation();
    if (!toggle) return;
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "收起" : "详情";
    if (open) toggle.nextElementSibling.scrollIntoView({block:"nearest"});
  });
}
function serviceArt(s, esc) {
  if (s.dish)
    return `<div class="mealArt" role="img" aria-label="${esc(s.dish)}" style="--scene:${(s.level - 1) * 20}%;--food:${(s.die - 1) * 20}%"><i></i></div>`;
  if (s.hotelScene) {
    const room = s.hotelScene === "room";
    return `<div class="hotelArt" role="img" aria-label="${s.level} 级酒店${room ? "客房" : "大堂"}" style="background-position:${room ? 100 : 0}% ${(s.level - 1) * 25}%"></div>`;
  }
  return '<canvas class="venuePic" width="264" height="174"></canvas>';
}
const box = document.querySelector("#bulletin");
let pending = [],
  seen = new Set(),
  active = null,
  task,
  storage = "";
export const readCards = () => [...seen];
export function resetCards(g, p, room, read = []) {
  const scope = room ? "bay-read/" + room + "/" + p.id + "/" + g.matchId : "";
  if (scope && scope === storage) return;
  clearTimeout(task);
  hideCard();
  active = null;
  pending = [];
  restoredPolicy = p.policy?.day;
  restoredService = p.serviceNotice?.key;
  restoredExam = p.exam?.day;
  storage = scope;
  seen = new Set(
    storage ? JSON.parse(sessionStorage.getItem(storage) || "[]") : read,
  );
}
function remember(key) {
  seen.add(key);
  if (seen.size > 80) seen.delete(seen.values().next().value);
  if (storage) sessionStorage.setItem(storage, JSON.stringify([...seen]));
}
function hideCard() {
  release(box);
  if (box.open) box.close();
  if (box.matches(":popover-open")) box.hidePopover();
}
function closeCard() {
  if (!active) return;
  remember(active.key);
  if (active.building?.rewardSeq)
    document.dispatchEvent(new Event("serviceRead"));
  if (!storage) document.dispatchEvent(new Event("readStory"));
  if (active.target != null && pending[0]?.target == null) showWork(null);
  active = null;
  hideCard();
  pump();
  receiptChange();
}
box.onclick = (e) => {
  if (e.defaultPrevented) return;
  e.stopPropagation();
  closeCard();
};
box.oncancel = (e) => {
  e.preventDefault();
  closeCard();
};
function pump() {
  clearTimeout(task);
  if (!active && !pending.length) return;
  if (document.hidden) return;

  const pause =
    moving ||
    document.querySelector("#offer:not([hidden]),#proposal:not([hidden])") ||
    document.querySelector(
      "dialog[open]:not(#bulletin,[data-page=result]),#publicSale:not([hidden]),#noticeDay:not([hidden]),#bar.newDay",
    );
  if (pause) {
    if (active) {
      pending.unshift(active);
      active = null;
      hideCard();
    }

    return;
  }
  if (!active) {
    const next = pending[0];
    if (next.delay) {
      next.start ??= performance.now() + next.delay;
      const wait = next.start - performance.now();
      if (wait > 0) {
        task = setTimeout(pump, Math.ceil(wait));
        return;
      }
    }
    if (next.die) {
      next.revealAt ??= performance.now() + serviceDice(next.die, next.label);
      const left = next.revealAt - performance.now();
      if (left > 0) {
        task = setTimeout(pump, Math.ceil(left));
        return;
      }
    }
    if (next.target != null) {
      next.showAt ??=
        performance.now() + showWork(next.target, !!next.building);
      const wait = next.showAt - performance.now();
      if (wait > 0) {
        task = setTimeout(pump, Math.ceil(wait));
        return;
      }
    }
    active = pending.shift();

    box.removeAttribute("popover");
    box.className = "tone" + active.tone;
    box.classList.toggle("workReceipt", active.target != null);
    box.innerHTML = active.html;

    const c = box.querySelector("canvas");
    if (active.building) {
      const { kind, level } = active.building;
      c.dataset.art = landmarkId(kind, level);
      c.getContext("2d").drawImage(
        landmark(kind, level),
        0,
        0,
        c.width,
        c.height,
      );
    } else if (c) drawReaction(c, active.role, active.tone);
    box.showModal();
    box.focus({ preventScroll: true });
    box.scrollTop = 0;
    protect(box);
  }
}
// Priority windows can open between snapshots. Return the unread card to
// the head of the queue without polling while the player reads.
const priority = new MutationObserver(() => {
  if (active || pending.length) pump();
});
for (const el of document.querySelectorAll(
  "#offer,#proposal,#bar,#noticeDay,#publicSale,dialog:not(#bulletin)",
)) {
  priority.observe(el, {
    attributes: true,
    attributeFilter: ["hidden", "open", "class", "data-page"],
  });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(task);

    return;
  }
  pump();
});
function push(row) {
  if (
    !seen.has(row.key) &&
    active?.key !== row.key &&
    !pending.some((a) => a.key === row.key)
  ) {
    pending.push(row);
    if (row.receipt) receiptChange();
  }
}
function label(c) {
  return c.player
    ? "海湾快讯 · 第 " + c.day + " 天 · " + c.player
    : c.part
      ? "街坊连载 · " + c.part + " / 3"
      : "命运 · " +
        ["常见", "稀有", "罕见"][c.tier ?? 0] +
        " · " +
        ["幸运", "厄运", "普通"][c.tone];
}
import { fx, quiet } from "./motion.js";
import { serviceDice, showWork } from "./map.js";
import { insuranceStatus } from "./insurance.js";
let restoredPolicy, restoredService, restoredExam;
export const receiptPending = () =>
  !!active?.receipt || pending.some((x) => x.receipt);
const receiptChange = () => document.dispatchEvent(new Event("receiptChange"));
import { degrees } from "./visits.js";
let moving = false;
export function announce(g, p, esc, blocked = false) {
  moving = blocked;
  const messages = [...(p.warnings || [])];
  (p.eventNotices || []).forEach((msg, i) =>
    push({
      key: `event/${g.round}/${i}`,
      tone: 0,
      html: `<b>街坊来信</b><p>${esc(msg)}</p>${continueHint}`,
    }),
  );
  const slip = p.rentSlip;
  if (slip?.large && !slip.atBank && slip.day === g.round) {
    const rows = slip.parts
      .map(
        ([site, amount], i) =>
          `<div><span>${g.board[site].name} · ${i ? "同一房东的同街房产，收一半" : "你停在这里，收全额"}</span><b>¥ ${amount}</b></div>`,
      )
      .join("");
    push({
      key: slip.key,
      tone: 1,
      html: `<small>${cityFor(g).name}市 · 过路费账单</small><h2>已付给 ${esc(g.players[slip.owner].name)}　¥ ${slip.amount.toLocaleString()}</h2><section class="tollRows">${rows}${slip.card ? `<div>${slip.card}<b>−¥ ${slip.total - slip.amount}</b></div>` : ""}</section><strong>现金　${slip.before.toLocaleString()} → ${slip.after.toLocaleString()}</strong>${continueHint}`,
    });
  }
  const policy = p.policy;
  if (policy?.until && policy.day >= g.round - 1) {
    const { day, die, premium, days, start, until } = policy;
    const renewed = start > day;
    push({
      key: "insurance/" + day,
      receipt: true,
      label: "投保骰",
      delay:
        !quiet() &&
        day !== restoredPolicy &&
        (p.deal?.day === day || slip?.day === day)
          ? 1650 / fx.speed
          : 0,
      die: day === restoredPolicy ? null : die,
      tone: 0,
      html: `<div class="charged"><small>海湾保险 · 第 ${day} 天</small><span>${"⚀⚁⚂⚃⚄⚅"[die - 1]}</span><b>掷出 ${die} 点，${renewed ? "续保" : "投保"} ${days} 天</b><p>已付保费 ${premium} 元现金。${renewed ? `新保期接在原保期后，从第 ${start} 天开始。` : `从第 ${start} 天开始生效。`}</p><strong>${insuranceStatus(g.round, until)}</strong></div>${continueHint}`,
    });
  }
  if (p.workReport?.day === g.round) {
    p.workReport.lines.forEach((line, i) =>
      push({
        key: `work/${g.round}/${i}`,
        target: p.workReport.targets?.[i],
        receipt: true,
        tone: 2,
        html: `<small>建筑公司 · 第 ${g.round} 天</small><h2>你的施工订单</h2><p>${esc(line)}</p>${continueHint}`,
      }),
    );
  }
  if (p.serviceNotice?.day >= g.round - 1) {
    const s = p.serviceNotice;
    push({
      key: s.key,
      target: s.target,
      receipt: true,
      label: serviceDiceNames[s.kind],
      die: s.key === restoredService ? null : s.die,
      tone: 2,
      building: s.dish || s.hotelScene ? null : s,
      html: `${serviceArt(s, esc)}
        <small>${esc(s.name)} · ${s.level} 级${esc(s.title)}${s.die ? " · " + serviceDiceNames[s.kind] + " " + s.die + " 点" : ""}</small>
        <h2>${esc(s.headline)}</h2>
        <section class="visitReceipt">${summary(s, esc)}<p class="paid">${esc(s.payment)}</p></section>${continueHint}`,
    });
  }
  if (p.exam?.day >= g.round - 1) {
    const { level, die, points, chance, passed } = p.exam;
    push({
      key: "exam/" + p.exam.day,
      receipt: true,
      label: "学习骰",
      die: p.exam.day === restoredExam ? null : die,
      tone: 0,
      html: `<div class="charged"><small>${cityFor(g).name}夜校 · 林老师的成绩单</small><h2>${die ? (passed ? "恭喜你升学了！" : "这次没通过，进度已保留") : "你已读完博士，今天回校分享经验"}</h2>${die ? `<p>你掷出了 ${die} 点，学习进度达到 ${points} 点。这次有 ${chance}% 的机会升学。</p><p>${passed ? "升学后，学习进度从 0 点重新算。" : "下次来夜校，从这次的进度接着学。"}</p>` : ""}<strong>${degrees[level]} · 每周补贴 ¥${level * 100}</strong></div>${continueHint}`,
    });
  }
  if (p.charge?.day === g.round + 1) {
    const { steps, fee, day } = p.charge;
    push({
      key: "charge/" + g.round,
      tone: 0,
      html: `<div class="charged"><span>${"⚀⚁⚂⚃⚄⚅"[steps - 1]}</span><b>充电站 · 掷出 ${steps} 点</b><p>你付了 ${fee} 元现金充电。</p><strong>第 ${day} 天，你有车就能多走 ${steps} 步</strong></div>${continueHint}`,
    });
  }
  if (p.wreck?.day === g.round) messages.push(p.wreck.result);
  if (p.swapNotice?.day === g.round) messages.push(p.swapNotice.result);
  for (const c of [
    ...(g.headlines || []).filter(
      (n) => n.day === g.round && n.audience?.includes(p.id),
    ),
    ...(p.journal || []).filter((c) => c.day === g.round).reverse(),
  ]) {
    if (c.id === "property_swap" && g.swap) continue;
    const html =
      fateArt(c) +
      "<small>" +
      esc(label(c)) +
      (c.player
        ? " · 个人奇遇"
        : c.part > 1
          ? " · 续篇"
          : c.trigger != null && c.trigger !== p.id
            ? " · " + esc(g.players[c.trigger].name) + " 触发"
            : c.bath
              ? " · 大澡堂"
              : " · 停在命运格") +
      "</small><b>" +
      esc(c.title) +
      "</b>" +
      (c.previous
        ? '<p class="previous">上回 · ' + esc(c.previous) + "</p>"
        : "") +
      "<p>" +
      esc(c.body) +
      "</p>" +
      summary(c, esc) +
      continueHint;
    push({
      key: c.key,
      receipt: p.landingReceipt === c.key,
      html,
      tone: c.blocked || c.protectedLot || (c.covered && c.player) ? 2 : c.tone,
      role: c.role ?? p.role,
    });
  }
  for (const [group, rows] of [
    ["city", g.announcements],
    ["self", messages],
  ]) {
    if (rows.length)
      push({
        key: group + "/" + g.round + "/" + rows.join("|"),
        html:
          `<b>${group === "city" ? "全城公告" : "与你有关的消息"}</b>` +
          rows.map((s) => `<p>${esc(s)}</p>`).join("") +
          continueHint,
        tone: 0,
      });
  }
  // Let synchronous landing decisions open first.
  if (!active && pending.length) {
    clearTimeout(task);
    task = setTimeout(pump, 0);
  }
}
export function archive(g, p, esc) {
  const rows = [...(p.journal || []), ...(g.headlines || [])].sort(
    (a, b) => b.day - a.day,
  );
  return rows.length
    ? '<details class="journal"><summary>街坊故事 · ' +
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
              "<br>" +
              summary(c, esc) +
              "</p>",
          )
          .join("") +
        "</details>"
    : "";
}
let lastChips;
export function eventBar(g, p, esc) {
  const bar = document.querySelector("#eventBar"),
    swap = document.querySelector("#proposal"),
    s = g.swap;
  const chips = [];
  function chip(title, start, end, details) {
    const left =
      g.round < start ? "明日开始" : "余 " + (end - g.round + 1) + " 天";
    chips.push(
      `<span tabindex="0">${esc(title)} · ${left}<em>第 ${start}～${end} 天<br>${esc(details)}</em></span>`,
    );
  }
  if (g.reverseDay)
    chip(
      "全城掉头",
      g.reverseDay,
      g.reverseDay,
      "明天，停在直路上的玩家会沿原路返回。停在岔路口的玩家仍可选路。",
    );
  if (g.airdrop)
    chip(
      "烟花空投",
      g.airdrop.start,
      g.airdrop.end,
      g.airdrop.items
        .map(
          (x) =>
            tiles[tiles[x.pos].parcel].name + " · " + deck[cards[x.card]].name,
        )
        .join("　"),
    );
  const policy = g.policy;
  if (policy) {
    const kind = { build: "建设费", shop: "商业费", rent: "租金" }[policy.type];
    chip(
      policy.name +
        " · " +
        kind +
        (policy.pct > 0 ? " +" : " ") +
        policy.pct +
        "%",
      g.policyDay,
      policy.end,
      policy.label,
    );
  }
  if (g.relay)
    chip(
      g.relay.visits.length ? "灯塔接力 · 等待搭档" : "灯塔接力",
      g.relay.start,
      g.relay.end,
      "两名玩家分别停在不同城区住宅，全员各得一件普通道具。",
    );
  if (p.postcard >= g.round)
    chip(
      "公园盖章 +350",
      p.postcard - 4,
      p.postcard,
      "下次停在公园时，你会多领 350 元现金。只能领一次。",
    );
  const content = g.sale ? "" : chips.join("");
  if (lastChips !== content) {
    lastChips = content;
    bar.innerHTML = content;
    document.querySelector("#bar").classList.toggle("hasNotices", !!content);
  }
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
      "<br>原街道房产数 " +
      count(t) +
      "→" +
      (count(t) - 1) +
      " · 新街道房产数 " +
      count(lots[1 - i]) +
      "→" +
      (count(lots[1 - i]) + 1)
    );
  });
  swap.innerHTML =
    storyBackdrop(illustration({ id: "property_swap" }).scene) +
    "<b>" +
    esc(g.players[s.ids[0]].name) +
    " 抽中命运 · 地产互换</b><p>你们都同意，才会交换下面两处地产。双方不用补差价。有人拒绝或超时，地产就留在原主手里。</p> <small data-time='" +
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
              (n ? "同意互换" : "不换") +
              "</button>",
          )
          .join(" "));
}
