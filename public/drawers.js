// Only an explicit button activation opens a sheet. Keep the choice local
// across room snapshots, which can replace the wallet and turn controls.
let current = "";
const opener = (id) => document.querySelector(`[data-panel="${id}"]`);
export function syncPanels() {
  for (const key of document.querySelectorAll("[data-panel]")) {
    const id = key.dataset.panel,
      shown = current === id;
    key.setAttribute("aria-controls", id);
    key.setAttribute("aria-expanded", String(shown));
    document.getElementById(id).hidden = !shown;
  }
  document.getElementById("crew").hidden = current !== "ranks";
  document.getElementById("mini").hidden = current !== "chart";
}
export function closePanels() {
  if (!current) return;
  current = "";
  syncPanels();
}
export function dismissOnMap() {
  if (!current) return false;
  closePanels();
  return true;
}
// CSS pixels describe available space more reliably than the panel's pixel density.
// Never zoom the game canvas or its input coordinate system.
function initSize(redraw) {
  const sizes = [...document.querySelectorAll(".uiSizes [data-size]")];
  const phone = matchMedia("(max-width: 740px), (max-height: 540px)");
  const narrow = matchMedia("(max-width: 659px)");
  const overview = document.querySelector('#camera [data-cmd="overview"]');
  const key = "bay-ui-size";
  let choice;
  try {
    const saved = localStorage.getItem(key);
    if (sizes.some((b) => b.dataset.size === saved)) choice = saved;
  } catch {}

  function applySize() {
    const size = choice ?? (phone.matches ? "compact" : "standard");
    document.body.dataset.ui = size;
    for (const b of sizes)
      b.setAttribute("aria-pressed", String(b.dataset.size === size));
    if (narrow.matches && size !== "standard")
      document.getElementById("labels").before(overview);
    else document.querySelector('#camera [data-cmd="focus"]').before(overview);
    if (current === "chart") redraw();
  }

  for (const button of sizes)
    button.addEventListener("click", () => {
      choice = button.dataset.size;
      applySize();
      try {
        localStorage.setItem(key, choice);
      } catch {}
    });
  phone.addEventListener("change", applySize);
  narrow.addEventListener("change", applySize);
  applySize();
}
export function initPanels(redraw) {
  initSize(redraw);
  // Keep one live city/room control when the device rotates.
  const compact = matchMedia("(max-width: 960px), (max-height: 540px)");
  const mode = document.getElementById("mode");
  function placeMode() {
    if (compact.matches) document.querySelector("#system h1").after(mode);
    else document.getElementById("bar").before(mode);
  }
  placeMode();
  compact.addEventListener("change", placeMode);
  // Audio controls use a native popover and consume the button click.
  document.getElementById("audioButton").addEventListener("click", closePanels);
  document.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button || button.disabled || button.closest("dialog")) return;
    if (button.id === "foldRanks") {
      closePanels();
      opener("ranks").focus({ preventScroll: true });
      return;
    }
    const id = button.dataset.panel;
    if (!id) {
      if (
        button.matches('#chart [data-cmd="overview"]') ||
        !(current === "chart" && button.closest("#camera,#chart"))
      )
        closePanels();
      return;
    }
    current = current === id ? "" : id;
    syncPanels();
    if (current === "chart") redraw();
    if (current === "news") {
      const badge = document.querySelector("#feedKey b");
      badge.hidden = true;
      badge.textContent = "0";
    }
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (document.querySelector("dialog[open],:popover-open")) return;
      if (e.key === "F6") {
        const keys = [...document.querySelectorAll("[data-panel]")].filter(
          (b) => !b.disabled && b.getClientRects().length,
        );
        const next =
          keys[(keys.indexOf(document.activeElement) + 1) % keys.length];
        next?.focus({ preventScroll: true });
        e.preventDefault();
        return;
      }
      if (e.key !== "Escape" || !current) return;
      const key = opener(current);
      closePanels();
      key?.focus({ preventScroll: true });
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  const guard = new MutationObserver(() => {
    if (
      current &&
      document.querySelector(
        "dialog[open],#offer:not([hidden]),#publicSale:not([hidden]),#roomTV[aria-expanded=true],#viewport.indoors #chart:not([hidden])",
      )
    )
      closePanels();
  });
  for (const el of document.querySelectorAll(
    "dialog,#roomTV,#offer,#publicSale,#viewport",
  ))
    guard.observe(el, {
      attributes: true,
      attributeFilter: ["open", "hidden", "aria-expanded", "class"],
    });
}
