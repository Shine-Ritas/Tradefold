// Apply the preference before the stylesheet paints, including on a cold start.
(() => {
  const key = "tradefold.appearance";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  function apply(value) {
    const mode = ["light", "dark"].includes(value) ? value : "system";
    root.dataset.appearance = mode;
    root.dataset.theme = mode === "system" ? (system.matches ? "dark" : "light") : mode;
    root.style.colorScheme = root.dataset.theme;
    window.dispatchEvent(new Event("appearancechange"));
  }
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  apply(saved);
  system.addEventListener("change", () => apply(root.dataset.appearance));
  window.addEventListener("storage", e => {
    if (e.key === key || e.key === null) apply(e.newValue);
  });
  window.setAppearance = value => {
    apply(value);
    try { localStorage.setItem(key, root.dataset.appearance); } catch {}
  };
})();
