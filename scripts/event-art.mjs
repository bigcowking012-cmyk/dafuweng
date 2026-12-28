// Keep the backlog keyed by the same story and icon IDs that the browser renders.
import { writeFileSync } from "node:fs";
import { base, list, news } from "../public/story-data.js";
import { emblem } from "../public/event-art.js";
import { fates } from "../public/deck.js";
const text = [
  `# 海湾大亨 · 事件弹窗补画清单

[施工记录](release-0.18.md) · [命运效果](fate-events.md) · [故事原文](bay-stories.md) · [现有素材映射](../public/event-art.js)

**当前全部可显示，下表每个故事的专属场景均待绘制。** 复用本项目的日景或夜景海湾、当事人角色及表情、事件图标。表内列出图标键。插画不画死姓名、卡名、价格、日期、是否赔付或分支结果，正文和结果由游戏叠加。角色与前景留出独立图层。图标在 \`public/event-art.js\` 和 \`public/icons.js\` 中，可按表内编号查故事。

## 建议顺序

1. 优先画十则全房新闻、入院和拘留、灯塔接力、换地及三幕连载。快讯需要突出当事人。出现护身卡或保险抵消时应改用安全结局。
2. 同题材复用场景。医院和警察局已有建筑与室内画面，后续单独画事件特写。连载每条先做一张主图，二、三幕沿用构图替换小物件，分支结局避免提前揭底。单篇可共用街景。
3. 已有公开拍卖、暗标、中标、退款、周报、排名六张大图，沿用 \`public/events.webp\`。涉及征收或闲置空地时，需补的是故事卡情境图，后续举牌流程继续用原图。六种周政策复用周报，不另开全屏弹窗。

总计 128 个开场、34 个续篇和 10 则快讯，共 172 个展示位置。允许多处共用一张原画。修改故事稿后按顺序运行 \`node scripts/stories.mjs\` 和 \`node scripts/event-art.mjs\` 更新清单。\n`,
];
let count = 0;
function section(name) {
  text.push(
    "## " + name + "\n",
    "| 编号 | 标题 | 复用图标 | 专属场景 |",
    "|---|---|---|---|",
  );
}
function row(id, title, key) {
  if (!emblem[key] || !title) throw Error("Missing art reference for " + id);
  text.push("| " + id + " | " + title + " | `" + emblem[key] + "` | 待绘制 |");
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
if (count !== 172) throw Error("Incorrect count: " + count);
writeFileSync(
  new URL("../docs/event-art-backlog.md", import.meta.url),
  text.join("\n") + "\n",
);
