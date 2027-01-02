import {
  saveRoom,
  restoreRoom,
  hasRoom,
  forgetRoom,
  resumeClock,
} from "./rooms-store.js";
import { freeRole, roles } from "./public/roles.js";
import { factoryError, stockError } from "./public/economy.js";
import { parcel } from "./public/city.js";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { WebSocketServer } from "ws";
import {
  game,
  defaultDays,
  maxPlayers,
  act,
  settle,
  view,
  expire,
  extend,
  finishStories,
  autoFinish,
} from "./public/game.js";

const types = {
  png: "image/png",
  webp: "image/webp",
  mp3: "audio/mpeg",
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
};
const server = http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  const file = path === "/" ? "index.html" : path.slice(1);
  if (
    ![
      "index.html",
      "app.js",
      "drawers.js",
      "snapshot.js",
      "saves.js",
      "bulletins.js",
      "exchange.js",
      "interiors.js",
      "television.js",
      "road-items.js",
      "seasons.js",
      "stays.js",
      "stories.js",
      "story-data.js",
      "icons.js",
      "street-art.js",
      "scenery.js",
      "maple.js",
      "river.js",
      "canal.js",
      "event-art.js",
      "events.webp",
      "stories.webp",
      "dining.webp",
      "checkin.webp",
      "landmarks.js",
      "ledger.js",
      "insurance.js",
      "finance-art.js",
      "finance-ui.js",
      "actors.js",
      "feedback.js",
      "inspection.js",
      "notices.js",
      "motion.js",
      "roles.js",
      "staging.js",
      "atlas.js",
      "neighborhood.js",
      "coast.png",
      "districts.png",
      "commerce.js",
      "commerce.webp",
      "auction.js",
      "sound.js",
      "bay.mp3",
      "dice.mp3",
      "money.mp3",
      "build.mp3",
      "item.mp3",
      "hammer.mp3",
      "hud.js",
      "art.js",
      "game.js",
      "actions.js",
      "gear.js",
      "vehicles.js",
      "deck.js",
      "encounters.js",
      "industry.js",
      "panels.js",
      "economy.js",
      "visits.js",
      "style.css",
      "touch.css",
      "city.js",
      "banking.js",
      "map.js",
    ].includes(file)
  )
    return res.writeHead(404).end();
  const data = await readFile(new URL("public/" + file, import.meta.url)).catch(
    () => null,
  );
  if (!data) return res.writeHead(404).end();
  // Fetch the sheet before the short auction preview starts, without blocking play.
  if (file === "index.html")
    res.setHeader(
      "Link",
      "<events.webp>; rel=preload; as=image; fetchpriority=low",
    );
  res.writeHead(200, {
    "Content-Type": types[file.split(".")[1]] + "; charset=utf-8",
    "Cache-Control": "no-cache",
  });
  res.end(data);
});
const rooms = new Map();
const wss = new WebSocketServer({
  server,
  maxPayload: 2048,
  perMessageDeflate: true,
});
function send(ws, obj) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(obj));
}
function sync(r) {
  saveRoom(r);
  const seats = r.people.map((p) => ({
    name: p.name,
    role: p.role,
    online: !!p.ws,
    skipAt: p.ws ? 0 : p.lostAt + 15000,
    ready: p.ready,
  }));
  r.people.forEach((p, i) =>
    send(p.ws, {
      code: r.code,
      mapId: r.mapId,
      seats,
      id: i,
      key: p.key,
      accepted: p.accepted,
      host: r.host,
      seconds: r.seconds,
      limit: r.limit,
      capacity: r.capacity ?? maxPlayers,
      now: Date.now(),
      grace: !!r.grace,
      left: Math.max(0, (r.grace || r.until) - Date.now()),
      pausedDay: r.paused ? r.g.round : 0,
      saveError: r.saveError,
      g: r.g && !r.paused ? view(r.g, i) : null,
    }),
  );
  for (const p of r.people) delete p.accepted;
}

function startRound(r) {
  r.grace = 0;
  r.until = r.seconds && !r.g?.sale ? Date.now() + 1000 * r.seconds : 0;
  schedule(r);
}
// A pending land sale owns its clock independently of the room deadline.
function schedule(r) {
  clearTimeout(r.timer);
  if (!r.g || r.paused || r.g.over || r.host < 0) return;
  const times = Object.values(r.g.auctions).map((a) => a.end);
  for (const p of r.g.players)
    if (p.choice || p.rentDue || p.navEnd)
      times.push(p.choice?.end ?? p.rentDue?.end ?? p.navEnd);
  if (r.g.swap) times.push(r.g.swap.end);
  if (r.g.sale) times.push(r.g.sale.next);
  if (r.until) times.push(r.until);
  if (r.grace) times.push(r.grace);
  if (times.length)
    r.timer = setTimeout(
      () => progress(r),
      Math.max(0, Math.min(...times) - Date.now()),
    );
}
function progress(r, force = false) {
  const g = r.g;
  if (!g || g.over || r.paused) return;
  const now = Date.now();
  expire(g, now);
  if (g.sale) {
    schedule(r);
    sync(r);
    return;
  }
  if (r.grace && now >= r.grace) {
    for (const p of g.players) {
      if (!p.ready) autoFinish(g, p, now);
      p.ready = true;
    }
    r.grace = 0;
  }
  if (force || (r.until && now >= r.until)) {
    r.until = 0;
    for (const p of g.players) {
      if (p.ready) continue;
      const moved = !!p.roll;
      autoFinish(g, p, now, !force && moved && now - p.landedAt < 3000);
      if (
        !force &&
        !p.ready &&
        moved &&
        now - p.landedAt < 3000 &&
        !p.managed &&
        g.board[parcel(p.pos, p)].price &&
        [p.id, -1].includes(g.board[parcel(p.pos, p)].owner)
      ) {
        r.grace = Math.max(r.grace, p.landedAt + 3000);
        continue;
      }

      p.ready = true;
    }
  }
  if (g.players.every((p) => p.ready)) expire(g, now);
  if (g.players.every((p) => p.ready) && !Object.keys(g.auctions).length) {
    settle(g, now);
    startRound(r);
  } else schedule(r);
  sync(r);
}
function releaseSeat(r, p) {
  if (p.ws || r.g) return;
  const host = r.people[r.host];
  r.people = r.people.filter((q) => q !== p);
  r.host = r.people.indexOf(host);
  if (r.host < 0) r.host = r.people.findIndex((q) => q.ws);
  sync(r);
}
function detach(ws, explicit) {
  const r = ws.room,
    p = ws.player;
  if (!r || p?.ws !== ws) return;
  p.ws = null;
  p.lostAt = Date.now();
  ws.room = null;
  if (!r.g) {
    // Reload keeps the same lobby credential, character and ready state.
    if (explicit) releaseSeat(r, p);
    else p.release = setTimeout(() => releaseSeat(r, p), 10000);
  }
  if (!r.people[r.host]?.ws) r.host = r.people.findIndex((x) => x.ws);
  if (r.host === -1) {
    clearTimeout(r.timer);
    if (r.g) {
      r.paused ||= Date.now();
      saveRoom(r);
    }
    if (!r.saveError)
      r.cleanup = setTimeout(() => rooms.delete(r.code), 10 * 60 * 1000);
  } else sync(r);
}
wss.on("connection", (ws, req) => {
  const origin = req.headers.origin;
  if (
    origin &&
    (!URL.canParse(origin) ||
      ![req.headers.host, req.headers["x-forwarded-host"]].includes(
        new URL(origin).host,
      ))
  )
    return ws.close();
  ws.on("error", () => ws.terminate());
  ws.on("close", (code) => detach(ws, code === 4000));
  ws.on("message", (raw) => {
    let a;
    try {
      a = JSON.parse(raw);
    } catch {
      return;
    }
    if (!a || typeof a !== "object") return;
    const err = (error) => send(ws, { error });
    let r = ws.room,
      p = ws.player;
    if (!r) {
      if (a.op !== "join") return;
      let name = String(a.name || "")
        .trim()
        .slice(0, 8);
      if (!name) return err("请输入昵称");
      if (a.code) {
        r = rooms.get(a.code);
        if (!r) {
          try {
            r = restoreRoom(a.code, a.key);
          } catch {
            return err(
              "房间存档无法读取或版本不兼容，请用原版继续或另开新局。",
            );
          }
          if (!r) return err("找不到房间或座位，请用上次参赛的浏览器重连");
          for (const seat of r.people) seat.lostAt ??= Date.now();
          rooms.set(r.code, r);
        }
      } else {
        let code;
        do {
          code = String(Math.floor(100000 + Math.random() * 900000));
        } while (rooms.has(code) || hasRoom(code));
        r = {
          code,
          people: [],
          mapId: a.mapId === "maple" ? "maple" : "bay",
          host: 0,
          capacity:
            Number.isInteger(a.capacity) &&
            a.capacity >= 2 &&
            a.capacity <= maxPlayers
              ? a.capacity
              : maxPlayers,
          limit: a.limit === 0 ? 0 : defaultDays,
          seconds: [15, 20, 30, 45, 60, 0].includes(a.seconds) ? a.seconds : 30,
          until: 0,
        };
        rooms.set(code, r);
      }
      p = r.people.find((x) => x.key === a.key);
      if (!p) {
        if (r.g) return err("游戏已经开始");
        if (r.people.length >= (r.capacity ?? maxPlayers))
          return err("房间已满");
        if (r.people.some((x) => x.name === name)) return err("昵称已使用");
        p = {
          name,
          role: freeRole(r.people, a.role),
          key: crypto.randomUUID(),
          ready: false,
        };
        r.people.push(p);
      }
      clearTimeout(p.release);
      if (p.ws) p.ws.close(4001);
      ws.room = r;
      ws.player = p;
      p.ws = ws;
      delete p.lostAt;
      clearTimeout(r.cleanup);
      if (r.host === -1) {
        r.host = r.people.indexOf(p);
        if (!r.paused) startRound(r);
      }
      return sync(r);
    }
    if (p.ws !== ws) return;
    const host = r.people[r.host] === p;
    if (r.paused) {
      if (!host || a.op !== "continueRoom") return err("请等待房主继续游戏");
      resumeClock(r);
      schedule(r);
      return sync(r);
    }
    if (
      host &&
      r.g &&
      !r.g.over &&
      a.op === "pauseRoom" &&
      a.round === r.g.round
    ) {
      clearTimeout(r.timer);
      r.paused = Date.now();
      return sync(r);
    }
    if (!r.g) {
      if (a.op === "role") {
        if (
          !Number.isInteger(a.n) ||
          !roles[a.n] ||
          r.people.some((q) => q !== p && q.role === a.n)
        )
          return err("该角色已被选用");
        p.role = a.n;
      }
      if (a.op === "prepare") p.ready = !p.ready;
      if (
        host &&
        a.op === "start" &&
        r.people.length >= 2 &&
        r.people.every((x) => x.ws && (x.ready || x === p))
      ) {
        r.g = game(
          r.people.map((x) => x.name),
          r.limit,
          r.people.map((x) => x.role),
          r.mapId,
        );
        r.g.matchId = Date.now();
        startRound(r);
      }
    } else if (r.g.over) {
      if (host && a.op === "extend" && extend(r.g, a.round)) startRound(r);
      if (host && a.op === "finish" && a.round === r.g.round)
        finishStories(r.g);
      if (host && a.op === "again" && r.g.final) {
        try {
          forgetRoom(r.code);
        } catch {
          return err("无法清除上局存档，请检查存档目录权限");
        }
        r.saveError = false;
        r.people = r.people.filter((x) => x.ws);
        r.g = null;
        r.host = r.people.indexOf(p);
        r.people.forEach((x) => (x.ready = false));
      }
    } else {
      if (
        host &&
        a.op === "skip" &&
        !r.seconds &&
        !r.g.sale &&
        !r.g.over &&
        !Object.keys(r.g.auctions).length &&
        a.round === r.g.round &&
        r.people.some((x, i) => !x.ws && !r.g.players[i].ready) &&
        r.people.every(
          (x, i) =>
            r.g.players[i].ready || (!x.ws && Date.now() >= x.lostAt + 15000),
        )
      )
        return progress(r, true);
      if (
        (r.g.sale && Date.now() >= r.g.sale.next) ||
        (r.grace && Date.now() >= r.grace) ||
        (r.until && Date.now() >= r.until) ||
        Object.values(r.g.auctions).some((x) => Date.now() >= x.end)
      )
        progress(r);
      if (
        r.grace &&
        ![
          "bid",
          "buy",
          "build",
          "ready",
          "decline",
          "drive",
          "readLanding",
        ].includes(a.op)
      )
        return err("本轮仅可处理落点");
      if (
        host &&
        a.op === "finish" &&
        !r.g.limit &&
        !r.g.sale &&
        a.round === r.g.round &&
        !r.g.over
      ) {
        r.g.endRequested = true;
        return sync(r);
      }
      if (
        ["transfer", "repay", "loan"].includes(a.op) &&
        (!Number.isSafeInteger(a.k) || !Number.isSafeInteger(a.revision))
      )
        return err("请用最新的银行窗口重新确认金额");
      if (!act(r.g, r.g.players[r.people.indexOf(p)], a))
        return err(
          r.g.sale
            ? "报价未接受，请核对最新价格、资格和现金"
            : a.op === "transfer"
              ? "余额不足或银行业务已变化，请核对金额和可用余额"
              : (a.op === "stockTrade" &&
                  stockError(r.g, r.g.players[r.people.indexOf(p)], a)) ||
                (a.op === "factoryTrade" &&
                  factoryError(r.g, r.g.players[r.people.indexOf(p)], a)) ||
                "操作未生效，请核对余额和回合",
        );
      p.accepted = a.op;
      return progress(r);
    }
    sync(r);
  });
});
server.listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log("Ready on " + server.address().port),
);
