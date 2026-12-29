// Keep the backlog keyed by the same story and icon IDs that the browser renders.
import { writeFileSync } from "node:fs";
import { base, list, news } from "../public/story-data.js";
import { illustration } from "../public/event-art.js";
import { fates } from "../public/deck.js";
const text = [
  `# 海湾大亨 · 事件插画索引

[素材来源与导出](assets.md) · [命运效果](fate-events.md) · [故事原文](bay-stories.md) · [运行时映射](../public/event-art.js)

128 个开场、34 个续篇、10 则快讯、4 则载具故事共 176 个位置，使用 40 幅场景。下表场景号从 0 起，对应美术包中的同号图片。十则快讯、十七条连载、四则载具故事各有主图。连载沿用构图并替换前景，其余用相近题材的场景配合标题、角色和图标。同一效果可以对应不同故事。

护身盾挡下事故改用警示牌或巡游图，地产保单保级用房屋图。已投保且实际住院时保留医院和理赔标识，具体金额、日期和结果以当局结算为准。换地表决也使用换地场景。原有公开拍卖、暗标、中标、退款、周报和排名沿用 events.webp。六种周政策共用周报。

维护故事时依次运行 node scripts/stories.mjs 和 node scripts/event-art.mjs。\n`,
];
let count = 0;
function section(name) {
  text.push(
    "## " + name + "\n",
    "| 编号 | 标题 | 前景图标 | 场景号 |",
    "|---|---|---|---|",
  );
}
function row(id, title, key, vehicle) {
  const [story, part] = id.split("-");
  const { scene, item } = illustration({
    story,
    part: Number(part),
    id: key,
    vehicle,
  });
  if (!item || !Number.isInteger(scene) || scene < 0 || scene >= 40 || !title)
    throw Error("Missing art reference for " + id);
  text.push("| " + id + " | " + title + " | `" + item + "` | " + scene + " |");
  count++;
}
section("全房快讯");
for (const [k, n] of Object.entries(news)) row(n.id, n.title, k);
text.push("");
section("三幕连载");
for (const s of list.filter((s) => s.next)) {
  row(s.id + "-1", s.title, s.key);
  for (const [i, n] of s.next.entries())
    row(
      s.id + "-" + (i + 2),
      s.title + " · " + n.title + (n.other ? "（两种结局）" : ""),
      s.key,
    );
}
text.push("");
section("单篇与朋友局故事");
for (const s of list.filter((s) => !s.next)) row(s.id, s.title, s.key);
text.push("");
section("基础命运");
for (const f of fates) row(f.id, base[f.id].title, f.id);
text.push("");
section("载具故事");
row("vehicle_loss_ebike", "车棚里只剩一辆三轮车", "vehicle_loss", "ebike");
row("vehicle_loss_car", "车跟船走了", "vehicle_loss", "car");
row("vehicle_gift_ebike", "车篮里的谢礼", "vehicle_gift", "ebike");
row("vehicle_gift_car", "临时婚车", "vehicle_gift", "car");
if (count !== 176) throw Error("Incorrect count: " + count);
writeFileSync(
  new URL("../docs/event-art-backlog.md", import.meta.url),
  text.join("\n") + "\n",
);
