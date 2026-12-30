// Stable street slots, with a different mix of demand and entry prices.
const blocks = [
  [
    "茶山",
    "龙井坡 茶篓街 云台路 雨前巷 桂花坞 茶叶会馆 望山台",
    "山坡茶园",
    1210,
    101,
    900,
  ],
  [
    "灯市",
    "花灯街 纸伞巷 鱼灯路 绣坊街 枫桥东街 百戏台 万灯广场",
    "夜市客流",
    1840,
    118,
    1050,
  ],
  [
    "南窑",
    "白瓷巷 柴窑路 陶坊街 长街 南窑路 工艺馆 老窑厂",
    "手艺作坊",
    1580,
    97,
    810,
  ],
  [
    "漕运",
    "南仓路 乌篷渡 石库街 粮行街 木排巷 千帆埠 船行大院",
    "水运商埠",
    1370,
    115,
    980,
  ],
];
export function mapleStreets(streets, districts) {
  blocks.forEach(([name, names, trait, pop, ec], d) => {
    districts[d] = name + "区";
    names.split(" ").forEach((street, j) =>
      Object.assign(streets[7 * d + j], {
        name: street,
        trait,
        pop: j >= 5 ? 0 : pop + j * 55,
        ec: ec + 2 * j,
        type: (2 * d + j + 1) % 3,
      }),
    );
  });
  Object.assign(streets[28], { name: "月洞桥戏楼", trait: "水上戏台", d: 2 });
}
export const maplePrice = (t) =>
  t.big
    ? 2350 + 100 * t.d
    : blocks[t.d][5] + (t.street % 7) * 70 + t.number * 30;
export function autumnLayout({ streets, districts, tiles, roads, add }) {
  mapleStreets(streets, districts);
  const paths = [
    "茶山长街",
    "灯河东岸",
    "窑火大道",
    "西堤柳岸",
    "上塘石桥",
    "下塘石桥",
    "鱼灯巡游路",
  ];
  roads.forEach((r, i) => (r.name = paths[i]));
  const diagonal = roads[6].path;
  diagonal[0] = 1;
  diagonal[diagonal.length - 1] = 3;
  for (const i of diagonal.slice(1, -1)) {
    const t = tiles[i];
    t.x = 36 - t.x;
    t.d = i < 120 ? 1 : 2;
    t.name = t.name.replace("海风步道", "鱼灯巷").replace("湖滨步道", "窑火巷");
  }
  Object.assign(tiles[0], { base: "fork", name: "岔路" });
  Object.assign(tiles[1], { base: "start", name: "起点" });
  tiles[52].name = "枫桥夜校";
  for (const [i, j] of [
    [5, 16],
    [50, 61],
  ]) {
    tiles[j].office = tiles[i].office;
    delete tiles[i].office;
  }
  for (const t of tiles) {
    if (t.price) {
      t.name = streets[t.street].name + (t.big ? "" : t.number + "号");
      t.price = t.base = maplePrice(t);
    }
    // Winding banks follow the canals. Keep the building and its approach together.
    let dx = 0,
      dy = 0;
    if (t.x >= 12 && t.x <= 24 && (t.y < 3 || t.y > 25))
      dy =
        (t.y < 3 ? 1 : -1) * 1.96 * Math.sin((Math.PI * (t.x - 12)) / 12) ** 2;
    if ((t.x < 1 || t.x > 35) && t.y > 8 && t.y < 20)
      dx =
        (t.x < 1 ? 1 : -1) * 2.45 * Math.sin((Math.PI * (t.y - 8)) / 12) ** 2;
    t.x += dx;
    t.y += dy;
    if (t.plot) {
      t.plot.x += dx;
      t.plot.y += dy;
    }
  }
  // Two narrow approaches to the procession are accessible only in this city.
  for (const [from, to, d, name, points] of [
    [
      0,
      121,
      0,
      "采茶石阶",
      [
        [10.28, 10.38],
        [11.36, 11.31],
        [12.82, 11.58],
        [14.31, 11.72],
        [15.62, 12.53],
      ],
    ],
    [
      2,
      118,
      3,
      "米仓巷",
      [
        [25.79, 17.66],
        [24.94, 16.53],
        [23.58, 16.22],
        [22.14, 16.08],
        [21.26, 15.12],
      ],
    ],
  ]) {
    const stops = points.map(([x, y]) => {
      const i = add(x, y, d, null, 0, "blank");
      tiles[i].name = name;
      return i;
    });
    Object.assign(tiles[to], { base: "fork", name: name + "路口" });
    roads.push({ name, path: [from, ...stops, to], shortcut: true });
  }
}
// These stories use existing event results. No extra rolls or rewards.
const tales = {
  found_cash: [
    "猫替你守了一晚",
    "昨晚在桥边数钱，掉了一张。今早那只橘猫翻个身，钱还压在它肚皮底下。",
  ],
  bonus: [
    "巡游缺条鱼尾巴",
    "舞鱼灯的队伍少了个人。你在鱼尾里闷了半条街，领到工钱才知道，鱼头里是你小学班主任。",
  ],
  tax_refund: [
    "两张完税票",
    "你把存根夹在账本里晾干。两张票透着光一对，号码竟然一样。税务所把多收的钱退给了你。",
  ],
  inheritance: [
    "茶罐里的存单",
    "外婆留给你的茶罐终于打开了。茶叶只剩一把，底下压着一张写了你名字的存单。",
  ],
  jackpot: [
    "第一盏过桥的灯",
    "你扎的纸鲤鱼歪着尾巴，一入水倒游得笔直。它头一个钻过桥洞，拿了头奖。",
  ],
  rare_card: [
    "窑里多了一件",
    "陶师傅开窑时发现，你那只碗扣着个小盒子。谁也没认领，他就连碗一起包给你了。",
  ],
  insurance_gift: [
    "龙舟队的替补",
    "队长说缺个人压船。你还没坐稳，保单先办好了。",
  ],
  fine: [
    "把桥堵上了",
    "你在桥心支了张桌子卖桂花糕。摊刚开五分钟，送货的独轮车已经堵到桥下了。",
  ],
  repair: [
    "一脚踩漏了船",
    "你踩着船底那块补丁上船，鞋底立刻湿了。船工捞起补丁，让你出钱补个新的。",
  ],
  dinner: [
    "十笼，还是十个",
    "你说要十个包子，店里听成十笼。好在舞鱼灯的队伍刚好收工，你请大家吃了顿夜宵。",
  ],
  lost_card: [
    "纸袋破了",
    "你拎着东西走过石桥，听见扑通一声。回头一看，袋底开了个大洞。",
  ],
  fall: [
    "长了青苔的石阶",
    "你给拍照的人让路，脚下一滑，顺着石阶坐到了河埠头。",
  ],
  crash: [
    "早市急刹车",
    "一车竹筛从巷口滚出来。你没来得及躲，连人带车栽进了茶摊。",
  ],
  ordinary_day: [
    "听完一折戏",
    "桥头开唱时你只打算听两句。茶都续了三回，台上的书生还没认出自家娘子。",
  ],
  traffic_delay: [
    "给鸭子让路",
    "领头的鸭子在桥上停了下来，后面几十只都跟着站住了。你只好绕路。",
  ],
  found_item: [
    "捞灯捞到宝",
    "河里的纸灯都捞干净了，网兜还沉甸甸的。拿起来一看，底下藏着一件好东西。",
  ],
  shopping_discount: [
    "染坊的旧布票",
    "绸缎庄的老板认出了你手里的老布票。他说全街都收，下次结账给你打折。",
  ],
  street_cleanup: [
    "扫街的竹竿",
    "舞鱼灯的师傅把长竹竿往街边一挑，顺手替大伙清出了一条路。",
  ],
  item_exchange: [
    "桥头换物摊",
    "你刚把东西放下，隔壁摊主就把另一件塞给了你。两个人换得都挺满意。",
  ],
  bay_postcard: [
    "枫叶印章",
    "公园的阿姨递给你一张空白明信片。她说下次来盖齐红枫章，还能领一笔钱。",
  ],
  ferry_notice: [
    "船夫画的近道",
    "船夫蘸着茶水给你画了岔路。趁桌上的水迹没干，你赶紧记住了走法。",
  ],
  lighthouse_relay: [
    "两岸点灯",
    "南窑送来了灯罩，灯市送来了烛芯。两处街坊约好，各点亮一盏灯就给全城发礼物。",
  ],
  port_trespass: [
    "闯进封闭的粮仓",
    "你以为能穿过粮仓抄近道，没看见门上贴的封条。巡警在另一头等着你。",
  ],
  smuggling_arrest: [
    "夹层里的私货",
    "你替人把空茶箱运出城。关卡一称重，箱底竟藏了一层没报关的货。",
  ],
};
export const mapleStories = Object.entries(tales).map(
  ([key, [title, body]]) => ({ id: "F_" + key, key, title, body }),
);
mapleStories.find((s) => s.key === "found_item").next = [
  {
    day: 2,
    title: "缺了一只眼",
    body: "河边的孩子拿着一枚铜片挨家挨户问。原来那是鱼灯的眼睛，昨晚丢在你下网的地方。",
  },
  {
    day: 5,
    title: "两岸都亮了",
    body: "你带孩子们沿石阶找到了另一枚铜片。今晚第一条游过月洞桥的鱼，冲你眨了两下眼。",
  },
];
