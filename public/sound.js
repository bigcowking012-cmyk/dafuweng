// File URLs in a room, embedded audio in the standalone edition.
const tracks = Object.fromEntries(
  ["bay", "dice", "money", "item", "build", "hammer"].map((key) => [
    key,
    new Audio(window.bayAudio?.[key] || key + ".mp3"),
  ]),
);
const settings = { cue: 1, music: 22, effects: 65, mute: false };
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
  controls.querySelector("select").value = settings.cue;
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
      button.title = "点击开启声音";
    });
  button.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3Z ' +
    (settings.mute ? "M17 9l6 6m0-6-6 6" : "M16 8q4 4 0 8M19 5q7 7 0 14") +
    '"/></svg>设置';
  controls.querySelector("#muteAudio").textContent = settings.mute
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
const buffers = new Map();
function decode(key) {
  if (!context) return;
  if (!buffers.has(key)) {
    const pending = fetch(tracks[key].src)
      .then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .catch(() => {
        buffers.delete(key);
        return null;
      });
    buffers.set(key, pending);
  }
  return buffers.get(key);
}
function unlock() {
  enableCues();
  const first = !unlocked;
  unlocked = true;
  if (first || (!settings.mute && settings.music && music.paused)) apply();
  if (first && context)
    for (const key of Object.keys(tracks)) if (key !== "bay") decode(key);
}
for (const event of [
  "pointerdown",
  "pointerup",
  "touchend",
  "keydown",
  "click",
])
  document.addEventListener(event, unlock, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => {
  if (unlocked && !document.hidden) enableCues();
  apply();
});
window.addEventListener("pageshow", () => {
  if (unlocked) unlock();
});
button.addEventListener("click", (e) => e.stopPropagation());
controls.addEventListener("input", (e) => {
  unlocked = true;
  settings[e.target.name] = +e.target.value;
  save();
});
controls.addEventListener("change", (e) => {
  if (e.target.name === "cue") turnSound("day");
  if (e.target.name === "effects") play("money");
});
controls.addEventListener("click", (e) => {
  e.stopPropagation();
  if (e.target.id === "previewCue") turnSound("day");
  if (e.target.closest("button") === controls.querySelector("#muteAudio")) {
    settings.mute = !settings.mute;
    save();
  }
});

export async function play(key) {
  if (
    !unlocked ||
    settings.mute ||
    !settings.effects ||
    document.hidden ||
    !tracks[key]
  )
    return;
  const buffer = await decode(key);
  if (settings.mute || !settings.effects || document.hidden) return;
  if (buffer && context.state === "running") {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(level);
    source.start();
    return;
  }
  const clip = tracks[key];
  clip.currentTime = 0;
  clip.play().catch(() => {
    button.title = "再点一下恢复声音";
  });
}

const dayCues = [
  [
    [0, 0.225, 485, 0.099, 1.025, 0.017],
    [0, 0.17, 970, 0.018, 1.025, 0.017],
    [0.17, 0.28, 625, 0.094, 1.025, 0.017],
    [0.17, 0.19, 1250, 0.016, 1.025, 0.017],
  ],
  [
    [0, 0.25, 320, 0.1, 1, 0.027],
    [0, 0.14, 640, 0.006, 1, 0.028],
    [0.18, 0.34, 405, 0.095, 1, 0.032],
    [0.18, 0.17, 810, 0.004, 1, 0.036],
  ],
  [
    [0, 0.195, 367, 0.1, 0.9, 0.011],
    [0, 0.085, 622, 0.022, 0.95, 0.009],
    [0.145, 0.245, 324, 0.12, 0.94, 0.014],
    [0.145, 0.12, 522, 0.024, 0.89, 0.013],
  ],
  [
    [0, 0.46, 286, 0.097, 1.12, 0.042],
    [0.03, 0.42, 428, 0.045, 1.064, 0.055],
    [0.09, 0.305, 569, 0.012, 1, 0.075],
  ],
  [
    [0, 0.29, 402, 0.115, 0.985, 0.039],
    [0.013, 0.34, 503, 0.019, 0.99, 0.04],
  ],
];
const balance = [1, 0.93137, 0.92464, 0.96165, 1.11225];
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
    if (context.state !== "running") context.resume().catch(() => {});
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
  if (type === "end") return;
  const key = Object.hasOwn(dayCues, settings.cue) ? settings.cue : 1;
  const notes = dayCues[key];
  const start = Math.max(context.currentTime, nextStart);
  nextStart = start + Math.max(...notes.map(([at, d]) => at + d)) + 0.06;
  duckUntil = nextStart + 0.12;
  cancelAnimationFrame(duckFrame);
  duckMusic();
  for (const [offset, duration, frequency, volume, bend, attack] of notes) {
    const strength = volume * balance[key];
    const at = start + offset;
    const osc = context.createOscillator(),
      gain = context.createGain();
    osc.frequency.setValueAtTime(frequency, at);
    osc.frequency.exponentialRampToValueAtTime(
      frequency * bend,
      at + duration * 0.75,
    );
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(strength, at + attack);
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
