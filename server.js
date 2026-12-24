import http from "node:http";
import { readFile } from "node:fs/promises";
import { WebSocketServer } from "ws";
import { game, act, settle, view } from "./public/game.js";

const types = { js: "text/javascript", css: "text/css", html: "text/html" };
const server = http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  const file = path === "/" ? "index.html" : path.slice(1);
  if (
    !["index.html", "app.js", "art.js", "game.js", "style.css"].includes(file)
  )
    return res.writeHead(404).end();
  const data = await readFile(new URL("public/" + file, import.meta.url)).catch(
    () => null,
  );
  if (!data) return res.writeHead(404).end();
  res.writeHead(200, {
    "Content-Type": types[file.split(".")[1]] + "; charset=utf-8",
    "Cache-Control": "no-cache",
  });
  res.end(data);
});
const rooms = new Map();
const wss = new WebSocketServer({ server, maxPayload: 2048 });
function send(ws, obj) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(obj));
}
function sync(r) {
  const seats = r.people.map((p) => ({
    name: p.name,
    online: !!p.ws,
    ready: p.ready,
  }));
  r.people.forEach((p, i) =>
    send(p.ws, {
      code: r.code,
      seats,
      id: i,
      key: p.key,
      host: r.host,
      seconds: r.seconds,
      left: Math.max(0, r.until - Date.now()),
      g: r.g ? view(r.g, i) : null,
    }),
  );
}
function startRound(r) {
  clearTimeout(r.timer);
  if (!r.g || r.g.over) return;
  r.until = Date.now() + 1000 * r.seconds;
  if (r.seconds) r.timer = setTimeout(() => endRound(r), r.seconds * 1000);
}
function endRound(r) {
  settle(r.g);
  startRound(r);
  sync(r);
}
function detach(ws) {
  const r = ws.room,
    p = ws.player;
  if (!r || p?.ws !== ws) return;
  p.ws = null;
  ws.room = null;
  if (!r.g) {
    const host = r.people[r.host];
    r.people = r.people.filter((x) => x !== p);
    r.host = r.people.indexOf(host);
  }
  if (!r.people[r.host]?.ws) r.host = r.people.findIndex((x) => x.ws);
  if (r.host === -1) {
    clearTimeout(r.timer);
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
  ws.on("close", () => detach(ws));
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
        if (!r) return err("找不到房间，请检查房间号");
      } else {
        let code;
        do {
          code = String(Math.floor(100000 + Math.random() * 900000));
        } while (rooms.has(code));
        r = {
          code,
          people: [],
          host: 0,
          seconds: [15, 20, 30, 45, 60, 0].includes(a.seconds) ? a.seconds : 30,
          until: 0,
        };
        rooms.set(code, r);
      }
      p = r.people.find((x) => x.key === a.key);
      if (!p) {
        if (r.g) return err("游戏已经开始");
        if (r.people.length >= 6) return err("房间已满");
        if (r.people.some((x) => x.name === name)) return err("昵称已使用");
        p = { name, key: crypto.randomUUID(), ready: false };
        r.people.push(p);
      }
      if (p.ws) p.ws.close();
      ws.room = r;
      ws.player = p;
      p.ws = ws;
      clearTimeout(r.cleanup);
      if (r.host === -1) {
        r.host = r.people.indexOf(p);
        startRound(r);
      }
      return sync(r);
    }
    if (p.ws !== ws) return;
    const host = r.people[r.host] === p;
    if (!r.g) {
      if (a.op === "prepare") p.ready = !p.ready;
      if (
        host &&
        a.op === "start" &&
        r.people.length >= 2 &&
        r.people.every((x) => x.ws && (x.ready || x === p))
      ) {
        r.g = game(r.people.map((x) => x.name));
        startRound(r);
      }
    } else if (r.g.over) {
      if (host && a.op === "again") {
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
        r.people.every((x, i) => !x.ws || r.g.players[i].ready)
      )
        return endRound(r);
      if (!act(r.g, r.g.players[r.people.indexOf(p)], a))
        return err("操作未生效，请核对余额和回合");
      if (r.g.players.every((x) => x.ready)) return endRound(r);
    }
    sync(r);
  });
});
server.listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log("Ready on " + server.address().port),
);
