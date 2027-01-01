# 海湾大亨 0.31.5 · 美食城上菜，酒店迎宾

[下载电脑试玩版 ZIP](https://github.com/bigcowking012-cmyk/dafuweng/archive/refs/tags/v0.31.5.zip)，解压后用浏览器打开 `solo-0.31.5.html`。好友联机在 Node.js 22 及以上版本执行 `npm ci` 和 `npm start`，使用同版客户端。新版布局见 [B52 Beta 8](https://github.com/bigcowking012-cmyk/dafuweng/releases/tag/v0.32.0-beta.8)。

- 美食城每级六道菜，自动掷一次用餐骰，点数固定对应菜品。自家也会上菜，免付餐费。档案内可按点数查菜单。收费和移动奖励沿用原规则。
- 大酒店有五级大堂和客房共十幅入住插画，钟点房和过夜均展示一幅。住宿骰仍决定房费和住宿结果。自家酒店仍免骰免住。两类服务保存本次结果，重连和升级不重新选图。
- [菜单及规则](https://github.com/bigcowking012-cmyk/dafuweng/blob/main/docs/real-estate.md#美食城菜单) · [素材与导出](https://github.com/bigcowking012-cmyk/dafuweng/blob/main/docs/assets.md#美食城与酒店回执)。

## 验证

92 项定向测试通过。对照菜单和导出坐标检查了 30 种菜品，导出 30 道菜、5 个餐厅背景和 10 幅酒店场景。桌面 Chromium 使用定位存档和指定测试点数，实际走入自家 2 级美食城、他人 5 级美食城、1 级酒店钟点房和 5 级酒店过夜。检查独立骰子、画面、费用、加步与恢复日。另用本机好友房检查美食城和酒店未读刷新、已读重连以及读完再升级。

未逐张在浏览器里点击 45 幅图，未做异机公网、真机或真人长局测试，未部署服务器。
