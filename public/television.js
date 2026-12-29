// Prefer a moving player, but finish their shot before switching to a neighbour.
export function liveSubject(players, me, points, previous) {
  const others = players.filter((p) => p.id !== me);
  const moving = (p) => points[p.id].moving;
  const current = others.find((p) => p.id === previous);
  return (
    (current && moving(current) ? current : others.find(moving)) ??
    (current && !current.stay ? current : others.find((p) => !p.stay)) ??
    current ??
    others[0]
  );
}

// The city canvas already contains this frame's outdoor scene. Copy it just
// before the interior covers it, without running another renderer or clock.
export function television(button, redraw) {
  const screen = button.querySelector("canvas");
  const channel = button.querySelector(".tvChannel");
  const action = button.querySelector(".tvAction");
  const c = screen.getContext("2d", { alpha: false });
  let wide = false,
    previous,
    layout;
  let transition;
  function toggle(expanded, animate = false) {
    const source =
      animate && !document.documentElement.classList.contains("calm")
        ? button.getBoundingClientRect()
        : null;
    transition?.cancel();

    wide = expanded;
    button.setAttribute("aria-expanded", String(wide));
    action.textContent = wide ? "缩小" : "放大";
    button.title = wide
      ? "点击电视缩回墙上"
      : "点击放大，观看其他玩家的实时行动";
    if (source) {
      const dest = button.getBoundingClientRect();
      const dx = source.x + source.width / 2 - dest.x - dest.width / 2;
      const dy = source.y + source.height / 2 - dest.y - dest.height / 2;
      transition = button.animate(
        [
          {
            transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${source.width / dest.width},${source.height / dest.height})`,
          },
          { transform: "translate(-50%,-50%)" },
        ],
        { duration: 230, easing: "cubic-bezier(.23,.82,.31,1)" },
      );
    }
  }
  button.onclick = (e) => {
    e.stopPropagation();
    toggle(!wide, true);
    redraw();
  };
  button.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && wide) {
      e.stopPropagation();
      toggle(false, true);
      redraw();
    }
  });
  toggle(false);
  return {
    hide() {
      if (!button.hidden) button.hidden = true;
      if (wide) toggle(false);
      previous = undefined;
    },
    follow(players, me, points) {
      const player = liveSubject(players, me, points, previous);
      previous = player?.id;
      const name = player?.name ?? "棋盘直播";
      if (channel.textContent !== name) channel.textContent = name;
      return previous ?? me;
    },
    broadcast(source, w, h) {
      const s = Math.min(w / 900, h / 550);
      const size = `${w}/${h}`;
      if (size !== layout) {
        layout = size;
        button.style.setProperty("--tv-width", 192 * s + "px");
        button.style.setProperty("--tv-height", 143 * s + "px");
        button.style.setProperty("--tv-x", 32 * s + "px");
        button.style.setProperty("--tv-y", -151 * s + "px");
      }
      // A thumbnail needs only a small fraction of the full-size pixel buffer.
      const scale = wide ? 1 : Math.min(1, 384 / source.width);
      const width = Math.round(source.width * scale),
        height = Math.round(source.height * scale);
      if (screen.width !== width || screen.height !== height) {
        screen.width = width;
        screen.height = height;
        c.imageSmoothingQuality = "high";
      }
      c.drawImage(source, 0, 0, width, height);
      if (button.hidden) button.hidden = false;
    },
  };
}
