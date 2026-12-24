# 项目开发协作约定

## 开始任务

先读 [README](README.md) 和[当前设计稿](docs/design.md)，再按任务范围查看相关代码及阶段记录。开始项目开发前读取以下两份个人公约，沿用其中的默认约束。

- [个人程序开发通用准则](https://github.com/bigcowking012-cmyk/knowledge/blob/main/topics/software-engineering/personal-development-principles.md)
- [个人游戏开发补充准则](https://github.com/bigcowking012-cmyk/knowledge/blob/main/topics/game-design/personal-game-development-principles.md)

私有知识库无法访问时说明限制，按本项目已确认规则继续可做的部分。用户当次要求和已确认的项目约束优先。设计评审阶段只更新相应文档。草案中的候选方案不代表已批准施工。

## 开发与交付

- 优先电脑网页和键鼠，先让朋友能顺畅玩完一局。控制维护成本和 AI 额度，优先复用成熟方案。可信好友房默认无需注册、商业匹配或复杂反作弊。
- 地产、地图、卡牌等采用稳定 ID，数值与逻辑分离。同一规则只维护一处定义。客户端及时反馈，服务端统一结算共享结果。保留防止重复操作、回合错乱和掉线丢失席位的必要检查。
- 先查项目素材，再查[共享素材目录](https://github.com/bigcowking012-cmyk/sucaiqingdan)。缺少原件时可先用程序图形占位。需要提取素材时，先读共享库 AGENTS.md，再按其规则更新根目录 REQUEST.csv，保留其他项目记录。项目内记录来源、许可、文件映射和接入状态。确需生图时优先同类合图，保留切图信息。
- 设计决定、未完成项和验证结果写回仓库。按改动做定向测试，核心流程变化时做代表性完整回归。分别记录脚本模拟、同机多浏览器、异机公网及真人试玩结果。
- 完成约定开发与验收后优先通过 GitHub Release 交付，附运行方式、变更和未测项。服务器部署单独授权。
