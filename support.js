import { reminder } from "./reminder.js";

export function scheduleSupport({ dialog, post, modal, icon, btn, shared }) {
  const key = "tradefold.support.next";
  let waiting = false;
  let due = 0;
  let timer;
  function available() {
    return (
      !document.hidden &&
      !dialog.open &&
      !document.activeElement?.matches(
        "input,textarea,select,[contenteditable=true]",
      )
    );
  }
  function show() {
    modal(
      "Enjoying Tradefold?",
      `
      <div class="coffee-mark">${icon("Coffee", 32)}</div>
      <p>If Tradefold helps you review your trades, you can buy me a coffee to support future updates.</p>
      <a class="coffee-link" href="https://buymeacoffee.com/shine_is_slime" target="_blank" rel="noopener noreferrer">
        ${icon("Coffee", 19)} Buy me a coffee ${icon("ArrowUpRight", 16)}
      </a>
      ${btn("close", "Maybe later", "plain")}`,
    );
    dialog.classList.add("support-prompt");
    dialog.setAttribute("aria-labelledby", "support-title");
    dialog.querySelector("h2").id = "support-title";
    dialog.querySelector(".coffee-link").onclick = () => dialog.close();
    dialog.addEventListener(
      "close",
      () => {
        dialog.classList.remove("support-prompt");
        dialog.removeAttribute("aria-labelledby");
      },
      { once: true },
    );
  }

  // A running pre-update local server can still serve the new frontend.
  function browserClaim() {
    const claim = () => {
      const result = reminder(Number(localStorage.getItem(key)));
      localStorage.setItem(key, String(result.next));
      return result;
    };
    return navigator.locks ? navigator.locks.request(key, claim) : claim();
  }

  async function check() {
    clearTimeout(timer);
    if (document.hidden) return;
    if (!available()) {
      timer = setTimeout(check, 30000);
      return;
    }
    if (waiting) {
      waiting = false;
      show();
    }
    if (Date.now() >= due) {
      try {
        const result = shared ? await post("support") : await browserClaim();
        due = result.next;
        if (result.show) {
          if (available()) show();
          else waiting = true;
        }
      } catch {
        // A storage or connection failure must never interrupt the journal.
        due = Date.now() + 3600000;
      }
    }
    timer = setTimeout(
      check,
      waiting ? 30000 : Math.max(1000, due - Date.now()),
    );
  }
  document.addEventListener("visibilitychange", check);
  dialog.addEventListener("close", () => {
    if (waiting || Date.now() >= due) check();
  });
  timer = setTimeout(check, 3000);
}
