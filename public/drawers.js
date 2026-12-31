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
export function initPanels(redraw) {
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
      if (!(current === "chart" && button.closest("#camera,#chart")))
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
