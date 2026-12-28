# 海湾大亨 · 事件弹窗补画清单

[施工记录](release-0.18.md) · [命运效果](fate-events.md) · [故事原文](bay-stories.md) · [现有素材映射](../public/event-art.js)

**当前全部可显示，下表每个故事的专属场景均待绘制。** 复用本项目的日景或夜景海湾、当事人角色及表情、事件图标。表内列出图标键。插画不画死姓名、卡名、价格、日期、是否赔付或分支结果，正文和结果由游戏叠加。角色与前景留出独立图层。图标在 `public/event-art.js` 和 `public/icons.js` 中，可按表内编号查故事。

## 建议顺序

1. 优先画十则全房新闻、入院和拘留、灯塔接力、换地及三幕连载。快讯需要突出当事人。出现护身卡或保险抵消时应改用安全结局。
2. 同题材复用场景。医院和警察局已有建筑与室内画面，后续单独画事件特写。连载每条先做一张主图，二、三幕沿用构图替换小物件，分支结局避免提前揭底。单篇可共用街景。
3. 已有公开拍卖、暗标、中标、退款、周报、排名六张大图，沿用 `public/events.webp`。涉及征收或闲置空地时，需补的是故事卡情境图，后续举牌流程继续用原图。六种周政策复用周报，不另开全屏弹窗。

总计 128 个开场、34 个续篇和 10 则快讯，共 172 个展示位置。允许多处共用一张原画。修改故事稿后按顺序运行 `node scripts/stories.mjs` 和 `node scripts/event-art.mjs` 更新清单。

## 全房快讯

| 编号 | 标题 | 复用图标 | 专属场景 |
|---|---|---|---|
| N01 | 全市找了三天的噪音源已查明 | `coins` | 待绘制 |
| N02 | 邻里节拔河赛首次出现平局 | `gift` | 待绘制 |
| N03 | 公证员跑出了个人最好成绩 | `coins` | 待绘制 |
| N04 | 公交公司为一位乘客补发福利 | `double_dice` | 待绘制 |
| N05 | 湿滑路段已增设提示牌 | `aid` | 待绘制 |
| N06 | 巡游车队发生低速碰撞 | `aid` | 待绘制 |
| N07 | 找到钱包的请联系失主 | `bill` | 待绘制 |
| N08 | 楼里连续三晚传出汽笛声 | `tools` | 待绘制 |
| N09 | 硬币清点机刷新纪录 | `coins` | 待绘制 |
| N10 | 取款机旁排起长队 | `coins` | 待绘制 |

## 三幕连载

| 编号 | 标题 | 复用图标 | 专属场景 |
|---|---|---|---|
| S01-1 | 黄脚环七号 | `coins` | 待绘制 |
| S01-2 | 黄脚环七号 · 研究受阻 | `coins` | 待绘制 |
| S01-3 | 黄脚环七号 · 原来如此 | `coins` | 待绘制 |
| S02-1 | 没人敢吃的鱼 | `consumption_coupon` | 待绘制 |
| S02-2 | 没人敢吃的鱼 · 它学会了 | `consumption_coupon` | 待绘制 |
| S02-3 | 没人敢吃的鱼 · 账单 | `consumption_coupon` | 待绘制 |
| S03-1 | 有一封信比你早到 | `navigation` | 待绘制 |
| S03-2 | 有一封信比你早到 · 今天寄出 | `navigation` | 待绘制 |
| S03-3 | 有一封信比你早到 · 从前寄出 | `navigation` | 待绘制 |
| S04-1 | 电影里的第三块石头 | `coins` | 待绘制 |
| S04-2 | 电影里的第三块石头 · 首映 | `coins` | 待绘制 |
| S04-3 | 电影里的第三块石头 · 影评 | `coins` | 待绘制 |
| S05-1 | 返航的空船 | `coins` | 待绘制 |
| S05-2 | 返航的空船 · 第二排左边 | `coins` | 待绘制 |
| S05-3 | 返航的空船 · 接班 | `coins` | 待绘制 |
| S06-1 | 装修队说再等五分钟 | `remodel` | 待绘制 |
| S06-2 | 装修队说再等五分钟 · 快了 | `remodel` | 待绘制 |
| S06-3 | 装修队说再等五分钟 · 终于接通 | `remodel` | 待绘制 |
| S07-1 | 第一次当房东 | `boom` | 待绘制 |
| S07-2 | 第一次当房东 · 临时演员 | `boom` | 待绘制 |
| S07-3 | 第一次当房东 · 观众来信（两种结局） | `boom` | 待绘制 |
| S08-1 | 从未失手的算命摊 | `bill` | 待绘制 |
| S08-2 | 从未失手的算命摊 · 免费追问 | `bill` | 待绘制 |
| S08-3 | 从未失手的算命摊 · 验证（两种结局） | `bill` | 待绘制 |
| S09-1 | 我家的电梯去过太空 | `remodel` | 待绘制 |
| S09-2 | 我家的电梯去过太空 · 首航 | `remodel` | 待绘制 |
| S09-3 | 我家的电梯去过太空 · 紧急澄清 | `remodel` | 待绘制 |
| S10-1 | 美食街的卧底 | `coins` | 待绘制 |
| S10-2 | 美食街的卧底 · 接头 | `coins` | 待绘制 |
| S10-3 | 美食街的卧底 · 收网 | `coins` | 待绘制 |
| S11-1 | 末班出租车 | `acceleration` | 待绘制 |
| S11-2 | 末班出租车 · 寻人 | `acceleration` | 待绘制 |
| S11-3 | 末班出租车 · 照片 | `acceleration` | 待绘制 |
| S12-1 | 小满的第一家公司 | `red_stock` | 待绘制 |
| S12-2 | 小满的第一家公司 · 主营业务 | `red_stock` | 待绘制 |
| S12-3 | 小满的第一家公司 · 股东信（两种结局） | `red_stock` | 待绘制 |
| S13-1 | 幸福路的第三把椅子 | `gift` | 待绘制 |
| S13-2 | 幸福路的第三把椅子 · 空着的那把 | `gift` | 待绘制 |
| S13-3 | 幸福路的第三把椅子 · 放学 | `gift` | 待绘制 |
| S14-1 | 全市最小的台风 | `lost` | 待绘制 |
| S14-2 | 全市最小的台风 · 路径预报 | `lost` | 待绘制 |
| S14-3 | 全市最小的台风 · 解除预警 | `lost` | 待绘制 |
| S15-1 | 门牌号失踪案 | `building_coupon` | 待绘制 |
| S15-2 | 门牌号失踪案 · 线索 | `building_coupon` | 待绘制 |
| S15-3 | 门牌号失踪案 · 破案 | `building_coupon` | 待绘制 |
| S16-1 | 折返的掌声 | `navigation` | 待绘制 |
| S16-2 | 折返的掌声 · 两声掌声 | `navigation` | 待绘制 |
| S16-3 | 折返的掌声 · 演出结束（两种结局） | `navigation` | 待绘制 |
| S17-1 | 从海上寄来的账单 | `meal` | 待绘制 |
| S17-2 | 从海上寄来的账单 · 瓶中信 | `meal` | 待绘制 |
| S17-3 | 从海上寄来的账单 · 老照片 | `meal` | 待绘制 |

## 单篇与朋友局故事

| 编号 | 标题 | 复用图标 | 专属场景 |
|---|---|---|---|
| A01 | 你的背影很稳健 | `coins` | 待绘制 |
| A02 | 你有一艘船 | `coins` | 待绘制 |
| A03 | 第一个没按错的人 | `coins` | 待绘制 |
| A04 | 股东大会最佳提问 | `red_stock` | 待绘制 |
| A05 | 乱停的代价 | `bill` | 待绘制 |
| A06 | 一夜成名 | `bill` | 待绘制 |
| A07 | 绝密文件 | `bill` | 待绘制 |
| A08 | 信封上的字 | `coins` | 待绘制 |
| A09 | 一笔算了三年 | `coins` | 待绘制 |
| A10 | 海景工位 | `black_stock` | 待绘制 |
| A11 | 请留下来合影 | `red_stock` | 待绘制 |
| A12 | 槌子先响了 | `auction_card` | 待绘制 |
| B01 | 退潮了 | `coins` | 待绘制 |
| B02 | 七号挑的 | `gift` | 待绘制 |
| B03 | 我们很有信心 | `insurance` | 待绘制 |
| B04 | 顺风车 | `acceleration` | 待绘制 |
| B05 | 真正的防水测试 | `tools` | 待绘制 |
| B06 | 大海听见了 | `bill` | 待绘制 |
| B07 | 向后一点 | `aid` | 待绘制 |
| B08 | 近道 | `roadblock` | 待绘制 |
| B09 | 证件照很像 | `roadblock` | 待绘制 |
| B10 | 纯属自用 | `roadblock` | 待绘制 |
| B11 | 还差一枚章 | `navigation` | 待绘制 |
| B12 | 只有本地人知道 | `navigation` | 待绘制 |
| C01 | 还是老规矩 | `coins` | 待绘制 |
| C02 | 随便吃点 | `meal` | 待绘制 |
| C03 | 修个门铃 | `remodel` | 待绘制 |
| C04 | 四楼的鱼 | `leak` | 待绘制 |
| C05 | 旧书回收 | `lost` | 待绘制 |
| C06 | 让一下 | `navigation` | 待绘制 |
| C07 | 失物招领处 | `gift` | 待绘制 |
| C08 | 试吃员守则 | `consumption_coupon` | 待绘制 |
| C09 | 应急的钱 | `coins` | 待绘制 |
| C10 | 蓝色还有吗 | `building_coupon` | 待绘制 |
| C11 | 先把饭吃了 | `coins` | 待绘制 |
| C12 | 楼上楼下 | `worker` | 待绘制 |
| D01 | 人类组冠军 | `coins` | 待绘制 |
| D02 | 自动泊车 | `aid` | 待绘制 |
| D03 | 正在更新 | `roadblock` | 待绘制 |
| D04 | 扫地机长大了 | `sweeper` | 待绘制 |
| D05 | 试装样板间 | `remodel` | 待绘制 |
| D06 | 万能复印机 | `shuffle` | 待绘制 |
| D07 | 街景穿帮 | `boom` | 待绘制 |
| D08 | 语音消防门 | `tools` | 待绘制 |
| D09 | 倒着拆箱 | `tools` | 待绘制 |
| D10 | 一块空白 | `auction_card` | 待绘制 |
| D11 | 地铁口差一点 | `demolition` | 待绘制 |
| D12 | 请把透明纸翻过来 | `demolition` | 待绘制 |
| E01 | 拼桌 | `gift` | 待绘制 |
| E02 | 两把钥匙 | `shuffle` | 待绘制 |
| E03 | 今晚谁开灯 | `gift` | 待绘制 |
| E04 | 我出一百零一 | `navigation` | 待绘制 |
| E05 | 回头客 | `consumption_coupon` | 待绘制 |
| E06 | 房东的房东 | `coins` | 待绘制 |
| E07 | 本店也接散客 | `boom` | 待绘制 |
| E08 | 你倒是走啊 | `acceleration` | 待绘制 |
| E09 | 太熟练了 | `coins` | 待绘制 |
| E10 | 我们见过 | `navigation` | 待绘制 |
| E11 | 这是最后一张 | `coins` | 待绘制 |
| E12 | 退房小插曲 | `coins` | 待绘制 |

## 基础命运

| 编号 | 标题 | 复用图标 | 专属场景 |
|---|---|---|---|
| city_expropriation | 城市征收 | `demolition` | 待绘制 |
| citywide_expropriation | 全城征收 | `demolition` | 待绘制 |
| forced_auction | 强制拍卖 | `auction_card` | 待绘制 |
| found_cash | 路边拾金 | `coins` | 待绘制 |
| bonus | 工作奖金 | `coins` | 待绘制 |
| tax_refund | 退税到账 | `coins` | 待绘制 |
| inheritance | 意外遗产 | `coins` | 待绘制 |
| jackpot | 幸运中奖 | `coins` | 待绘制 |
| deposit_bonus | 储户答谢礼 | `coins` | 待绘制 |
| investment_subsidy | 投资奖励 | `red_stock` | 待绘制 |
| renovation | 免费翻新 | `remodel` | 待绘制 |
| rare_card | 幸运礼包 | `gift` | 待绘制 |
| insurance_gift | 赠送保险 | `insurance` | 待绘制 |
| travel_bonus | 幸运搭车 | `acceleration` | 待绘制 |
| fine | 违规罚款 | `bill` | 待绘制 |
| repair | 随身物品损坏 | `tools` | 待绘制 |
| dinner | 请客破费 | `meal` | 待绘制 |
| cash_tax | 临时个人税 | `bill` | 待绘制 |
| bank_fee | 银行服务费 | `bill` | 待绘制 |
| property_damage | 房屋漏水 | `leak` | 待绘制 |
| lost_card | 道具遗失 | `lost` | 待绘制 |
| fall | 意外摔伤 | `aid` | 待绘制 |
| crash | 交通事故 | `aid` | 待绘制 |
| traffic_delay | 临时交通管制 | `roadblock` | 待绘制 |
| save_cash | 自动储蓄 | `coins` | 待绘制 |
| ordinary_day | 平安无事 | `navigation` | 待绘制 |
| found_item | 失物招领 | `gift` | 待绘制 |
| shopping_discount | 消费优惠 | `consumption_coupon` | 待绘制 |
| lost_wallet | 钱袋遗失 | `bill` | 待绘制 |
| pocket_money | 取回零用钱 | `coins` | 待绘制 |
| construction_gift | 建材促销 | `building_coupon` | 待绘制 |
| street_cleanup | 市政清扫 | `sweeper` | 待绘制 |
| neighbor_gift | 邻里联欢 | `gift` | 待绘制 |
| port_trespass | 擅闯封闭码头 | `roadblock` | 待绘制 |
| loan_relief | 贷款减免 | `coins` | 待绘制 |
| hardship_aid | 困难补助 | `coins` | 待绘制 |
| business_renovation | 商业翻新 | `remodel` | 待绘制 |
| investment_loss | 投资失误 | `black_stock` | 待绘制 |
| item_exchange | 道具置换 | `shuffle` | 待绘制 |
| neighborhood_build | 邻里共建 | `worker` | 待绘制 |
| street_promotion | 街区推广 | `boom` | 待绘制 |
| business_inspection | 商业检查 | `tools` | 待绘制 |
| forged_permit | 伪造通行证 | `roadblock` | 待绘制 |
| stock_award | 证券奖励 | `red_stock` | 待绘制 |
| equipment_damage | 商业设备损坏 | `tools` | 待绘制 |
| smuggling_arrest | 海关查获 | `roadblock` | 待绘制 |
| vacant_land_auction | 闲置土地拍卖 | `auction_card` | 待绘制 |
| property_swap | 地产互换 | `shuffle` | 待绘制 |
| bay_postcard | 海湾明信片 | `navigation` | 待绘制 |
| ferry_notice | 渡口领航员 | `navigation` | 待绘制 |
| lighthouse_relay | 点亮灯塔 | `gift` | 待绘制 |
