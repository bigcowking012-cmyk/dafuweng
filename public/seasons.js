import { choose } from "./deck.js";
import { cityFor } from "./city.js";
const weeks = [
  ["construction_season", "城建补贴周", "build", -15],
  ["material_shortage", "建材紧缺", "build", 15],
  ["tourism_festival", "海湾旅游节", "shop", 15],
  ["tourism_slump", "旅游淡季", "shop", -15],
  ["rental_demand", "热门街区", "rent", 15],
  ["rental_relief", "惠民租金周", "rent", -15],
];
export function newWeek(g) {
  const { districts } = cityFor(g);
  if (g.round < 8 || g.round % 7 !== 1 || g.policyDay === g.round) return;
  g.policyDay = g.round;
  const last = g.policy?.id;
  g.policy = null;
  if (Math.random() >= 0.35) return;
  const options = [];
  for (const [id, name, type, pct] of weeks) {
    if (id === last) continue;
    const sites = g.board.filter(
      (t) =>
        t.owner >= 0 &&
        t.price &&
        !t.queued &&
        !(g.streets[t.street].closed >= g.round),
    );
    const areas =
      type === "build"
        ? sites.some((t) => t.lv < 5 && (pct < 0 || t.lv > 0))
          ? [-1]
          : []
        : districts
            .map((_, i) => i)
            .filter(
              (i) =>
                new Set(
                  sites
                    .filter(
                      (t) =>
                        t.d === i && (type === "shop" ? t.big && t.lv : !t.big),
                    )
                    .map((t) => t.owner),
                ).size >= 2,
            );
    if (areas.length) options.push({ id, name, type, pct, areas });
  }
  if (!options.length) return;
  const { areas, ...policy } = choose(options);
  const district = choose(areas);
  if (g.mapId === "maple" && policy.id === "tourism_festival")
    policy.name = "枫桥灯会";
  const label =
    policy.name +
    " · " +
    (district < 0 ? "全城" : districts[district]) +
    " " +
    { shop: "商业收费", rent: "住宅租金", build: "建设费" }[policy.type] +
    (policy.pct > 0 ? " +" : " ") +
    policy.pct +
    "%" +
    (policy.id === "material_shortage" ? "（首建除外）" : "");
  g.policy = { ...policy, district, label, end: g.round + 6 };
  if (g.paper) g.paper.policy = label + " · 至第 " + g.policy.end + " 天";
}
