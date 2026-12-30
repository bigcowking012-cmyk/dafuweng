# 海湾大亨 · 下一版待办

B01～B10（含 B04a）已随 [0.21.0](release-0.21.md) 交付。学校、预用和回执等正式规则从[设计入口](design.md)查阅。[施工前的完整反馈与候选稿](https://github.com/bigcowking012-cmyk/dafuweng/blob/e11b887/docs/backlog.md)保留供追溯。

B11 道具命名、图标与道路辨识已随 [0.22.0](release-0.22.md) 交付。[逐件定稿](https://github.com/bigcowking012-cmyk/dafuweng/blob/96a60fc/docs/backlog.md)供追溯。事件补图已接入，详见[事件插画索引](event-art-backlog.md)。

B13 顶部跨日动画已随 [0.25.0](release-0.25.md) 交付。详见[操作反馈](feedback.md)。同版加入[室内电视](hospital-and-police.md)。

## 0.26.0 已交付

[枫桥市、两位新街坊与本轮验证](release-0.26.md) · [原始需求及验收条件](https://github.com/bigcowking012-cmyk/dafuweng/blob/76a0a12/docs/backlog.md)

- B12 [回家钥匙裁边](visual-design.md)、B14 [日初城市奇遇](fate-events.md)、B15 机器娃娃独立清道和 B16 [稀有道具权重](items.md)已实装。
- B17 [九类通知手动关闭](feedback.md)、B18 [存取成功自动离开](finance-ui.md)已实装。
- B19 安卓平板本轮横屏适配已完成浏览器触屏模拟，真机体验待反馈。后续默认只做桌面，按需另开平板专项。

## 0.27.0 已交付

B20 [存档系统](saves.md)已按本轮指令实装。包括单人自动保存、三份手动存档、切换前备份、文件导入导出和好友房服务端存档、暂停及重启恢复。见[交付与验证](release-0.27.md)。

## 已关闭的试玩反馈

B21 跨日动画反馈已撤回。玩家确认此前打开了错误版本，保留 B13 现有效果，不安排重做。[原复查记录](https://github.com/bigcowking012-cmyk/dafuweng/blob/9830bc2/docs/backlog.md)中的读档日期短暂重叠仅供追溯，未安排修改。

## 0.28.0 已交付

[本轮记录和验证](release-0.28.md) · [原始需求与方案图](https://github.com/bigcowking012-cmyk/dafuweng/blob/22cba6c/docs/backlog.md)

- B22 [按影响范围通知](fate-events.md)、B23 固定车辆开关、B24 保险骰与回执、B26 大型地产选择见[操作反馈](feedback.md)。
- B25 A [两岸三渡](real-estate.md) 已用于新局，[旧档](saves.md)沿用原路网。长期客流、租金集中度和两岸平衡留待实际试玩。
- B 山城盘道保留沿山长街、寺庙和两条隧道的方案，后续要区分高低层道路。C 三岛赶集保留茶、窑、灯三岛各自成环、航线两两相连的方案，后续要检查开局分流后能否经常碰面。两者均未排期。

## 0.29.0 已交付

[验收、范围和未测项](release-0.29.md) · [原始反馈与设计评审](https://github.com/bigcowking012-cmyk/dafuweng/blob/168a594/docs/backlog.md)

- B27 车辆开关整块悬停、B28 日落与跨日衔接、B29 玩家文案分层已经落地。操作和展示规则见[反馈与交互](feedback.md)。
- 实装覆盖本轮列出的场景。后续新增的事件和面板继续按分层准则检查，发现个别遗漏再单列。

## 0.30.0 已交付

[本轮验证与试玩](release-0.30.md) · [原始需求、概率表与旧版平衡讨论](https://github.com/bigcowking012-cmyk/dafuweng/blob/3f97428/docs/backlog.md)

- B30 [车辆偏好](items.md)、B31 自用顺序、B32 住宅精装和升级、B33 随机住宿、B35 商场和研究所、B36 游乐园和美食城已完成，见[地产规则](real-estate.md)。
- B34 [保险顺序](economy.md)和[服务回执](feedback.md)已完成。联机暗标仅同步本人补贴状态。
- 旧版大型地产收益估算已由新数值取代，未追加其他平衡调整。后续可根据真人反馈复核。

## 下一版施工待办

### B37 提高保险公司保费

- 保险公司每个保险日的保费由20元提高到30元（+50%）；每个骰点仍对应5天保障，因此每点150元，掷1～6点分别收取150/300/450/600/750/900元（原100/200/300/400/500/600）。现金支付，原保险公司收入统计同步使用实际收取额。
- 保留现行先处理地产、再自动掷骰、动画后手动关闭结果回执的流程。保障天数、续保、人身/车辆赔付、免费人身保单及现有保单剩余天数不变；同步更新所有玩家可见的保费说明与实际公式，按文案分层原则处理。定向检查1～6骰点及续保，避免重复收费。

## 另行评审（未批准为本轮施工）

- 0.19 的33张旧卡改价/平衡评审仍待确认：见[逐项评审](item-review.md)。其中故事/背包与商城界面已在0.20落实；旧卡价格/规则按现行47项表，不重复实施已完成部分，不把历史提案当最新数值。
- 数值平衡、旧卡价格、机器人新卡策略、六人真实跨设备公网、完整真人长局/性能实测仍需以试玩反馈决定时机；不为文档整编重复跑长局。角色技能、开放交易、小游戏等旧候选不自动启动，参见[历史设计快照](https://github.com/bigcowking012-cmyk/dafuweng/blob/1d13ecdcdad0547ecb7aa1b78b1b3ed0d7a39d78/docs/design.md)。
