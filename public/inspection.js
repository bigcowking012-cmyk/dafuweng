import { businessName, peers } from "./city.js";
import { buildCost } from "./game.js";
import { factorySellRate } from "./ledger.js";
import { insuranceStatus } from "./insurance.js";
import { landmarkId } from "./landmarks.js";
import {
  districts,
  graduated,
  trainingPoints,
  signpost,
  neighbors,
  exits,
  arrow,
  levels,
  offices,
  service,
  feeRange,
  serviceFee,
  hasContract,
  decorPercent,
  businesses,
  cost,
  baseCost,
  fee,
  rent,
  salePrice,
  menuDish,
  serviceDiceNames,
  contributors,
  parcel,
} from "./city.js";
import { factoryLimit, stockFeeText } from "./economy.js";
import { rules, examChance } from "./visits.js";
import { valueOfLot } from "./auction.js";
import { tuning } from "./industry.js";
import { cards, deck, discount } from "./deck.js";
import { roles } from "./roles.js";
import { fmt, money, esc, icon } from "./hud.js";

const image = (k) => `<canvas aria-hidden="true" data-art="${k}"></canvas>`;
const art = (t, lv = t.lv) =>
  image(lv ? (t.big ? landmarkId(t.kind, lv) : "villa" + t.d + lv) : "lot");
const name = (t, lv = t.lv) =>
  lv
    ? t.big
      ? businessName(t) + " " + lv + " 级"
      : levels[lv]
    : t.big
      ? "大型地皮"
      : "住宅用地";
const line = (label, v, cls = "") =>
  `<div class="fact ${cls}"><span>${label}</span><b>${v}</b></div>`;
const stat = (label, v) =>
  `<div><small>${label}</small><strong>${v}</strong></div>`;
const fold = (id, title, body) =>
  `<details data-fold="${id}"><summary>${title}</summary>${body}</details>`;
import { pricePerStep } from "./gear.js";
export function upgradeQuote(g, t, current = rent(t, g)) {
  return t.lv >= 5 || (t.big && !t.lv)
    ? null
    : fee({ ...t, lv: t.lv + 1 }) + current - fee(t);
}
export const asFacility = (t) => ({
  ...t,
  plot: null,
  name: offices[t.office || t.civic] || t.name,
  office: t.office || t.civic,
  price: 0,
  venue: true,
});
function facilities(g, t, p, brief = false) {
  const left = tuning.week - ((g.round - 1) % tuning.week) - 1;
  const entries = [];
  if (t.office) {
    const info = {
      hospital:
        "轻伤免费住院 1 天，重伤 2 天。到期从医院门口出发。普通经过或停下不会入院。",
      police:
        "特定命运事件拘留 1～3 天。期满从门口出发，普通经过或停下不会被拘留。",
      shop: "停在这里才能购物。货架上有 3～5 件道具，只收现金。每个人看到的货架不同，下次来会重新进货。",
      bank: `现金或存款有欠款时，先从另一边自动补足，钱不够就尽量补。路过可存取，停下还能贷款。周息 ${tuning.bankRate * 100}%。最多贷 10,000 元，可借 7、14 或 21 天，每 7 天利息 2%。`,
      insurance: `只路过不用投保。办完地产手续后自动掷骰投保，每点保 ${rules.insuranceDays} 天，扣 ${rules.insuranceDays * rules.premium} 元现金。赔款存入银行。${insuranceStatus(g.round, p.cover)}。`,
      market: `用存款买卖，确认后立即成交。路过最多买卖 ${factoryLimit(true)} 份，停下 ${factoryLimit(false)} 份，每份 5%。买入免手续费，卖出扣 ${factorySellRate / 100}%。${left ? left + " 天后" : "今天"}结算分红。`,
      stock: `随时可用存款买卖，每份 5%，即时成交。双向手续费${stockFeeText}。${g.stocks.map((s) => s.name + " " + money(s.price)).join(" · ")}`,
    }[t.office];
    const short = {
      hospital: "伤后免费住院，到期从门口出发。",
      police: "拘留期满从门口出发，平常经过无事。",
      shop: "停下才能买道具，只收现金。",
      bank: "路过可存取，停下还能贷款。",
      stock: `买卖立即成交。手续费按地点收取，${stockFeeText}。`,
      market: `路过最多交易 ${factoryLimit(true)} 份，停下 ${factoryLimit(false)} 份。买入免手续费，卖出收 ${factorySellRate / 100}%。`,
      insurance: `停下自动投保。每点保 ${rules.insuranceDays} 天，收 ${rules.insuranceDays * rules.premium} 元现金。`,
    };
    entries.push([
      brief && !t.price ? "" : offices[t.office],
      brief ? (short[t.office] ?? info) : info,
    ]);
  }
  if (!t.price && (!t.office || t.base === "fork")) {
    const text = {
      start: "出发前可选择方向，经过时随机选路。",
      fork: "停在路口可选择下次出发方向，经过随机选路。",
      park: "停在这里，领 450 元休假补贴。",
      dock: "过河只走 1 步。自动上船，免费带车。",
      blank: "自由通行，没有过路费。",
      school: graduated(p)
        ? "你已取得博士学位，返校分享经验，无需再考试。"
        : brief
          ? `免费进修，当前进度 ${p.study || 0} 点。升学能增加每周补贴。`
          : `免费上学。你已积累 ${p.study || 0} 点。先掷学习骰，点数加到进度中。你这次的基础通过率为 ${examChance(p.degree || 0, 0)}%，每点再加 ${examChance(p.degree || 0, 0)} 个百分点。升学后进度清零，每周补贴多 100 元，最高 600 元。`,
      charge:
        "驾车或骑车停在本站掷骰，每点付 " +
        pricePerStep +
        " 元现金，掷出几点，明天就多走几步。步行或路过都免费。",
      plaza: "公共广场，落脚免费。",
      fate: "停在这里，抽一个命运事件。常见 70% · 稀有 25% · 罕见 5%。",
    }[t.base];
    if (text) entries.push([t.office ? t.name : "", text]);
  }
  if (["start", "fork"].includes(t.base)) {
    const roads = p.pos === t.parcel ? exits(p) : neighbors[t.parcel];
    entries.push([
      p.pos === t.parcel ? "可选方向" : "相连道路",
      roads
        .map(
          (i) =>
            arrow(t.parcel, i) +
            " " +
            signpost(t.parcel, i).split(" · ").slice(0, 2).join(" · "),
        )
        .join("<br>"),
    ]);
  }
  const boxes = g.boxes.filter((i) => parcel(i) === t.parcel);
  if (boxes.length)
    entries.push([
      "道路物品",
      boxes
        .map((i) => deck[cards[g.drops?.[i]?.card]]?.name || "神秘礼包")
        .join("、") + " · 准确停下领取",
    ]);
  if (
    t.price &&
    g.policy &&
    [t.rentPct, t.buildPct, t.servicePct].some((n) => n != null && n !== 100)
  ) {
    const build = g.policy.type === "build";
    const before = build
      ? baseCost(t)
      : fee({ ...t, rentPct: 100, servicePct: 100 });
    const after = build ? cost(t) : fee(t);
    entries.push([
      "本周政策",
      g.policy.label +
        " · 至第" +
        g.policy.end +
        "天" +
        (before !== after && (!build || t.lv < 5)
          ? t.big && !build
            ? "<br>原价 " +
              feeRange({ ...t, servicePct: 100 }) +
              " → " +
              feeRange(t)
            : "<br>原价 " + money(before) + " → " + money(after)
          : ""),
    ]);
  }
  if (t.promo)
    entries.push(["街区推广", t.boom ? "涨价卡优先" : "基础租金 +30%"]);
  return entries
    .map(
      ([k, v]) => `<div class="facility">${k ? `<b>${k}</b> ` : ""}${v}</div>`,
    )
    .join("");
}
function profile(g, t, p) {
  const st = g.streets[t.street],
    a = g.auctions[t.parcel],
    owned = t.owner >= 0,
    own = t.owner === p.id,
    owner = g.players[t.owner],
    held = g.board.filter((q) => q.street === t.street),
    mine = held.filter((q) => q.owner === (owner?.id ?? p.id)).length;
  const title = owner
    ? `<span class="ownerSeal" style="--seal:${roles[owner.role].color}">${image("hero" + owner.role)}${esc(owner.name)}${own ? " · 我的地产" : ""}</span>`
    : a
      ? "竞购中 · " + a.members.length + " 人"
      : t.ask
        ? "系统暂持"
        : "待售";
  const status = [
    t.renovation &&
      t.lv > 0 &&
      `精装住宅 · 本栋租金 +${decorPercent(t)} · 还剩 ${t.renovation.until - g.round + 1} 天（至第 ${t.renovation.until} 天）`,
    a &&
      { join: "报名中", prepare: "准备暗标", bid: "暗标中" }[a.phase] +
        " · 确定买主前不收租",
    t.queued && "已列入拍卖，暂停改建和升级",
    t.sealed && "查封至第 " + st.closed + " 天，免租且不可升级",
    t.boom && "租金 +50% 至第 " + st.raise[t.owner] + " 天",
    st.sale >= g.round && "地价减半至第 " + st.sale + " 天",
    t.ask && "买下后保留原建筑和等级，卖出前不收过路费",
    own && t.lv < 5 && t.changed === g.round && "今天不能再升级",
    own &&
      t.big &&
      t.lv < 5 &&
      t.changed !== g.round &&
      p.managed &&
      "今天已办理过地产",
    own &&
      t.big &&
      t.lv < 5 &&
      t.changed !== g.round &&
      !p.managed &&
      t.acquired !== g.round &&
      !t.queued &&
      !t.sealed &&
      p.cash < buildCost(p, t) &&
      `${t.lv ? "升级" : "首次建设"}还差 ${money(buildCost(p, t) - p.cash)} 现金`,
  ]
    .filter(Boolean)
    .join(" · ");
  const price = salePrice(g, t),
    basis = owned
      ? t
      : { ...t, owner: p.id, boom: st.raise?.[p.id] >= g.round };
  const parts = contributors(basis, g),
    projected = parts.reduce((n, [, x]) => n + x, 0);
  const total = owned ? projected : 0,
    next = upgradeQuote(g, basis, projected);
  const bill = t.big ? "服务费" : "租金";
  let due = total,
    note = "";
  if (owned && !own && total) {
    if (t.big && t.kind === 6 && graduated(p)) {
      due = 0;
      note = "已取得博士学位，无需培训和付费";
    } else if (t.big && t.kind === 2 && !hasContract(g, p)) {
      due = 0;
      note = "没有可接的住宅工程，免收施工费";
    } else if (t.big && p.cards[cards.consumption_coupon]) {
      due = Math.floor(total / 2);
      note = "已用消费券按半价估算";
    } else if (!t.big && p.cards[cards.half_rent]) {
      due = discount(total);
      note = "已计入减租券";
    }
    if (!t.big && p.cards[cards.free_pass])
      note += (note ? " · " : "") + "可选免租券";
  }
  return {
    basis,
    parts,
    st,
    held,
    mine,
    title,
    status,
    total,
    price,
    next,
    projected,
    bill,
    due,
    note,
    owned,
    own,
  };
}
export function quickCard(g, t, p) {
  const extra = facilities(g, t, p, true);
  if (!t.price)
    return (
      `<header><b>${t.office ? offices[t.office] : t.name}</b><span>${districts[t.d]}</span></header>` +
      extra
    );
  const {
    basis,
    st,
    held,
    mine,
    title,
    status,
    total,
    price,
    next,
    projected,
    bill,
    due,
    note,
    owned,
    own,
  } = profile(g, t, p);
  let rows =
    t.kind === 7 && owned
      ? line("私人银行", own ? "自用免费" : "存取手续费 2.5%")
      : owned
        ? line(
            own ? "当前" + bill : "踩中需付",
            t.big && due
              ? "¥" + feeRange(t, !own && p.cards[cards.consumption_coupon])
              : money(due),
            own ? "gain" : "risk",
          )
        : line("购买价格", money(price), "key");
  if (note) rows += "<small>" + note + "</small>";
  if (t.big)
    rows += t.lv
      ? (t.kind === 7
          ? ""
          : owned && !own && (due === 0 || p.cards[cards.consumption_coupon])
            ? line("服务标价", "¥" + feeRange(basis))
            : owned
              ? ""
              : line("营业后服务费", "¥" + feeRange(basis))) +
        "<div>" +
        businesses[t.kind][2] +
        " " +
        service(t.kind, t.lv).info +
        "</div>"
      : "<div>这两格属于同一块地。建好建筑前，停在这里不用付钱。</div>";
  else if (owned && !own)
    rows +=
      line("本地租金", money(fee(basis))) +
      line("同街加收", money(total - fee(t)));
  else if (!owned)
    rows +=
      line("基础租金", money(fee(basis))) +
      line("购入后合并租金", money(projected), "gain") +
      line("人口 / 经济指数", fmt(st.pop) + " / " + st.ec);
  if (owned) rows += line("地价", money(price));
  if (own && t.lv < 5) {
    rows += line(t.big && !t.lv ? "首次建设" : "升级费用", money(cost(t)));
    if (next != null)
      rows += line(
        "升级后" + bill,
        t.big
          ? "¥" + feeRange({ ...t, lv: t.lv + 1 })
          : money(next) +
              "  (+" +
              fmt(next - (owned ? total : projected)) +
              ")",
        "gain",
      );
  }
  if (!t.big)
    rows += line(
      (owned ? "业主" : "本人") + "同街持有",
      mine + " / " + held.length + " · " + st.trait,
    );
  return `<header><b>${t.big ? businessTitle(t) : t.name}</b><span>${t.big ? t.name : name(t) + (t.lv ? " · " + t.lv + " 级" : "")}</span></header>
 <div class="fact">${title}<span>${districts[t.d]}</span></div><div class="facts">${rows}</div>
 ${status ? "<em>" + status + "</em>" : ""}${extra}`;
}
function streetInfo({ st, held }, g, t) {
  const avg = Math.round(
    held.reduce((v, q) => v + salePrice(g, q), 0) / held.length,
  );
  const counts = new Map();
  const sites = held
    .map((q) => {
      const owner = g.players[q.owner],
        color = owner ? roles[owner.role].color : "#97aba4",
        label = owner
          ? esc(owner.name)
          : g.auctions[q.parcel]
            ? "竞购中"
            : q.ask
              ? "系统暂持"
              : "待售";
      counts.set(label, (counts.get(label) || 0) + 1);
      return `<button data-cmd="browse:${q.parcel}" style="--seal:${color}" aria-pressed="${q === t}">${art(q)}<b>${q.number} 号 · Lv.${q.lv}</b><small>${label}</small></button>`;
    })
    .join("");
  return fold(
    "street",
    st.name + " · 街道概况",
    `<div class="parcels">${sites}</div>` +
      line("街道人口 / 经济指数", fmt(st.pop) + " / " + st.ec) +
      line("特性 / 平均地价", st.trait + " · " + money(avg)) +
      line(
        "产权分布",
        [...counts]
          .map(([key, n]) => key + " " + n + "/" + held.length)
          .join("　"),
      ),
  );
}
function businessTitle(t) {
  return t.lv ? businessName(t) + " · " + t.lv + " 级" : "大型地皮";
}
function commerce(t, g) {
  if (!t.lv)
    return `<h3>第一次建设时，你可以选一种建筑</h3><div class="uses">${businesses.map(([k, , desc], i) => `<div>${image(landmarkId(i, 1))}<b>${k} · ¥${feeRange({ ...t, kind: i, lv: 1 })}</b><small>${desc}</small></div>`).join("")}</div>`;
  const s = service(t.kind, t.lv);
  const rows = serviceDiceNames[t.kind]
    ? Array.from({ length: 6 }, (_, j) => {
        const d = j + 1,
          q = service(t.kind, t.lv, d);
        const effect =
          q.odds ||
          (t.kind === 9
            ? "保障 " + d * 5 + " 天"
            : t.kind === 6
              ? "学习进度 +" + trainingPoints(t.lv, d) + " 点"
              : t.kind === 5
                ? menuDish(t.lv, d)
                : t.kind === 0
                  ? ["钟点房", "住 1 天", "住 2 天"][Math.floor(j / 2)]
                  : d <= 4
                    ? "精装 60 天"
                    : q.wait + " 天后升级");
        return line(
          d + " 点 · " + serviceFee(t, d) + " 元",
          effect + (q.cost ? " · 成本 " + q.cost : ""),
        );
      }).join("")
    : "";
  return (
    `<h3>停在这里会发生什么？</h3><p>${businesses[t.kind][2]}</p>` +
    line("服务效果", s.info) +
    (t.kind === 7
      ? line("私人银行", "自用免手续费，贷款每周利息 2%")
      : line(
          "竞争成本",
          "同业共 " +
            peers(g, t) +
            " 级 × 3 × " +
            (serviceDiceNames[t.kind] ? "服务点数" : "3.5") +
            "，由业主支付",
        )) +
    (rows
      ? fold(
          "service",
          t.kind === 5 ? "按点数查看菜单" : "按骰点查看收费和结果",
          rows,
        )
      : "")
  );
}
export function inspect(g, t, p) {
  const extra = facilities(g, t, p);
  if (!t.price)
    return `<div class="fileBody">${t.base === "school" ? '<canvas class="venuePic" data-art="school"></canvas>' : t.base === "charge" ? '<canvas class="venuePic" data-art="charge"></canvas>' : t.office ? `<canvas class="venuePic" data-art="${landmarkId(t.office, 1)}"></canvas>` : ""}<h3>${icon(t.office === "bank" ? "bank" : "pin")} ${districts[t.d]} · ${t.name}</h3>${extra}</div>`;
  const data = profile(g, t, p);
  const {
    st,
    title,
    status,
    total,
    price,
    next,
    projected,
    bill,
    due,
    note,
    owned,
    own,
  } = data;
  const h = t.history;
  const history =
    owned && h?.price != null
      ? fold(
          "history",
          "地产经营记录 · 本次持有",
          line(
            "成交日 / 价格",
            "第 " + t.acquired + " 天 · " + money(h.price),
          ) +
            line("累计建设支出（现金）", money(h.spent || 0)) +
            line(
              t.big ? "累计服务费（存款，未扣成本）" : "累计收租（存款）",
              money(h.income || 0),
            ) +
            line(
              "收费次数 / 最近一次",
              (h.receipts || 0) +
                " 次 · " +
                (h.last ? "第 " + h.last + " 天" : "暂无"),
            ),
        )
      : "";
  const priceLabel = owned ? "当前地价" : t.ask ? "系统售价" : "购买价格";
  const rentTitle = owned
    ? own
      ? "当前" + bill
      : "踩中需付"
    : t.big
      ? "购入后服务费"
      : "购入后租金";
  const { parts, basis } = data;
  const rows = t.big
    ? commerce(t, g)
    : `<h3>${owned ? "租金明细" : "购入后租金预估"}</h3>` +
      line("本地租金", money(fee(basis))) +
      line(
        "同一房东在这条街的其他房产收半租",
        money((owned ? total : projected) - fee(basis)),
      ) +
      (parts.length > 1
        ? `<small>${parts
            .slice(1)
            .map(([i, x]) => g.board[i].number + " 号 +" + fmt(x))
            .join("　")}</small>`
        : "");
  const construction =
    t.lv < 5
      ? `<h3>${t.big && !t.lv ? "首次建设" : "升级预览"}</h3><div class="buildView">
 ${art(t)}<b>→</b>${next != null ? art(t, t.lv + 1) : ""}<div>${line(next != null ? name(t, t.lv + 1) + " · 建设费" : "首次建设费", money(cost(t)))}${own && p.cards[cards.building_coupon] ? line("可选建设券", money(discount(cost(t))), "gain") : ""}
 ${next != null ? (t.kind === 7 ? line("升级后存取上限", money(5000 * (t.lv + 1))) : line("升级后" + bill, t.big ? "¥" + feeRange({ ...t, lv: t.lv + 1 }) : money(next) + "  (+" + fmt(next - (owned ? total : projected)) + ")", "gain")) : line("再次停留时选择建筑", "两格共用产权")}</div></div>`
      : "<h3>已达最高等级</h3>";
  return `<div class="fileBody"><div class="deed"><div class="lotPicture">${art(t)}</div><div><small>${districts[t.d]}　/　${t.big ? t.name : st.name + " · " + st.trait}</small><h2>${t.big ? businessTitle(t) : t.name}</h2>${t.big ? "" : `<b>${name(t)} · Lv.${t.lv}</b>`} <span class="stars">${"★".repeat(t.lv)}<i>${"★".repeat(5 - t.lv)}</i></span><div>${title}</div></div></div>
 <div class="figures">${stat(priceLabel, money(price))}${t.kind === 7 ? stat("存取手续费", own ? "自用免费" : "2.5%") : stat(rentTitle, t.big && (!owned || due) ? "¥" + feeRange(t, owned && !own && p.cards[cards.consumption_coupon]) : money(owned ? due : projected))}${stat("地产估值", money(valueOfLot(t)))}</div>
 ${status || note ? `<p class="conditions">${[status, note].filter(Boolean).join(" · ")}</p>` : ""}
 ${extra}${rows}${owned && t.kind !== 7 ? line("标准" + bill, t.big ? "¥" + feeRange(t) : money(total)) : ""}${construction}
 ${t.big ? "" : streetInfo(data, g, t)}${history}</div>`;
}
