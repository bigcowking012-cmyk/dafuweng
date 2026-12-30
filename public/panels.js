export { announce } from "./bulletins.js";
import { pictogram, rarityNames } from "./icons.js";
import {
  plannable,
  cards,
  deck,
  movement,
  shopPrices,
  anecdotes,
} from "./deck.js";
import { available, targets } from "./actions.js";
import { landmarkId } from "./landmarks.js";
import { tiles, businesses, districts, service, fee } from "./city.js";
import { models, adjusted, lots, relocation } from "./gear.js";
import { spendable } from "./economy.js";

const story = (c) =>
  '<aside class="tale"><b>道具轶事</b>' + anecdotes[c.no] + "</aside>";
function group(c) {
  if (movement.includes(c.id)) return "移动";
  if (["free_pass", "building_coupon", "buy_coupon"].includes(c.id))
    return "付款";
  return c.timing === "自动" ? "自动" : "主动";
}
export function inventory(g, p, btn, index, filter = "全部") {
  const owned = deck
    .filter(
      (c) => p.cards[c.index] && (filter === "全部" || group(c) === filter),
    )
    .sort((a, b) => a.no - b.no);
  const selected = owned.find((c) => c.index === index) || owned[0];
  const controls = ["全部", "移动", "主动", "付款", "自动"]
    .map((k) => btn(k, "filter:" + k, k === filter ? "gold" : ""))
    .join("");
  return `<div class="goodsBar"><nav>${controls}</nav><span>${p.planned ? "已预用 " + deck[cards[p.planned.id]].name : p.roll ? "今日已移动" : "移动 1 / 1"}　主动 ${p.active ? 0 : 1} / 1</span></div>
 <div class="goodsLayout"><div class="itemGrid">${owned.map((c) => `<button data-card="${c.index}" data-cmd="detail:${c.index}" class="itemSlot rarity${c.tier} ${selected === c ? "chosenGoods" : ""}" title="${c.description}" aria-label="${c.name} × ${p.cards[c.index]}">${pictogram(c.id)}<b>${p.cards[c.index]}</b><span>${c.name}</span></button>`).join("") || "<p>这里暂时没有道具</p>"}</div>
 <section class="goodsInfo">${selected ? itemDetails(g, p, selected.index, btn) : "<p>在路上捡到道具，或停在商城补货。</p>"}</section></div>`;
}
function faces(btn, disabled, g, p) {
  return (
    '<div class="faces">' +
    [1, 2, 3, 4, 5, 6]
      .map((n) =>
        btn(
          n +
            " 点" +
            (adjusted(g, p, n) !== n ? " → " + adjusted(g, p, n) + " 步" : ""),
          "dice:" + n,
          "",
          disabled,
        ),
      )
      .join("") +
    "</div>"
  );
}
export function itemDetails(g, p, i, btn) {
  const c = deck[i],
    count = p.cards[i] || 0;
  const automatic =
    c.timing === "自动" ||
    c.id === "free_pass" ||
    ["building_coupon", "buy_coupon"].includes(c.id);
  const can = !automatic && available(g, p, c);
  const later = p.roll && !p.remaining && plannable.includes(c.id),
    queued = p.planned?.id === c.id;
  const why = queued
    ? "已选好，下次能用时自动使用"
    : p.planned && movement.includes(c.id)
      ? "先取消上次选好的移动道具"
      : later && can
        ? "现在选好，下次掷骰时用"
        : !count
          ? "已用完"
          : automatic
            ? c.id === "free_pass"
              ? "交房租前会问你用不用"
              : c.id.endsWith("_coupon") && c.id !== "consumption_coupon"
                ? "付款时可选用"
                : "满足条件时自动生效"
            : can
              ? "现在可使用"
              : p.ready || g.over
                ? "本轮行动已结束"
                : movement.includes(c.id)
                  ? p.stay
                    ? "室内停留期间无法移动"
                    : p.roll
                      ? "请在掷骰前使用"
                      : p.turtle === g.round
                        ? "中了乌龟卡，今天只能走一步"
                        : c.id === "turn"
                          ? "还没走过路，不能掉头"
                          : "导航已经生效"
                  : p.remaining
                    ? "请先走完剩余步数"
                    : p.active
                      ? "今天已使用主动道具"
                      : c.id === "emergency_withdrawal"
                        ? "没有可用存款"
                        : ["mine", "roadblock"].includes(c.id)
                          ? "这里已有障碍，或地图上已有 4 处障碍"
                          : "目前没有可用目标";
  const reason =
    can ||
    automatic ||
    p.active ||
    p.ready ||
    (p.roll && movement.includes(c.id))
      ? why
      : {
          ebike:
            p.vehicle?.id === "ebike" ? "已骑上电瓶车" : "在室外停稳后才能骑车",
          car: p.vehicle?.id === "car" ? "已经在开车" : "在室外停稳后才能开车",
          net: "在室外停稳后才能挂网",
          sweeper: "回到街上，停稳后才能派出机器娃娃",
          bell: "请在道具商城有余货时使用",
          checkout: "仅限酒店休息日",
          crane: "你得有一栋能搬的住宅和一块自己的住宅空地",
          barter: "同一种道具要有两件以上，才能拿一件去换",
          airdrop: "已有空投或空位不足",
          home: "你得在别处有一栋自己的住宅",
        }[c.id] || why;
  const action = queued
    ? btn("取消预用", "cancelPlan:" + p.planned.at, "full", p.ready || g.over)
    : later && c.id !== "parity_dice"
      ? btn("预用" + c.name, "reserve:" + i, "gold full", !can)
      : c.id === "remote_dice"
        ? faces(btn, !can, g, p)
        : c.id === "parity_dice"
          ? '<div class="pair">' +
            btn("奇 1 / 3 / 5", "odd:1", "", !can) +
            btn("偶 2 / 4 / 6", "odd:0", "", !can) +
            "</div>"
          : automatic
            ? ""
            : btn(
                models[c.id] ? "挑选款式" : "使用" + c.name,
                "pick:" + i,
                "gold full",
                !can,
              );
  return `<div class="cardDetail rarity${c.tier}">${pictogram(c.id)}<div><h3>${c.name}</h3><b>${rarityNames[c.tier]} · ${group(c)} · 持有 ${count}</b><p>${c.timing}</p></div></div><p>${c.description}</p>${story(c)}<footer><small>${reason}</small>${action}</footer>`;
}
export function storefront(g, p, cash, btn, slot = 0) {
  const item = p.shelf[slot] || p.shelf[0],
    c = deck[item.index],
    price = shopPrices[c.id],
    diff = cash - price;
  const left = p.shelf.filter((s) => !s.sold).length;
  return `<div class="storeHead"><b>可用现金 ¥ ${cash.toLocaleString("en-US")}</b>${p.cards[cards.bell] ? btn("换货铃 · 更换剩余 " + left + " 件", "restock", "gold", !available(g, p, deck[cards.bell])) : "<span>每件只能买一次，下次来会补货</span>"}</div>
 <div class="goodsLayout"><div class="shelf">${p.shelf
   .map((s, i) => {
     const a = deck[s.index],
       price = shopPrices[a.id];
     return `<button data-cmd="shelf:${i}" class="shelfItem rarity${a.tier} ${s.sold ? "sold" : ""} ${s === item ? "chosenGoods" : ""}">${pictogram(a.id)}<div><strong>${a.name}</strong><small>${rarityNames[a.tier]} · 持有 ${p.cards[a.index] || 0}</small></div><b>${s.sold ? "已售罄" : "¥ " + price}</b></button>`;
   })
   .join("")}</div><section class="goodsInfo">
 <div class="cardDetail rarity${c.tier}">${pictogram(c.id)}<div><h3>${c.name}</h3><b>${group(c)} · ${c.timing}</b></div></div>
 <p>${c.description}</p>${story(c)}<footer><b>${item.sold ? "本件已购入" : diff < 0 ? "还差 ¥ " + -diff : "实付 ¥ " + price + "　买后现金 ¥ " + diff.toLocaleString("en-US")}</b>${btn(item.sold ? "已售罄" : "购买 " + c.name, "purchase:" + p.shelf.indexOf(item), "gold full", item.sold || diff < 0)}</footer></section></div>`;
}
export function garage(id, btn, change = false) {
  return (
    '<div class="garage">' +
    models[id]
      .map((name, i) =>
        btn(
          '<canvas data-ride="' +
            id +
            '" data-skin="' +
            i +
            '" width="312" height="336"></canvas>' +
            name,
          (change ? "skin:" : "use:") + i,
        ),
      )
      .join("") +
    "</div>"
  );
}
// One-glance effects for timed decisions. The detailed rules live in deck.
export const choiceHint = {
  remote_dice: "自选骰子点数",
  double_dice: "掷两颗骰子",
  half_rent: "下次住宅租金至少减半",
  turn: "沿来路掉头走",
  navigation: "途中岔路自己选",
  parity_dice: "只掷奇数或偶数",
  building_coupon: "建设费至少减半",
  acceleration: "普通骰多走两步",
  pickup: "拿走附近一件物品",
  insurance: "免费投人身保险",
  consumption_coupon: "商业服务费减半",
  worker: "自家住宅免费升一级",
  buy_coupon: "买到地后返还地款",
  free_pass: "免交整笔住宅租金",
  shield: "挡一次人身伤害",
  roadblock: "拦停先经过的人",
  mine: "埋在脚下，炸伤来人",
  sweeper: "清走前方陷阱和物品",
  turtle: "明天别人只走一步",
  remodel: "免费更换大楼生意",
  stay: "原地再触发一次",
  emergency_withdrawal: "随时从存款中取钱",
  property_insurance: "挡一次建筑降级",
  boom: "提高自家一条街的租金",
  rent_control: "暂停一条街收租",
  demolition: "随机降低别人的住宅等级",
  shuffle: "日末随机与人换位",
  red_stock: "推高一只股票的涨跌幅",
  black_stock: "压低一只股票的涨跌幅",
  price_drop: "一条街的地价减半",
  teleport: "随机传送，不触发落脚",
  equal_wealth: "钱多的人补贴钱少的人",
  auction_card: "公开拍卖别人的一栋楼",
  ebike: "可选多走三步",
  car: "可选多掷一颗骰子",
  tiny_dice: "只掷出一到三点",
  net: "捞起沿途第一件物品",
  bell: "换一批商城商品",
  mail: "随时把现金存进银行",
  brake: "在前方第一个路口停下",
  checkout: "住店休息日也能出发",
  crane: "把住宅搬到自家空地",
  barter: "交出重复道具，二选一",
  home: "回自家住宅，不触发落脚",
  mirror: "骰子正反面选一个",
  reverse: "明天直路上的人都掉头",
  airdrop: "明天空投稀有道具",
};

export function pickOne(g, p, btn) {
  const q = p.choice;
  return (
    '<p>还剩 <b data-time="' +
    q.end +
    '"></b> · 超时自动选择左侧</p><div class="pair chooseTwo">' +
    q.options
      .map((n, i) => {
        const c = deck[n];
        return btn(
          q.id === "mirror"
            ? "<strong>" + n + " 点</strong>走 " + adjusted(g, p, n) + " 步"
            : pictogram(c.id) +
                c.name +
                "<small>" +
                choiceHint[c.id] +
                "</small>",
          "takeOption:" + i,
          i ? "" : "gold",
        );
      })
      .join("") +
    "</div>" +
    (q.id === "mirror"
      ? ""
      : `<div class="choiceNotes">${q.options.map((n) => `<div><b>${deck[n].name}</b>　${deck[n].description}</div>`).join("")}</div>`)
  );
}
export function selectCard(g, p, i, btn, site, cash) {
  const c = deck[i],
    id = c.id;
  let content = "";
  const use = (label, k) => btn(label, "use:" + k, "full");
  const choices = targets(g, p, id) || [];
  if (id === "remote_dice") content = faces(btn, !available(g, p, c), g, p);
  else if (models[id])
    content =
      (p.vehicle
        ? "<p>换车后，旧车和充电奖励都会消失。主动换车没有保险赔款。</p>"
        : "") + garage(id, btn);
  else if (id === "home")
    content = choices
      .map((k) =>
        use("返回 " + tiles[k].name + " · " + g.board[k].lv + " 级", k),
      )
      .join("");
  else if (id === "barter")
    content = choices
      .map((k) =>
        use(
          "交出 1 件" +
            deck[k].name +
            " · 换" +
            rarityNames[deck[k].tier] +
            "道具",
          k,
        ),
      )
      .join("");
  else if (id === "crane")
    content =
      site == null
        ? choices
            .map((k) =>
              btn(
                "搬出 " + g.board[k].name + " · " + g.board[k].lv + " 级",
                "site:" + k,
                "full",
              ),
            )
            .join("")
        : choices.includes(site)
          ? lots(g, p, true)
              .map((t) =>
                use(
                  "搬至" +
                    t.name +
                    "<small>整街租金　" +
                    relocation(g, site, t.parcel).join("　") +
                    "</small>",
                  site * g.board.length + t.parcel,
                ),
              )
              .join("")
          : "原址已经不可用";
  else if (id === "mail") {
    const max = Math.max(0, cash);
    content =
      "<label>可存入 ¥ " +
      max +
      '<input id="sendCash" type="range" min="0" max="' +
      max +
      '" value="' +
      max +
      '"><input type="number" id="withdraw" min="1" required max="' +
      max +
      '" value="' +
      max +
      '"></label><p id="afterCash">存后现金 ' +
      (p.cash - max) +
      " · 存款 " +
      (p.bank + max) +
      "</p>" +
      btn("确认存入", "withdrawNow", "full gold", !max);
  } else if (id === "double_dice")
    content = btn("确认掷双骰", "dice:7", "ok full");
  else if (id === "emergency_withdrawal") {
    const max = spendable(g, p);
    content =
      "<label>可提取 " +
      max +
      ' 元<input type="number" min="1" max="' +
      max +
      '" step="1" id="withdraw" value="' +
      max +
      '"></label>' +
      btn("提取到现金", "withdrawNow", "full gold");
  } else if (id === "parity_dice")
    content = use("奇数 · 1 / 3 / 5", 1) + use("偶数 · 2 / 4 / 6", 0);
  else if (id === "remodel" && site != null) {
    const t = g.board[site];
    content = kindChoices(
      t.lv,
      "用卡改建",
      (label, j) => use(label, site * 10 + j),
      t.kind,
      t,
    );
  } else if (
    [
      "worker",
      "pickup",
      "remodel",
      "boom",
      "price_drop",
      "red_stock",
      "black_stock",
    ].includes(id)
  ) {
    content = choices
      .map((k) => {
        if (id === "remodel")
          return btn(
            g.board[k].name + " · " + businesses[g.board[k].kind][0],
            "site:" + k,
            "full",
          );
        if (id === "worker")
          return use(
            g.board[k].name +
              " · " +
              g.board[k].lv +
              " → " +
              (g.board[k].lv + 1) +
              " 级",
            k,
          );
        if (id === "pickup")
          return use(
            tiles[tiles[k].parcel].name +
              " · " +
              (deck.find((c) => c.id === g.drops?.[k]?.card)?.name ||
                "神秘礼包"),
            k,
          );
        if (id.endsWith("_stock"))
          return use(g.stocks[k].name + " · ¥ " + g.stocks[k].price, k);
        const s = g.streets[k];
        return (
          btn(
            districts[s.d] + " · " + s.name,
            "street:" + k,
            "full" + (site === k ? " chosen" : ""),
          ) + (site === k ? use("确认选择 " + s.name, k) : "")
        );
      })
      .join("");
  } else content = use("确认使用", 0);
  return (
    "<p>" + c.description + "</p>" + content + btn("返回背包", "items", "full")
  );
}

// Main action and inspection are separate targets, including on touch screens.
export function kindChoices(lv, price, button, exclude = -1, lot) {
  const tiles = businesses
    .map(([name, fees, what], i) => {
      if (i === exclude) return "";
      const { info, cost } = service(i, lv);
      const effect =
        i === 2
          ? "随机给来访者的一处地产升 1 级。无地可升就不接单、不收费。"
          : what;
      const detail = `<b>${name} · ${lv} 级</b>　访客付给你 ${fee({ ...lot, kind: i, lv })} 元。${effect}<br>${info}。自己来免服务费${cost ? "，仍要付经营成本" : ""}。<br><small>1～5 级基础收费（元）　${fees.join(" / ")}</small>`;
      return `<div class="kindTile">${button(`<canvas data-art="${landmarkId(i, lv)}"></canvas><b>${name}</b><span>${price}</span>`, i)}<button type="button" class="peekKind" aria-label="查看${name}详情">详情</button><template>${detail}</template></div>`;
    })
    .join("");
  return `<div class="kinds">${tiles}</div><div class="kindDetails" aria-live="polite">悬停或点「详情」查看经营效果和访客收费。<br>点击建筑图片${exclude >= 0 ? "使用改建卡，保留等级" : "选择建筑"}。</div>`;
}
