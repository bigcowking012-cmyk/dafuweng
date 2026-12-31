# 海湾大亨 · 美术素材与复用

项目源文件保存在 [dafuweng](https://github.com/bigcowking012-cmyk/dafuweng) 私有仓库。下文路径默认相对仓库根目录。[共享素材目录](https://github.com/bigcowking012-cmyk/sucaiqingdan)用于检索候选和提取申请。本批没有从共享库或原版游戏导入图像。

## 枫桥新增素材

项目原创程序绘制，无新增外部授权。`public/canal.js` 导出 `canal(canvas, world, roads, tiles, entrances, docks)`，生成带留边的河岸静态底图。复用时需提供对应地图的尺寸、路网、节点和入口，调用示例见 [map.js](../public/map.js)。传入成对的渡口编号启用新版河道。`pier` 绘制岸边栈台，`ferryBoat` 分船篷及船舷两次绘制，角色位于中间。省略渡口参数仍可绘制旧版。两位新街坊随 `roles.js` 和 `actors.js` 导出，编号 11、12。复用许可沿用下文约定。

## 直接拿图

已有美术包时，解压后双击 `index.html` 查看图鉴，点击单幅图片可打开原文件。`index.json` 记录文件名、编号及切片坐标。`items/` 是 47 件独立 SVG，`scenes/` 是 40 幅故事横图，`notices/` 是 6 幅通用通知，`buildings/` 是 4 区各 5 级住宅，`coast/` 是 4 幅海滨装饰。`source/` 保留本轮 4 张母图，`code/` 提供角色、载具、地标、道具、金融图案和街景的绘制模块。包内不含音乐、音效和游戏逻辑。

从源码重新导出需要 Node 22+ 和 ImageMagick 6 的 convert、montage。仓库根目录运行以下命令，选择新的输出目录。

```sh
node scripts/art-pack.mjs ../bay-art
```

角色按需绘制。在网页项目中一起复制 code 内的 actors.js、roles.js、vehicles.js，使用 ES 模块调用。以下示例在已有的 canvas 上画钱多多和驾车形象。人物按角色、朝向、动作和帧号缓存，单人步行帧为 256×288，方向为 down、right、up、left，walk 的帧号为 0～5，驾驶帧为 312×336，外观编号为 0～3。

```js
import { cast } from "./code/actors.js";
import { driver } from "./code/vehicles.js";
const ctx = document.querySelector("canvas").getContext("2d");
ctx.drawImage(cast[0]("down", "happy"), 0, 0, 128, 144);
ctx.drawImage(driver(0, { id: "car", skin: 0 }, "right"), 140, 0, 156, 168);
```

## 仓库素材台账

| 用途 | 源文件与调用 | 状态和复用注意事项 |
|---|---|---|
| 故事与快讯 | `assets/stories-1.png` 至 `stories-4.png` → `public/stories.webp`，`public/event-art.js` | 本轮用 OpenAI 图像生成工具制作，4 张 1254×1254 不透明 PNG，每张 2 列 5 行，从左到右逐行编号。每格向内避开约 4 像素分隔线，导出 619×243。游戏图集每格 500×196，4 列 10 行，左上角对齐。人物和结果另叠加，176 个位置共用 40 幅图，详见 docs/event-art-backlog.md。 |
| 拍卖、周报、排名 | `assets/events-source.png` → `public/events.webp`，`public/event-art.js` | 项目生成插画，已用，1536×1024，2 列 3 行，顺序为公开拍卖、暗标、中标、退款、周报、排名。导出时去除接缝。 |
| 楼体与装饰 | `public/coast.png`、`public/districts.png`，`public/atlas.js` | 项目生成的透明图集，已用。以左上角 x、y、宽、高切片，锚点在底部中心。空地、庭院、道路等另由程序绘制。 |
| 海湾日出与室内电视 | `public/index.html`、`style.css`、`interiors.js`、`television.js`、`map.js` | 项目原创内联 SVG、CSS 与 Canvas 绘制，直播复用本局棋盘画面。未新增外部图像、视频、音频或素材包依赖。 |
| 培训机构与招牌 | `public/landmarks.js` 的 `landmark(6, level)`、`public/street-art.js` 的 `signText` | 项目原创 Canvas 绘制，1～5 级已接入，无外部素材，复用时同时带上两个模块。 |
| 人物、道具与街景 | `public/actors.js`、`roles.js`、`vehicles.js`、`icons.js`、`street-art.js`、`landmarks.js`、`finance-art.js` | 项目绘制代码，已用。SVG 为 48 单位画布，独立导出带 xmlns。人物、建筑有 Canvas 缓存，原始素材是程序。室内、道路和其他场景组合可查 public 下 interiors、art、scenery、neighborhood 和 map 模块，依赖游戏状态。 |
| 参考图 | `docs/concepts/` | 住宅方向稿和两张道具界面稿，仅供设计参考。 |
| 音频 | `public/bay.mp3` 和 build、dice、hammer、item、money 五个 MP3，`public/sound.js` | 项目配乐、音效及程序提示音。来源与处理见 docs/release-0.8.md，保留随游戏使用的版本。另行使用前核对各自授权。 |

无参数运行 `node scripts/art-pack.mjs` 会从四张母图重建线上故事图集。更新映射后运行 `node scripts/event-art.mjs` 刷新索引。运行游戏本身不依赖切图工具。

## 权利范围

沿用项目的私人学习、好友试玩用途。自有项目迁移时保留仓库、版本和来源记录。没有给整个仓库授予统一开源或公共素材许可。再发布、对外授权、素材转售或商用前，应核对生成服务条款、参与者权利和各文件许可。未收录编辑过程中的临时截图、未采用草稿和外部共享库原件。

## 大酒店餐饮插画

项目原创生成素材。已有素材和共享目录里的像素食物包没有对应的成套酒店菜单，未引入外部素材。保留[生成原图](../assets/hotel-source.png)，按仓库私人学习及朋友试玩范围使用。用 ImageMagick 7 运行 `bash scripts/hotel-atlas.sh` 重建[运行图集](../public/hotel.webp)。原图 1254×1254，每格 209 像素，菜品去掉外部白底并补边，场景内缩取样。运行图集 6×6，每格 224 像素。前五行依次为 1～5 级，列为 1～6 点，顺序见[菜单](real-estate.md#大酒店菜单)。末行前五格为对应等级的餐厅，第六格透明。回执分层绘制，离线包内嵌。素材导出脚本的 hotel 目录含 30 张菜品、5 张场景，文件名和裁切坐标见导出 index.json。
