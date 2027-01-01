// Requires ImageMagick 6 (convert, montage). The shipping browser uses only the atlas.
import { execFileSync as run } from "node:child_process";
import {
  mkdirSync,
  writeFileSync,
  copyFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { cuts, neighborhoods } from "../public/atlas.js";
import { scenes } from "../public/event-art.js";
import { commercialCuts } from "../public/commerce.js";
import { businesses, menuDish } from "../public/city.js";
import { deck } from "../public/deck.js";
import { pictogram } from "../public/icons.js";
const target = process.argv[2];
const dir = target || mkdtempSync(join(tmpdir(), "bay-"));
const names =
  "码头广播 拔河 公证海鸥 公交站 湿滑警示 鲸鱼巡游 钱包与海狮 汽笛公寓 清点机 取款机 黄脚环 金鱼 雨中信箱 电影机 返航 装修电话 房东 算命摊 月光电梯 面摊 出租车 校园 树下三椅 小台风 榕树门牌 电影院 漂流瓶 灯塔 地产互换 空地拍卖 医院 警局 三轮车 渡轮运车 花店电瓶车 婚车 金库 证券大厅 工地 商店街".split(
    " ",
  );
const index = [];
const panels = [];
for (const sub of [
  "dining",
  "hotel",
  "scenes",
  "items",
  "source",
  "code",
  "buildings",
  "commerce",
  "notices",
  "coast",
])
  mkdirSync(join(dir, sub), { recursive: true });
for (const [id, name] of names.entries()) {
  const sheet = "assets/stories-" + (1 + Math.floor(id / 10)) + ".png";
  const row = Math.floor((id % 10) / 2);
  // Inset from each generated ink divider to keep adjacent panels out of the crop.
  const crop = `619x243+${4 + 627 * (id % 2)}+${4 + Math.round((row * 1254) / 5)}`;
  const file = "scenes/" + String(id).padStart(2, "0") + "-" + name + ".webp";
  const out = join(dir, target ? file : id + ".png");
  run("convert", [
    sheet,
    "-crop",
    crop,
    "+repage",
    ...(target ? [] : ["-resize", "500x196!"]),
    "-quality",
    target ? "94" : "93",
    out,
  ]);
  panels.push(out);
  if (target && id % 10 === 0)
    copyFileSync(sheet, join(dir, sheet.replace("assets", "source")));
  index.push({
    id,
    name,
    file,
    source: sheet.replace("assets", "source"),
    crop,
  });
}
if (!target) {
  run("montage", [
    ...panels,
    "-tile",
    "4x10",
    "-geometry",
    "+0+0",
    "-quality",
    "86",
    "public/stories.webp",
  ]);
  rmSync(dir, { recursive: true });
} else {
  const items = deck.map(({ no, name, id }) => {
    const file = "items/" + id + ".svg";
    writeFileSync(
      join(dir, file),
      pictogram(id).replace(
        "<svg ",
        '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ',
      ),
    );
    return { no, id, name, file };
  });
  const extras = [];
  function sprite(folder, name, source, rect) {
    const [x, y, w, h] = rect,
      crop = `${w}x${h}+${x}+${y}`;
    const file = folder + "/" + name + ".png";
    run("convert", [source, "-crop", crop, "+repage", join(dir, file)]);
    extras.push({ name, file, source, crop });
  }
  for (const name of ["dining", "checkin"]) {
    copyFileSync(
      `assets/${name}-source.png`,
      join(dir, `source/${name}-source.png`),
    );
    copyFileSync(`public/${name}.webp`, join(dir, `code/${name}.webp`));
  }
  for (let l = 1; l <= 5; l++) {
    for (const [col, scene] of ["lobby", "room"].entries())
      sprite("hotel", l + "-" + scene, "public/checkin.webp", [
        col * 500,
        (l - 1) * 300,
        500,
        300,
      ]);
    for (let d = 1; d <= 6; d++)
      sprite(
        "dining",
        l + "-" + d + "-" + menuDish(l, d),
        "public/dining.webp",
        [(d - 1) * 224, (l - 1) * 224, 224, 224],
      );
    sprite("dining", "scene-" + l, "public/dining.webp", [
      (l - 1) * 224,
      1120,
      224,
      224,
    ]);
  }
  copyFileSync(
    "assets/commerce-source.png",
    join(dir, "source/commerce-source.png"),
  );
  copyFileSync("public/commerce.webp", join(dir, "code/commerce.webp"));
  for (const [id, row] of commercialCuts.entries()) {
    for (const [i, rect] of row.entries())
      sprite(
        "commerce",
        id + "-" + businesses[id][0] + "-lv" + (i + 1),
        "assets/commerce-source.png",
        rect,
      );
  }
  for (const [d, row] of neighborhoods.entries()) {
    for (const [i, rect] of row.slice(0, 5).entries()) {
      sprite(
        "buildings",
        "district-" + d + "-lv" + (i + 1),
        d === 1 ? "public/coast.png" : "public/districts.png",
        rect,
      );
    }
  }
  for (const i of [5, 6, 7, 8])
    sprite("coast", "coast-" + i, "public/coast.png", cuts[i]);
  for (const [i, name] of scenes.entries())
    sprite("notices", name, "assets/events-source.png", [
      768 * (i % 2) + 5,
      Math.round((Math.floor(i / 2) * 1024) / 3) + 5,
      758,
      331,
    ]);
  for (const mod of [
    "roles",
    "actors",
    "vehicles",
    "landmarks",
    "commerce",
    "finance-art",
    "street-art",
    "icons",
    "canal",
  ]) {
    copyFileSync("public/" + mod + ".js", join(dir, "code", mod + ".js"));
  }
  const grid = (title, rows) =>
    "<h2>" +
    title +
    "</h2><section>" +
    rows
      .map((x) => `<a href="${x.file}"><img src="${x.file}">${x.name}</a>`)
      .join("") +
    "</section>";
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><html lang="zh"><meta charset="utf-8"><title>海湾大亨 · 美术图鉴</title>
  <style>body{font:16px system-ui;background:#fffae9;color:#153951;margin:36px auto;max-width:1150px}h1{font-size:32px}h2{margin-top:44px}section{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}section:first-of-type{grid-template-columns:repeat(8,1fr);gap:10px}a{color:inherit;text-decoration:none;background:white;font-weight:bold;border:1px solid #bdd9d2;border-radius:15px;overflow:hidden;display:grid;text-align:center;gap:8px;padding-bottom:12px}a:hover{outline:3px solid #f3aa25}img{width:100%;max-height:196px;object-fit:contain}section:first-of-type img{height:68px;margin-top:12px}</style>
  <h1>海湾大亨 · 美术图鉴</h1>点击缩略图查看单独文件。编号、文件路径与切片坐标见 index.json。
  ${grid(
    "随身道具",
    items.sort((a, b) => a.no - b.no),
  )}${grid("晴港故事", index)}${grid("街景与通知", extras)}</html>`,
  );
  writeFileSync(
    join(dir, "index.json"),
    JSON.stringify({ items, scenes: index, extras }, null, 2),
  );
  copyFileSync("docs/assets.md", join(dir, "README.md"));
}
