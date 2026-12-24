import {
  game,
  act,
  bot,
  settle,
  tiles,
  worth,
  market,
  goods,
  capacity,
  held,
  reserve,
  rent,
  due,
  upgrade,
} from "./game.js";
import { draw, paint, colors } from "./art.js";
const $ = (s) => document.querySelector(s);
const html = (s, x) => {
  $(s).innerHTML = x;
  $(s).querySelectorAll("canvas[data-art]").forEach(draw);
};
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (x) => x.toLocaleString("en-US");
const money = (x) => "¥ " + fmt(x);
const paths = {
  friends:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 1-.01 8 4 4 0 0 1 .01-8M16 4a4 4 0 0 1 0 7m2 4q5 0 4 6",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 .3-1 2m0 3h.01",
  bank: "M2 9h20L12 3 2 9Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20",
  factory: "M3 21V4h4l1 8 6-4v4l7-4v13H3Zm5-5v1m4-1v1m4-1v1",
  crown: "M3 6l5 5 4-7 4 7 5-5-2 12H5L3 6Zm3 15h12",
  news: "M3 12h4l13-7v14L7 15H3zm4 3 2 6h3l-2-5M16 8v9",
  check: "M4 12l5 5L21 5",
  book: "M5 4h15v16H5q-2 0-2-2V6q0-2 2-2Zm-2 14q0-2 2-2h15M8 8h7",
  trophy:
    "M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H2q0 8 6 8m9-8h5q0 8-6 8m-4 1v6m-5 1h10",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  coin: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 8l3 4 3-4m-6 5h6m-3-1v5",
};
const icon = (name) =>
  '<svg viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
const btn = (text, cmd, cls = "", off = false) =>
  '<button data-cmd="' +
  cmd +
  '" class="' +
  cls +
  '" ' +
  (off ? "disabled" : "") +
  ">" +
  text +
  "</button>";
const pet = (i) => '<canvas data-art="pet' + i + '"></canvas>';
const coord = (i) =>
  i < 6 ? [0, 5 - i] : i < 14 ? [i - 5, 0] : i < 19 ? [8, i - 13] : [26 - i, 5];
const areas = [
  "#39c6cd",
  "#fb995d",
  "#f2bd46",
  "#e78196",
  "#70b870",
  "#ae91df",
];
let g,
  me = 0,
  ws,
  code = "",
  host,
  seats = [],
  seconds,
  until,
  timer,
  popup = "",
  sel = 0,
  prev = [],
  steps = [],
  reconnect,
  name = "",
  sum = 0;
const player = () => g.players[me],
  dlg = $("#dialog");
let notice;
function toast(text) {
  if (dlg.open) {
    let tip = document.createElement("p");
    tip.textContent = text;
    tip.className = "tip";
    dlg.querySelector(".tip")?.remove();
    dlg.querySelector(".head").after(tip);
    setTimeout(() => tip.remove(), 2700);
    return;
  }
  $("#toast").textContent = text;
  $("#toast").className = "on";
  clearTimeout(notice);
  notice = setTimeout(() => ($("#toast").className = ""), 2600);
}
function solo() {
  clearTimeout(timer);
  me = 0;
  code = "";
  prev = [];
  g = game(["小橘", "阿团", "可可", "桃桃"]);
  close();
  render();
}
function action(op, n, k) {
  const a = { op, n, k, round: g?.round };
  if (code) {
    if (ws?.readyState === 1) ws.send(JSON.stringify(a));
    else toast("正在重连");
    return;
  }
  if (!act(g, player(), a)) {
    toast("请检查可用余额和操作条件");
    return;
  }
  const current = g;
  if (op === "roll")
    g.players.slice(1).forEach((p, i) =>
      setTimeout(
        () => {
          if (g === current && !code && g.round === a.round && !p.ready) {
            bot(g, p);
            render();
            finish();
          }
        },
        400 + i * 530,
      ),
    );
  render();
  finish();
}
function finish() {
  if (!g.players.every((p) => p.ready)) return;
  timer = setTimeout(() => {
    if (!code) {
      settle(g);
      close();
      render();
    }
  }, 450);
}
function join(id, key) {
  const socket = (ws = new WebSocket(
    (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host,
  ));
  socket.onopen = () =>
    socket.send(JSON.stringify({ op: "join", code: id, name, key, seconds }));
  socket.onmessage = (e) => {
    if (ws !== socket) return;
    const m = JSON.parse(e.data);
    if (m.error) {
      if (!code || key) {
        ws = null;
        socket.close();
        if (key) {
          leave();
          open("friends");
        }
      }
      toast(m.error);
      return;
    }
    const first = code !== m.code;
    code = m.code;
    host = m.host;
    seats = m.seats;
    seconds = m.seconds;
    until = Date.now() + m.left;
    me = m.id;
    sessionStorage.setItem("bay" + code, JSON.stringify({ name, key: m.key }));
    history.replaceState(null, "", "?room=" + code);
    if (!m.g) {
      clearTimeout(timer);
      prev = [];
      open("lobby");
      return;
    }
    if (first || popup === "lobby" || m.g.round !== g.round) {
      close();
      prev = [];
    }
    g = m.g;
    render();
  };
  socket.onclose = () => {
    if (ws !== socket) return;
    if (code) {
      toast("网络中断，正在恢复座位");
      reconnect = setTimeout(
        () => join(code, JSON.parse(sessionStorage.getItem("bay" + code)).key),
        1600,
      );
    } else toast("连接失败，请检查网络");
  };
}
function leave() {
  clearTimeout(reconnect);
  const old = ws;
  ws = null;
  old?.close();
  history.replaceState(null, "", location.pathname);
  solo();
}
function tileHtml(t, i) {
  const [x, y] = coord(i),
    art = t.price ? i : t.base;
  const foot =
    t.owner >= 0
      ? "租 " + fmt(rent(t))
      : t.price
        ? money(t.price)
        : {
            card: "抽一张",
            start: "+1,200",
            gift: "+800",
            bank: "+500",
            park: "+450",
          }[art];
  return (
    '<button data-cmd="tile:' +
    i +
    '" class="tile ' +
    (t.price ? "property" : t.base) +
    '" style="grid-column:' +
    (x + 1) +
    ";grid-row:" +
    (y + 1) +
    ";--stripe:" +
    (t.owner < 0 ? areas[t.street] : colors[t.owner]) +
    '"><canvas data-art="' +
    art +
    '"></canvas><b>' +
    t.name +
    "</b><small>" +
    foot +
    "</small>" +
    (t.owner >= 0 ? "<i>" + "★".repeat(t.lv) + "</i>" : "") +
    "</button>"
  );
}
function move() {
  if (prev.length !== g.players.length) {
    for (let id of steps) clearInterval(id);
    steps = [];
    html(
      "#pieces",
      g.players
        .map(
          (p, i) =>
            '<div id="p' +
            i +
            '" class="piece" style="--color:' +
            colors[i] +
            '">' +
            pet(i) +
            "</div>",
        )
        .join(""),
    );
    prev = g.players.map((p) => p.pos);
  }
  const place = (p, pos) => {
    let [x, y] = coord(pos),
      at = g.players.filter((q) => q.pos === pos),
      idx = at.indexOf(p),
      el = $("#p" + p.id);
    const cols = Math.min(at.length, 3),
      r = idx >= 3 ? 1 : 0,
      count = r ? at.length - 3 : cols;
    let shift =
      idx < 0 ? 0 : ((idx % 3) - (count - 1) / 2) * (count === 2 ? 0.39 : 0.3);
    el.classList.toggle("group", at.length >= 3 && idx >= 0);
    el.style.left = ((x + 0.5 + shift) * 100) / 9 + "%";
    el.style.top =
      ((y + (at.length > 3 ? 0.14 : 0.23) + r * 0.26) * 100) / 6 + "%";
    el.style.zIndex = p.id === me ? 30 : 15 + p.id;
    el.title = p.name;
  };
  for (const p of g.players) {
    if (p.pos !== prev[p.id] && !steps[p.id]) {
      let i = p.id;
      steps[i] = setInterval(() => {
        prev[i] = (prev[i] + 1) % tiles.length;
        place(p, prev[i]);
        if (prev[i] === p.pos) {
          clearInterval(steps[i]);
          steps[i] = null;
        }
      }, 125);
    } else if (!steps[p.id]) place(p, p.pos);
  }
}
function render() {
  let p = player(),
    t = g.board[p.pos];
  html("#mode", code ? "房间 " + code : "单人试玩");
  html("#friends", icon("friends") + (code ? "房间信息" : "好友联机"));
  html("#tiles", g.board.map(tileHtml).join(""));
  move();
  html(
    "#bar",
    "<span>第 <strong>" +
      String(g.round).padStart(2, "0") +
      "</strong> / " +
      g.limit +
      " 轮</span><span>" +
      icon("clock") +
      '<b id="clock"></b></span>',
  );
  clock();
  let controls = "";
  if (g.over) controls = btn("查看排名", "result", "gold");
  else if (p.ready)
    controls =
      code &&
      !seconds &&
      host === me &&
      seats.every((s, i) => !s.online || g.players[i].ready)
        ? btn("跳过离线玩家", "skip", "gold")
        : "<span>等待结算 · " +
          g.players.filter((p) => p.ready).length +
          "/" +
          g.players.length +
          " 已准备</span>";
  else if (!p.roll)
    controls = btn(
      '<span class="die"><i></i><i></i><i></i><i></i><i></i></span>掷骰子',
      "roll",
      "gold roll",
    );
  else {
    let can = t.price && (t.owner === -1 || (t.owner === me && upgrade(t)));
    controls =
      "<span>掷出 " +
      p.roll +
      " 点 · " +
      t.name +
      (due(g, p)
        ? " 付租 " + money(due(g, p))
        : t.base === "card"
          ? " · 轮末揭晓"
          : "") +
      "</span><div>" +
      (can
        ? btn(
            p.bid
              ? "已报价 " + p.bid
              : t.owner < 0
                ? "买地 " + t.price
                : "升级 500",
            "tile:" + p.pos,
            "gold",
          )
        : "") +
      btn(icon("check") + (code ? "准备" : "结束回合"), "ready", "ok") +
      "</div>";
  }
  html("#controls", controls);
  html(
    "#wallet",
    '<div class="line"><b>我的资产</b><strong>' +
      money(worth(g, p)) +
      '</strong></div><div class="balances"><div>随身现金<b>' +
      money(p.cash) +
      "</b></div><div>银行存款<b>" +
      money(p.bank) +
      '</b></div></div><div class="pair">' +
      btn(icon("factory") + "工厂投资", "market", "ok") +
      btn(icon("bank") + "银行", "bank") +
      "</div>",
  );
  const sorted = [...g.players].sort((a, b) => worth(g, b) - worth(g, a));
  html(
    "#ranks",
    '<div class="line"><b>' +
      icon("trophy") +
      "财富排行</b><small>净资产</small></div>" +
      sorted
        .map(
          (q, i) =>
            '<div class="rank ' +
            (q === p ? "self" : "") +
            '" style="--color:' +
            colors[q.id] +
            '"><em>' +
            (i + 1) +
            "</em>" +
            pet(q.id) +
            "<span>" +
            esc(q.name) +
            (q === p ? " <small>我</small>" : "") +
            "</span><small>" +
            (code && !seats[q.id]?.online
              ? "离线"
              : q.ready
                ? "已好"
                : q.roll
                  ? q.roll + " 点"
                  : "") +
            "</small><b>" +
            fmt(worth(g, q)) +
            "</b></div>",
        )
        .join(""),
  );
  html(
    "#news",
    '<div class="line"><b>' +
      icon("news") +
      "海湾快讯</b>" +
      btn("全部 ›", "news", "link") +
      '</div><div class="feed">' +
      report(false) +
      "</div>",
  );
  if (g.over) open("result");
  else if (
    popup === "market" ||
    popup === "tile" ||
    popup === "bank" ||
    popup === "news"
  )
    refresh();
}
function report(all) {
  let p = player(),
    delta = p.delta;
  return (
    (delta == null
      ? ""
      : "<div><b>上轮净资产 " +
        (delta >= 0 ? "+" : "") +
        fmt(delta) +
        "</b></div>") +
    [...(p.report || []), ...g.log]
      .slice(0, all ? 100 : 5)
      .map((x) => "<div>" + esc(x) + "</div>")
      .join("")
  );
}
function clock() {
  if ($("#clock"))
    $("#clock").textContent =
      code && seconds
        ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) + " s"
        : "不限时";
}
setInterval(clock, 250);
function close() {
  popup = "";
  dlg.close();
}
function open(type, k) {
  if (k != null) sel = k;
  popup = type;
  refresh();
  if (!dlg.open) dlg.showModal();
}
function panel(title, body, lock = false) {
  let top = dlg.scrollTop;
  html(
    "#dialog",
    '<div class="head"><h2>' +
      title +
      "</h2>" +
      (lock ? "" : btn("×", "close", "x")) +
      "</div>" +
      body,
  );
  dlg.scrollTop = top;
}
function refresh() {
  let p = player(),
    off = p?.ready || g.over;
  if (popup === "market") {
    let m = market(g),
      f = g.firms[sel] || g.firms[0];
    let own = p.hold[sel] || 0,
      n = p.orders[sel] || 0,
      free = 20 - held(g, sel),
      avail = p.bank - reserve(g, p);
    panel(
      icon("factory") + "工厂投资",
      "<p>可用存款 <b>" +
        money(avail) +
        '</b>　每份 5% · 同轮密封下单</p><div class="companies">' +
        g.firms
          .map((q, i) => {
            let { s, d } = m[q.type];
            return btn(
              "<b>" +
                q.name +
                "</b><small>" +
                goods[q.type] +
                " · " +
                (d > s * 1.1 ? "紧缺" : s > d * 1.1 ? "过剩" : "平衡") +
                "</small><strong>" +
                money(q.price) +
                "</strong><small>持股 " +
                (p.hold[i] || 0) * 5 +
                "%</small>" +
                (p.orders[i]
                  ? "<small>委托 " + p.orders[i] + " 份</small>"
                  : ""),
              "firm:" + i,
              sel === i ? "chosen" : "",
            );
          })
          .join("") +
        '</div><div class="detail"><h3>' +
        f.name +
        "</h3>全城需求 / 供应　" +
        m[f.type].d +
        " / " +
        m[f.type].s +
        "　·　产能 " +
        capacity(f) +
        "　·　上轮利润 " +
        money(f.profit) +
        "<p>估值 " +
        money(f.price * 20) +
        " · 持有 " +
        own * 5 +
        "%　 ·　 未发行 " +
        (20 - f.issued) +
        " 份　 ·　 回购 " +
        (free - 20 + f.issued) +
        " 份</p><p>每份上轮分红 " +
        money(Math.max(0, Math.floor(f.profit / 20))) +
        "　·　每份价格 " +
        money(f.price) +
        '</p></div><div class="trade">' +
        btn("−", "order:" + (n - 1), "", off || n <= -own) +
        "<b>" +
        (n === 0
          ? "未下单"
          : (n > 0 ? "买入 " : "卖出 ") +
            Math.abs(n) +
            " 份 · " +
            Math.abs(n) * 5 +
            "% · " +
            money(Math.floor(Math.abs(n) * f.price * (n < 0 ? 0.95 : 1)))) +
        "</b>" +
        btn(
          "+",
          "order:" + (n + 1),
          "",
          off || n >= free || (n >= 0 && f.price > avail),
        ) +
        '</div><p class="muted">加减即更新本轮委托，调回 0 撤单。卖出扣 5%，回购份优先转售。仅首次发行扩产，超额认购逐人轮分。新股下轮分红。</p>' +
        btn("完成", "close", "ok full"),
    );
  }
  if (popup === "bank")
    panel(
      icon("bank") + "港口银行",
      '<div class="detail">现金 ' +
        money(p.cash) +
        "　存款 " +
        money(p.bank) +
        "<p>已预留　竞价 " +
        p.bid +
        " · 租金 " +
        due(g, p) +
        " · 认购 " +
        reserve(g, p) +
        '</p></div><p>点击立即划转，现金用于购地，存款用于投资。</p><div class="pair">' +
        [500, 1000, -500, -1000]
          .map((n) =>
            btn(
              (n > 0 ? "存入 " : "取出 ") + Math.abs(n),
              "cash:" + n,
              "",
              off ||
                (n > 0 && p.cash - p.bid - due(g, p) < n) ||
                p.bank + n < reserve(g, p),
            ),
          )
          .join("") +
        "</div>",
    );
  if (popup === "tile") {
    let t = g.board[sel],
      st = g.streets[t.street],
      b = p.bid || t.price;
    let can = !off && p.roll && p.pos === sel;
    const tip = {
      start: "经过或停留领取 1,200 现金。",
      card: "结算时揭晓随机收支。",
      park: "休假补贴 +450",
      bank: "到访奖励 +500",
      gift: "幸运奖励 +800",
    };
    panel(
      t.name,
      '<div class="detail">' +
        (t.price
          ? st.name +
            " · " +
            st.trait +
            "<p>人口 " +
            fmt(st.pop) +
            "　经济指数 " +
            st.ec +
            "</p>地价 " +
            money(t.price) +
            "　" +
            (t.owner < 0
              ? "待售 · 购入后租金 " + Math.round(t.price * 0.35)
              : "业主 " +
                esc(g.players[t.owner].name) +
                "　等级 " +
                t.lv +
                "　租金 " +
                rent(t))
          : tip[t.base]) +
        "</div>" +
        (can && t.owner < 0 && t.price
          ? '<p>单人按底价，多人最高价得，同价抽签。先到不优先。</p><div class="trade">' +
            btn("−", "bid:" + Math.max(t.price, b - 100), "", b <= t.price) +
            "<b>" +
            (p.bid ? "已报价 " : "底价 ") +
            money(b) +
            "</b>" +
            btn("+", "bid:" + (b + 100), "", p.cash < b + 100) +
            "</div>" +
            btn(
              p.bid ? "撤销报价" : "按底价竞买",
              "bid:" + (p.bid ? 0 : b),
              "gold full",
              !p.bid && p.cash < b,
            )
          : can && t.owner === me && upgrade(t)
            ? btn(
                p.bid ? "取消升级" : "升级 · 500",
                "bid:" + (p.bid ? 0 : 500),
                "gold full",
                !p.bid && p.cash < 500,
              )
            : ""),
    );
  }
  if (popup === "news")
    panel("海湾快讯", '<div class="feed">' + report(true) + "</div>");
  if (popup === "help")
    panel(
      "玩法指南",
      "<h3>20 轮后净资产最高者获胜</h3><p>每轮掷一次骰，按顺时针方向行进。经过起点得 1,200。允许负现金，净资产包括现金、存款、地产和工厂份额。</p><h3>买地与收租</h3><p>到达空地后点击买地，再确认报价。多人同地用暗标，单人只付底价。再次到达自己的地产可升级，最高三级。按轮初产权收租，轮末地价随街区发展变化。点任意格可查看详情。</p><h3>投资与联机</h3><p>银行可自由存取。用存款认购工厂，每份 5%。供需影响利润和估值。所有人同时行动，移动公开，竞价和订单保密。准备后锁定操作，超时自动掷骰。单人局三位电脑对手在你掷骰后行动。</p>" +
        btn("重新开始单人局", "restart", "full", !!code),
    );
  if (popup === "restart")
    panel(
      "重新开始？",
      "<p>当前单人进度将清空。</p>" + btn("确认重开", "solo", "gold full"),
    );
  if (popup === "result")
    panel(
      "本局结算",
      "<h3>净资产排名</h3>" +
        $("#ranks").innerHTML +
        (code
          ? (host === me
              ? btn("同房再开", "again", "gold full")
              : "<p>等待房主再开一局</p>") + btn("退出房间", "leave", "full")
          : btn("再玩一局", "solo", "gold full")),
      true,
    );
  if (popup === "offline")
    panel(
      "单人离线版",
      "<p>好友联机需要运行 Node.js 房间服务。当前离线文件可以直接和三位电脑对手完成一局。</p>",
    );
  if (popup === "friends")
    panel(
      "好友联机",
      '<p>2–6 人 · 进入房间将离开当前单人局。</p><label>昵称<input id="nick" maxlength="8" placeholder="取个名字"></label><label>加入房间<input id="room" maxlength="6" placeholder="输入六位房间号" value="' +
        esc(new URLSearchParams(location.search).get("room") || "") +
        '"></label>' +
        btn("加入房间", "join", "ok full") +
        '<hr><label>新房间每轮时长<select id="seconds">' +
        [30, 45, 60, 15, 20, 0]
          .map(
            (n) =>
              '<option value="' +
              n +
              '">' +
              (n ? n + " 秒" : "不限时") +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        btn("创建房间", "create", "gold full"),
    );
  if (popup === "lobby" || popup === "info")
    panel(
      "房间 " + code,
      "<p>每轮 " +
        (seconds ? seconds + " 秒" : "不限时") +
        "　" +
        seats.length +
        " / 6 人</p>" +
        seats
          .map(
            (s, i) =>
              "<p>" +
              esc(s.name) +
              "　" +
              (s.online
                ? i === host
                  ? "房主"
                  : s.ready
                    ? "已准备"
                    : "在线"
                : "离线") +
              "</p>",
          )
          .join("") +
        btn("复制邀请链接", "copy", "full") +
        (popup === "lobby"
          ? host === me
            ? btn(
                "开始游戏",
                "start",
                "ok full",
                seats.length < 2 || seats.some((s, i) => i !== me && !s.ready),
              )
            : btn(seats[me].ready ? "取消准备" : "准备", "prepare", "ok full")
          : "") +
        btn("退出房间", "leave", "full"),
      popup === "lobby",
    );
}
function click(e) {
  const el = e.target.closest("button");
  if (!el) return;
  const [cmd, arg] = (el.dataset.cmd || el.id).split(":"),
    n = Number(arg);
  if (["roll", "ready", "start", "prepare", "again", "skip"].includes(cmd)) {
    action(cmd);
    return;
  }
  if (cmd === "order") action(cmd, n, sel);
  else if (cmd === "bid") {
    const keep = el.parentElement.classList.contains("trade");
    action(cmd, n);
    if (!keep) close();
  } else if (cmd === "cash") action("transfer", n);
  else if (cmd === "firm" || cmd === "market") open("market", n || 0);
  else if (cmd === "close") close();
  else if (cmd === "friends")
    open(location.protocol === "file:" ? "offline" : code ? "info" : "friends");
  else if (cmd === "create" || cmd === "join") {
    name = $("#nick").value.trim();
    seconds = +$("#seconds").value;
    const id = cmd === "join" ? $("#room").value.trim() : "";
    if (!name || (cmd === "join" && !/^\d{6}$/.test(id)))
      return toast("请填写昵称和正确的房间号");
    join(id);
  } else if (cmd === "leave") leave();
  else if (cmd === "copy")
    navigator.clipboard
      .writeText(location.href)
      .then(() => toast("已复制邀请链接"))
      .catch(() => toast("房间号 " + code));
  else if (cmd === "solo") solo();
  else open(cmd, arg == null ? null : n);
}
document.addEventListener("click", click);
dlg.addEventListener("cancel", (e) => {
  if (["lobby", "result"].includes(popup)) e.preventDefault();
  else popup = "";
});
html("#help", icon("help") + "玩法");
solo();
paint();
const room = new URLSearchParams(location.search).get("room");
if (room) {
  let saved = JSON.parse(sessionStorage.getItem("bay" + room));
  if (saved) {
    name = saved.name;
    join(room, saved.key);
  } else open("friends");
}
