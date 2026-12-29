export const roles = [
  {
    name: "钱多多",
    bio: "从码头推车卖汽水起家，回晴港想把第一间小店还给街坊。",
    job: "乐观的小老板",
    color: "#ffbd29",
    shadow: "#db7e12",
    line: "街角那块地，我看好它！",
  },
  {
    name: "苏小满",
    bio: "小时候替黄姨算账，如今回港投资，专挑老街能长久做下去的生意。",
    job: "精明的投资人",
    color: "#ec5486",
    shadow: "#ae305e",
    line: "每一步，我都算过了。",
  },
  {
    name: "阿浪",
    bio: "追浪来到晴港，跟沈船长学看潮，打算开间全年营业的冲浪店。",
    job: "随性的冲浪青年",
    color: "#37aeff",
    shadow: "#2266ce",
    line: "风向正好，去海边转转！",
  },
  {
    name: "林小芽",
    bio: "在学园路长大的园艺师，想把旧货场变成会开花的街区。",
    job: "爱生活的园艺师",
    color: "#3dce8e",
    shadow: "#148067",
    line: "想把这条街种满花。",
  },
  {
    name: "陆先生",
    bio: "祖父给码头修过钟。他从外地退休回来，要让老街的钟重新走准。",
    job: "讲究体面的老绅士",
    color: "#b88dfd",
    shadow: "#674798",
    line: "不急，好机会值得等。",
  },
  {
    name: "铁大力",
    bio: "从船厂学徒做到工程师，带着修旧栈桥的图纸回来找合伙人。",
    job: "豪爽的工程师",
    color: "#ff7640",
    shadow: "#c54220",
    line: "图纸带齐，开工！",
  },
  {
    name: "沈星帆",
    bio: "跑了十年远洋，回港和老许商量恢复夜航，让末班渡轮晚一点。",
    job: "港湾船长",
    color: "#28d4df",
    shadow: "#077da6",
    line: "潮水刚好，跟我出港！",
  },
  {
    name: "胡椒叔",
    bio: "跟黄姨摆过夜市，接手父亲的海鲜摊，想给夜班工人留一锅热汤。",
    job: "海鲜大厨",
    color: "#f53935",
    shadow: "#b32339",
    line: "这锅鲜虾，趁热分给大伙儿！",
  },
  {
    name: "夏泡泡",
    bio: "追踪海草床来到港湾，常请阿浪帮忙寻找挂黄脚环的七号。",
    job: "潜水研究员",
    color: "#a9dc32",
    shadow: "#529438",
    line: "嘘，珊瑚丛里有新发现！",
  },
  {
    name: "阿镜",
    bio: "在旧照相馆长大，给周报拍街坊，也拍每家新店开门的第一天。",
    job: "海湾摄影师",
    color: "#6378ff",
    shadow: "#3845ac",
    line: "别动，晚霞刚好落在你肩上！",
  },
  {
    name: "谢得子",
    bio: "从旅店门童做到经理，把老船票做成房卡，想重开渡口旁的海景酒店。",
    job: "酒店经理",
    color: "#7e83eb",
    shadow: "#49428c",
    line: "海景房留给你，海鸥另算。",
  },
  {
    name: "陶小釉",
    job: "南窑陶艺师",
    bio: "她烧的第一批茶杯全歪了，茶山的师傅却一口气订了八套。说是搁在坡上刚好放平。",
    color: "#22ab98",
    shadow: "#10675e",
    line: "这次开窑，给你留个头彩。",
  },
  {
    name: "丁灯",
    job: "鱼灯师傅",
    bio: "跟着爷爷扎了十年鱼灯。想在枫桥开间铺子，让外地人也能拎条小鱼回家。",
    color: "#fb865a",
    shadow: "#bf382e",
    line: "跟着我的灯走，过桥别掉队！",
  },
];
export function freeRole(people, preferred) {
  const free = roles
    .map((_, i) => i)
    .filter((i) => !people.some((p) => p.role === i));
  return free.includes(preferred)
    ? preferred
    : free[Math.floor(Math.random() * free.length)];
}
