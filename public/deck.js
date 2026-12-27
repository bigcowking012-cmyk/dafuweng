export const deck = [
  [
    11,
    "remote_dice",
    "遥控骰",
    1,
    "掷骰前",
    "自选1～6点，本轮按所选真实点数移动。",
  ],
  [1, "double_dice", "双骰", 0, "掷骰前", "掷两颗独立六面骰，合计2～12点。"],
  [
    2,
    "half_rent",
    "减租券",
    0,
    "自动",
    "下次需付住宅过路费时，按整街应付总额减免50%，最低减免500元（不超过当次应付金额），实付向下取整、最低0。",
  ],
  [
    3,
    "turn",
    "转向卡",
    0,
    "掷骰前",
    "反转移动朝向；若当前在岔路口，沿实际来路返回。之后延续新方向。",
  ],
  [
    4,
    "navigation",
    "导航卡",
    0,
    "掷骰前",
    "下次遇第一个真正岔路口时可自主选路，后续岔路正常随机；超时/离线随机。",
  ],
  [
    5,
    "parity_dice",
    "奇偶骰",
    0,
    "掷骰前",
    "先选奇数或偶数，再从1/3/5或2/4/6均匀抽取真实点数，不是自选数字。",
  ],
  [
    6,
    "building_coupon",
    "建设券",
    0,
    "自用，确认升级时",
    "下一次正常付费升级住宅或大型地产减免50%，最低减免500元，无额外金额上限，但不超过本次升级费用；使用新升级费表计算；不与机器工人叠加、不用于购地。",
  ],
  [
    7,
    "acceleration",
    "加速卡",
    0,
    "掷骰前",
    "本次普通骰最终移动+2步；不与其他移动牌叠加。",
  ],
  [
    8,
    "pickup",
    "拾取卡",
    0,
    "静止时",
    "选择沿现有路网距离1步以内的一只动态礼盒，直接领取，不移动、不触发该格其他效果；无礼盒不消耗。",
  ],
  [9, "insurance", "保险卡", 0, "自用", "免费投保10天，已有保险则续10天。"],
  [
    10,
    "consumption_coupon",
    "消费券",
    0,
    "自动",
    "下次支付大型商业建筑费用减半，实际支付额为原费的50%向下取整；服务照常、地主收实付额，不作用于住宅。",
  ],
  [
    12,
    "worker",
    "机器工人",
    1,
    "自用",
    "选一处已确认归属自己的未满级住宅，远程免费升一级。无需停在该处；同一地产同日最多升级一次。",
  ],
  [
    13,
    "buy_coupon",
    "购地补贴卡",
    1,
    "购地前启用",
    "下一次成功购地由系统返还成交价50%，至少减免1000元，最多不超过实际成交价；竞购未中标全额退回预扣款和卡片。按最终实际成交价结算，原竞价流程不变。",
  ],
  [
    14,
    "free_pass",
    "免租卡",
    1,
    "交付过路费前触发可选",
    "住宅过路费结算前弹出是否使用的选择；确认则全免，地主也不收钱；优先于减租券，不同时消耗。拒绝则正常结算，可触发减租券。商业消费不免。",
  ],
  [
    15,
    "shield",
    "护身卡",
    1,
    "自动",
    "自动抵消一次施加到自己身上的可触发人身保险理赔的伤害（如地雷、意外摔伤、交通事故）。完全抵消则不扣伤害费、不理赔；不抵消乌龟卡、正常租金、商业消费及随机经济政策。",
  ],
  [
    16,
    "roadblock",
    "路障卡",
    1,
    "本人静止时主动放置",
    "立即在自己棋子当前所在的道路格放置路障，公开可见。任何人移动进入该格即提前结束移动、正常落脚，路障消失；放置瞬间及下一次从该格出发均不触发，使用者以后重新进入该格仍可触发。 不再设4天自动消失，触发后移除。",
  ],
  [
    17,
    "mine",
    "地雷卡",
    1,
    "静止时立即放置",
    "立即在自己棋子当前所在道路格放置地雷；首个移动经过或到达者触发，扣800现金、提前结束移动，正常落脚；地雷移除。放置瞬间、从该格出发均不触发，使用者重新进入也可触发。有有效人身保险时赔付800至存款；护身卡抵消伤害则不理赔。无额外停赛。",
  ],
  [
    18,
    "sweeper",
    "机器娃娃",
    1,
    "静止时",
    "本次实际移动自动清除途经的路障/地雷而不触发它们，礼盒保留；不改变骰点和既有正常费用。 静止且尚有未执行的移动时可启用。",
  ],
  [
    19,
    "turtle",
    "乌龟卡",
    1,
    "静止时",
    "所有其他玩家下一天的移动步数固定为1（不限制其他操作） 同日重复不叠加，护身卡不抵消。",
  ],
  [
    20,
    "remodel",
    "改建卡",
    1,
    "自用",
    "选择已开业的自有大型地产，更换为另一现有业态，等级保留、消耗卡片，不额外扣升级费。不改变产权、临街格或住宅规则，未开业地产不适用，同日不重复管理同一建筑。",
  ],
  [
    21,
    "stay",
    "停留卡",
    1,
    "掷骰前",
    "本轮不移动，重新触发所处格的正常落脚效果一次（可买地、升级、设施、命运）；不能与其他移动卡组合。不能绕过当日首购大型地产禁止首次建设的规则。",
  ],
  [
    23,
    "emergency_withdrawal",
    "应急提款卡",
    1,
    "自用",
    "不必经过银行，立即打开银行提款功能，只可将本人可用存款转为现金，无3000上限，不可存款、贷款或交易；至少提取1元才消耗。",
  ],
  [
    24,
    "property_insurance",
    "地产保险卡",
    1,
    "自动",
    "抵消一次本人地产因拆除卡或命运事件而降级的效果；不挡查封、租金变化等非降级效果。",
  ],
  [
    25,
    "boom",
    "涨价卡",
    2,
    "静止时",
    "选定一条住宅街，从下一天起该街属于使用者本人的住宅基础过路费增加50%，持续7天，地价和升级费不变；其他业主不受此卡影响。",
  ],
  [
    26,
    "rent_control",
    "查封卡",
    2,
    "静止时",
    "随机选一条有其他玩家产权且本人产权数量最少的住宅街（并列等概率），接下来7天该街住宅不收租且不能升级；仍可竞购无主地，既有产权不变。",
  ],
  [
    27,
    "demolition",
    "拆除卡",
    2,
    "静止时",
    "随机一处其他玩家的1级以上住宅降一级（保留地皮和产权），只作用一处、不摧毁大地。没有候选则保留卡。",
  ],
  [
    28,
    "shuffle",
    "换位卡",
    2,
    "静止时",
    "本回合结束后，本人与系统抽取的一名其他玩家交换棋子位置和行进方向，下一天从新位置开始；不触发落点、设施、礼盒、陷阱和累计移动奖励。",
  ],
  [
    29,
    "red_stock",
    "红卡",
    2,
    "静止时",
    "选一只现有上市股票，其下一天轮末涨跌幅增加10个百分点（叠加正常行情，不保证上涨）；全体持股及交易玩家共享公开行情。",
  ],
  [
    30,
    "black_stock",
    "黑卡",
    2,
    "静止时",
    "选一只现有上市股票，其下一天轮末涨跌幅减少10个百分点；其他规则同红卡。",
  ],
  [
    32,
    "price_drop",
    "降价卡",
    2,
    "静止时",
    "立即指定某条住宅街，其地价降低50%，持续3天，购地价格和按地价计算的过路费同时降低；不改升级费。到期恢复按城市经济实时计算的正常地价。",
  ],
  [
    33,
    "teleport",
    "传送卡",
    2,
    "掷骰前",
    "传送到地图可行走道路上的随机位置，随机合法朝向，不触发途经或落脚节点（含设施、礼盒、陷阱、房产、命运），替代本轮移动。",
  ],
  [
    34,
    "equal_wealth",
    "均富卡",
    2,
    "静止时",
    "本轮结束时，按全体玩家各自现金+存款的非负余额占比，认缴玩家数×2000元的资金池；如果合计不足则全交，然后所有玩家均分资金池，弹出全房公告。",
  ],
  [
    35,
    "auction_card",
    "拍卖卡",
    2,
    "静止时",
    "随机强制拍卖其他玩家的一栋已建建筑。原业主不能参拍，成交款全归原业主。",
  ],
].map(([no, id, name, tier, timing, description], index) => ({
  no,
  id,
  name,
  tier,
  timing,
  description,
  index,
}));
export const fates = [
  ["city_expropriation", "城市征收", 2, 1],
  ["citywide_expropriation", "全城征收", 2, 1],
  ["forced_auction", "强制拍卖", 2, 2],
  ["found_cash", "路边拾金", 0, 0],
  ["bonus", "工作奖金", 0, 0],
  ["tax_refund", "退税到账", 1, 0],
  ["inheritance", "意外遗产", 2, 0],
  ["jackpot", "幸运中奖", 2, 0],
  ["deposit_bonus", "银行特别红利", 0, 0],
  ["investment_subsidy", "优质投资奖励", 1, 0],
  ["renovation", "免费翻新", 1, 0],
  ["rare_card", "幸运礼包", 1, 0],
  ["insurance_gift", "赠送保险", 0, 0],
  ["travel_bonus", "幸运搭车", 0, 0],
  ["antique", "古董淘宝", 0, 0],
  ["fine", "违规罚款", 0, 1],
  ["repair", "随身物品损坏", 0, 1],
  ["dinner", "请客破费", 0, 1],
  ["cash_tax", "临时个人税", 1, 1],
  ["bank_fee", "银行服务费", 1, 1],
  ["property_damage", "房屋漏水", 2, 1],
  ["lost_card", "道具遗失", 1, 1],
  ["fall", "意外摔伤", 0, 1],
  ["crash", "交通事故", 1, 1],
  ["traffic_delay", "临时交通管制", 0, 1],
  ["save_cash", "自动储蓄", 0, 2],
  ["ordinary_day", "平安无事", 0, 2],
].map(([id, name, tier, tone]) => ({ id, name, tier, tone }));
export const cards = Object.fromEntries(deck.map((c) => [c.id, c.index]));
export const powers = deck.map((c) => c.name);
export const movement = [
  "remote_dice",
  "double_dice",
  "turn",
  "navigation",
  "parity_dice",
  "acceleration",
  "sweeper",
  "stay",
  "teleport",
];
export const choose = (a) => a[Math.floor(Math.random() * a.length)];
export function rarity(a, b) {
  const roll = Math.random() * 100;
  return roll < a ? 0 : roll < a + b ? 1 : 2;
}
// A bounded, private receipt list preserves gains and uses even in the same snapshot.
function cardReceipt(p, index, count) {
  const list = (p.cardFX ??= []);
  list.push({ seq: (list.at(-1)?.seq ?? 0) + 1, index, count });
  if (list.length > 12) list.shift();
}
export function take(p, id) {
  const i = cards[id];
  if (!p.cards[i]) return false;
  p.cards[i]--;
  cardReceipt(p, i, -1);
  return true;
}
export function give(p, i, count = 1) {
  while (p.cards.length <= i) p.cards.push(0);
  p.cards[i] += count;
  cardReceipt(p, i, count);
  return powers[i];
}
export function drawCard(p, tier = rarity(60, 34)) {
  const c = choose(deck.filter((x) => x.tier === tier));
  give(p, c.index);
  return c;
}
export const discount = (amount) =>
  Math.min(Math.floor(amount / 2), Math.max(0, amount - 500));

export const shopPrices = Object.freeze({
  double_dice: 450,
  half_rent: 400,
  turn: 250,
  navigation: 350,
  parity_dice: 300,
  building_coupon: 650,
  acceleration: 300,
  pickup: 180,
  insurance: 450,
  consumption_coupon: 350,
  remote_dice: 1000,
  worker: 1300,
  buy_coupon: 800,
  free_pass: 1500,
  shield: 500,
  roadblock: 650,
  mine: 650,
  sweeper: 500,
  turtle: 1800,
  remodel: 800,
  stay: 1000,
  emergency_withdrawal: 650,
  property_insurance: 850,
  boom: 1800,
  rent_control: 2000,
  demolition: 1400,
  shuffle: 1000,
  red_stock: 1800,
  black_stock: 1800,
  price_drop: 1500,
  teleport: 1000,
  equal_wealth: 2400,
  auction_card: 2400,
});
