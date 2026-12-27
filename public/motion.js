// These preferences affect presentation only. The game clock always uses real time.
const options = {
  actors: "人物动作",
  building: "施工动画",
  coins: "金币飞行",
  items: "道具飞入",
  guides: "操作呼吸",
  water: "环境动态",
  others: "其他玩家特效",
  shake: "屏幕震动",
  reduce: "减少动态效果",
};
const system = matchMedia("(prefers-reduced-motion: reduce)");
export const fx = { speed: 1 };
for (const key of Object.keys(options))
  fx[key] = !["shake", "reduce"].includes(key);
try {
  const saved = JSON.parse(localStorage.getItem("bay-motion"));
  for (const k in options)
    if (typeof saved?.[k] === "boolean") fx[k] = saved[k];
  if ([1, 1.5, 2.5].includes(saved?.speed)) fx.speed = saved.speed;
} catch {}
export const quiet = () => system.matches || fx.reduce;
export const enabled = (k) => !quiet() && fx[k];
function apply() {
  const root = document.documentElement;
  root.classList.toggle("calm", quiet());
  root.classList.toggle("guides", enabled("guides"));
  root.style.setProperty("--beat", 1 / fx.speed + "s");
  document.dispatchEvent(new Event("baymotion"));
}
apply();
system.addEventListener("change", apply);
document.addEventListener("change", (e) => {
  const k = e.target.dataset.motion;
  if (!k) return;
  fx[k] = k === "speed" ? Number(e.target.value) : e.target.checked;
  try {
    localStorage.setItem("bay-motion", JSON.stringify(fx));
  } catch {}
  apply();
});
export function preferences(solo, claimed) {
  return (
    '<div class="motionGrid">' +
    Object.entries(options)
      .map(
        ([k, name]) =>
          '<label><input type="checkbox" data-motion="' +
          k +
          '" ' +
          (fx[k] ? "checked" : "") +
          ">" +
          name +
          "</label>",
      )
      .join("") +
    '</div><label>动画速度<select data-motion="speed">' +
    [1, 1.5, 2.5]
      .map(
        (v, i) =>
          '<option value="' +
          v +
          '" ' +
          (fx.speed === v ? "selected" : "") +
          ">" +
          ["正常", "快速", "极速"][i] +
          "</option>",
      )
      .join("") +
    "</select></label><p>仅影响本机画面，跟随系统的减少动态效果设置。不会改变倒计时。</p>" +
    (solo
      ? '<details class="debug"><summary>单人调试</summary>' +
        (claimed
          ? "<p>本局已领取 99 枚遥控骰和 90,000 元现金。</p><button data-cmd=warp class=full>自由传送 · 选择道路格</button>"
          : '<form id="debugDice"><label><input type="checkbox" required id="debugEnable">启用本局调试</label><div><input id="passphrase" aria-label="调试密令" placeholder="输入密令" maxlength="40" required autocomplete="off"><button type="submit" class="ok">领取</button></div><small role="status"></small></form>') +
        "</details>"
      : "")
  );
}
