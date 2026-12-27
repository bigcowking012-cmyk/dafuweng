// File URLs in a room, embedded audio in the standalone edition.
const tracks = Object.fromEntries(
  ["bay", "dice", "money", "item", "build", "hammer"].map((key) => [
    key,
    new Audio(window.bayAudio?.[key] || key + ".mp3"),
  ]),
);
const settings = { music: 22, effects: 65, mute: false };
try {
  Object.assign(settings, JSON.parse(localStorage.getItem("bay-audio")));
} catch {}
const button = document.querySelector("#audioButton");
const controls = document.querySelector("#audioControls");
const music = tracks.bay;
music.loop = true;
let unlocked = false;
function apply() {
  for (const [id, clip] of Object.entries(tracks)) {
    clip.volume = Math.max(
      0,
      Math.min(1, settings[id === "bay" ? "music" : "effects"] / 100),
    );
    clip.muted = settings.mute;
  }
  if (!unlocked || settings.mute || !settings.music || document.hidden)
    music.pause();
  else if (music.paused)
    music.play().catch(() => {
      unlocked = false;
    });
  button.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3Z ' +
    (settings.mute ? "M17 9l6 6m0-6-6 6" : "M16 8q4 4 0 8M19 5q7 7 0 14") +
    '"/></svg>设置';
  controls.querySelector("button").textContent = settings.mute
    ? "开启声音"
    : "全部静音";
  for (const slider of controls.querySelectorAll("input")) {
    slider.value = settings[slider.name];
    slider.nextElementSibling.textContent = slider.value + "%";
  }
}
function save() {
  try {
    localStorage.setItem("bay-audio", JSON.stringify(settings));
  } catch {}
  apply();
}
function unlock(e) {
  if (unlocked || e.target.closest("#audioButton")) return;
  unlocked = true;
  apply();
}
document.addEventListener("pointerdown", unlock, true);
document.addEventListener("keydown", unlock, true);
document.addEventListener("visibilitychange", apply);
button.addEventListener("click", (e) => e.stopPropagation());
controls.addEventListener("input", (e) => {
  unlocked = true;
  settings[e.target.name] = +e.target.value;
  save();
});
controls.addEventListener("change", (e) => {
  if (e.target.name === "effects") play("money");
});
controls.addEventListener("click", (e) => {
  e.stopPropagation();
  if (e.target.closest("button") === controls.querySelector("button")) {
    settings.mute = !settings.mute;
    save();
  }
});
apply();
export function play(key) {
  if (
    !unlocked ||
    settings.mute ||
    !settings.effects ||
    document.hidden ||
    !tracks[key]
  )
    return;
  const clip = tracks[key];
  clip.currentTime = 0;
  clip.play().catch(() => {});
}
