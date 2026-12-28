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
let unlocked = false,
  duckUntil = 0,
  duckFrame;
function apply() {
  cueVolume();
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
  enableCues();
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

// Two local UI transients. Keep the short tap clear of the daybreak swell.
let context,
  level,
  nextStart = 0;
function enableCues() {
  if (!window.AudioContext) return;
  try {
    if (!context) {
      context = new AudioContext();
      level = context.createGain();
      level.connect(context.destination);
      cueVolume();
    }
    if (context.state === "suspended") context.resume().catch(() => {});
  } catch {
    /* Audio is optional on restricted desktops. */
  }
}
function cueVolume() {
  if (level)
    level.gain.value =
      settings.mute || document.hidden ? 0 : settings.effects / 100;
}
// Temporarily make room for the turn cues without changing the saved mix.
function duckMusic() {
  const remaining = duckUntil - context.currentTime;
  const factor = 1 - 0.29 * Math.min(1, Math.max(0, remaining / 0.18));
  music.volume = Math.min(1, (settings.music / 100) * factor);
  if (remaining > 0 && !document.hidden)
    duckFrame = requestAnimationFrame(duckMusic);
}
export function turnSound(type) {
  if (!context || !level?.gain.value || !unlocked) return;
  const tap = type === "end";
  const start = Math.max(context.currentTime, nextStart);
  nextStart = start + (tap ? 0.2 : 0.45) + 0.06;
  duckUntil = nextStart + 0.12;
  cancelAnimationFrame(duckFrame);
  duckMusic();
  const notes = tap
    ? [
        [0, 0.2, 380, 0.121],
        [0, 0.15, 819, 0.055],
        [0, 0.12, 1254, 0.022],
      ]
    : [
        [0, 0.225, 485, 0.099],
        [0, 0.17, 970, 0.018],
        [0.17, 0.28, 625, 0.094],
        [0.17, 0.19, 1250, 0.016],
      ];
  for (const [offset, duration, frequency, strength] of notes) {
    const at = start + offset;
    const osc = context.createOscillator(),
      gain = context.createGain();
    osc.frequency.setValueAtTime(frequency, at);
    osc.frequency.exponentialRampToValueAtTime(
      frequency * (tap ? 0.78 : 1.025),
      at + duration * 0.75,
    );
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(strength, at + (tap ? 0.006 : 0.017));
    gain.gain.exponentialRampToValueAtTime(
      strength * 0.32,
      at + duration * 0.45,
    );
    gain.gain.exponentialRampToValueAtTime(0.00005, at + duration);
    osc.connect(gain).connect(level);
    osc.start(at);
    osc.stop(at + duration);
  }
}
apply();

// Short paper rustle, generated locally from band-limited noise.
export function rustle() {
  if (!context || !unlocked || !level?.gain.value) return;
  const data = context.createBuffer(
    1,
    Math.floor(context.sampleRate * 0.31),
    context.sampleRate,
  );
  const channel = data.getChannelData(0);
  // Do not consume gameplay random draws.
  let seed = 47;
  for (let i = 0; i < channel.length; i++) {
    seed = (seed * 16807) % 2147483647;
    const t = i / channel.length;
    channel[i] =
      (seed / 1073741824 - 1) *
      0.068 *
      Math.sin(t * Math.PI) ** 2 *
      (0.62 + 0.38 * Math.cos(t * 16));
  }
  const src = context.createBufferSource(),
    f = context.createBiquadFilter();
  src.buffer = data;
  f.type = "bandpass";
  f.frequency.value = 3100;
  f.frequency.exponentialRampToValueAtTime(850, context.currentTime + 0.3);
  src.connect(f).connect(level);
  src.start();
}
