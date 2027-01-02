# 海湾大亨 · 美术素材与复用

项目源文件保存在 [dafuweng](https://github.com/bigcowking012-cmyk/dafuweng) 公开仓库（公开可读不等于授予素材再分发或商用许可）。下文路径默认相对仓库根目录。[共享素材目录](https://github.com/bigcowking012-cmyk/sucaiqingdan)用于检索候选和提取申请。本批没有从共享库或原版游戏导入图像。

## 枫桥新增素材

项目原创程序绘制，无新增外部授权。`public/canal.js` 导出 `canal(canvas, world, roads, tiles, entrances, docks)`，生成带留边的河岸静态底图。复用时需提供对应地图的尺寸、路网、节点和入口，调用示例见 [map.js](../public/map.js)。传入成对的渡口编号启用新版河道。`pier` 绘制岸边栈台，`ferryBoat` 分船篷及船舷两次绘制，角色位于中间。省略渡口参数仍可绘制旧版。两位新街坊随 `roles.js` 和 `actors.js` 导出，编号 11、12。复用许可沿用下文约定。

## 大型地产楼体

按用户选定的 [A 版概念](concepts/commerce-city-growth.png)扩展为 1536 × 2278 的透明图集，[十种楼体](visual-design.md#大型地产)均已在晴港与枫桥接入。旧版楼体保留在 v0.31.2 的 Git 历史中。无第三方素材依赖，沿用本项目私人学习及朋友试玩用途。

- [源 PNG](../assets/commerce-source.png) 等尺寸转为 [WebP](../public/commerce.webp)，使用 `magick assets/commerce-source.png -quality 95 public/commerce.webp`。本次原创生成的[三业态原图](../assets/commerce-extra-source.png)为 1536 × 1024，外部白底连通区域转透明，接在旧图下方，纵坐标偏移 1254。线上和离线包共用 WebP。
- [切图坐标](../public/commerce.js) 使用 `commercialCuts[业态编号][等级 - 1]`，每项依次为左、上、宽、高。各格宽度不同，不能等分裁切。对应的 `commercialFrames` 保存绘制宽、高和可选的入口横坐标，楼体中心与入口可以不同。`landmark(kind, level)` 按编号和等级缓存，画布为 176 × 116 逻辑单位，楼底在 y=102。资源未到时用原程序图，加载后替换缓存并重绘。
- 下方导出命令将 50 幅独立透明 PNG 写入 `commerce/`，文件名含业态编号、名称和等级。复用单图以底边中心定位。若复用绘制模块，将 `commerce.webp` 放在页面同级，调用 `loadLandmarks(redraw)`。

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
| 十种大型商业建筑（50幅） | `assets/commerce-source.png`、`assets/commerce-extra-source.png`、`public/commerce.webp`、`public/commerce.js`、`public/landmarks.js` | 项目生成楼体，已接入。原 Canvas 外观保留作加载备用。 |
| 人物、道具与街景 | `public/actors.js`、`roles.js`、`vehicles.js`、`icons.js`、`street-art.js`、`landmarks.js`、`finance-art.js` | 项目绘制代码，已用。SVG 为 48 单位画布，独立导出带 xmlns。人物、建筑有 Canvas 缓存，原始素材是程序。室内、道路和其他场景组合可查 public 下 interiors、art、scenery、neighborhood 和 map 模块，依赖游戏状态。 |
| 参考图 | `docs/concepts/` | 住宅方向稿和两张道具界面稿，仅供设计参考。 |
| 音频 | `public/bay.mp3` 和 build、dice、hammer、item、money 五个 MP3，`public/sound.js` | 项目配乐、音效及程序提示音。来源与处理见 docs/release-0.8.md，保留随游戏使用的版本。另行使用前核对各自授权。 |

无参数运行 `node scripts/art-pack.mjs` 会从四张母图重建线上故事图集。更新映射后运行 `node scripts/event-art.mjs` 刷新索引。运行游戏本身不依赖切图工具。

## 权利范围

沿用项目的私人学习、好友试玩用途。自有项目迁移时保留仓库、版本和来源记录。没有给整个仓库授予统一开源或公共素材许可。再发布、对外授权、素材转售或商用前，应核对生成服务条款、参与者权利和各文件许可。未收录编辑过程中的临时截图、未采用草稿和外部共享库原件。

## 美食城与酒店回执

两套均为项目原创生成素材，按上文私人学习与好友试玩约定使用。现有素材与共享目录未找到成套的分级入住画面，新绘酒店大堂及客房。离线包内嵌两张运行图集。用 ImageMagick 7 从根目录运行下列脚本可重建。运行 `node scripts/art-pack.mjs 输出目录` 另可导出单图，坐标见导出包内的 `index.json`。

- **美食城**复用原菜品和餐厅背景。[原图](../assets/dining-source.png) 1254 × 1254，原格 209 像素。`bash scripts/dining-atlas.sh` 去除外部白底并补边，生成[图集](../public/dining.webp)，每格 224 × 224。前五行各六道菜，按[菜单](real-estate.md#美食城菜单)的等级和点数索引。末行依次为五级餐厅背景和一个透明格。导出目录 `dining/` 含 35 张图。
- **大酒店**[原图](../assets/checkin-source.png) 1024 × 1536，左列大堂、右列客房，从上到下为 1～5 级。`bash scripts/checkin-atlas.sh` 从每列 x = 6 或 518、每行 y = 4 + 307 × (等级 − 1) 处裁取 500 × 300，避开分隔线。生成的[图集](../public/checkin.webp) 为 1000 × 1500，导出目录 `hotel/` 含五组 lobby 和 room 单图。
