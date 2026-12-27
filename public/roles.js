export const roles = [
  {
    name: "钱多多",
    job: "乐观的小老板",
    color: "#ffbd29",
    shadow: "#db7e12",
    line: "街角那块地，我看好它！",
  },
  {
    name: "苏小满",
    job: "精明的投资人",
    color: "#ec5486",
    shadow: "#ae305e",
    line: "每一步，我都算过了。",
  },
  {
    name: "阿浪",
    job: "随性的冲浪青年",
    color: "#37aeff",
    shadow: "#2266ce",
    line: "风向正好，去海边转转！",
  },
  {
    name: "林小芽",
    job: "爱生活的园艺师",
    color: "#3dce8e",
    shadow: "#148067",
    line: "想把这条街种满花。",
  },
  {
    name: "陆先生",
    job: "讲究体面的老绅士",
    color: "#b88dfd",
    shadow: "#674798",
    line: "不急，好机会值得等。",
  },
  {
    name: "铁大力",
    job: "豪爽的工程师",
    color: "#ff7640",
    shadow: "#c54220",
    line: "图纸带齐，开工！",
  },
  {
    name: "沈星帆",
    job: "港湾船长",
    color: "#28d4df",
    shadow: "#077da6",
    line: "潮水刚好，跟我出港！",
  },
  {
    name: "胡椒叔",
    job: "海鲜大厨",
    color: "#f53935",
    shadow: "#b32339",
    line: "这锅鲜虾，趁热分给大伙儿！",
  },
  {
    name: "夏泡泡",
    job: "潜水研究员",
    color: "#a9dc32",
    shadow: "#529438",
    line: "嘘，珊瑚丛里有新发现！",
  },
  {
    name: "阿镜",
    job: "海湾摄影师",
    color: "#6378ff",
    shadow: "#3845ac",
    line: "别动，晚霞刚好落在你肩上！",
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
