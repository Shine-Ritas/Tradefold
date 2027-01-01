import { sizes, headline, summarize } from "./performance.js";

function paint(canvas, s, format, hero, brand, privacy) {
  const [w, h] = sizes[format],
    wide = w > h,
    tall = h > w;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  const ink = "#f5f8ff",
    muted = "#aabbd7",
    green = "#51e1af",
    red = "#ff7d91",
    blue = "#89afff";
  function box(x, y, width, height, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, width, height, r);
    c.fill();
  }
  function text(
    str,
    x,
    y,
    size,
    color = ink,
    weight = 600,
    align = "left",
    max = w - 120,
  ) {
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.font = weight + " " + size + 'px "Inter Variable", sans-serif';
    c.fillText(String(str), x, y, max);
  }
  const bg = c.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#101f40");
  bg.addColorStop(0.55, "#0c162d");
  bg.addColorStop(1, "#080f20");
  box(0, 0, w, h, 0, bg);
  const glow = c.createRadialGradient(w, 0, 0, w, 0, w * 0.86);
  glow.addColorStop(0, "#335bdf99");
  glow.addColorStop(1, "#244aba00");
  box(0, 0, w, h, 0, glow);
  const pad = wide ? 78 : 68,
    top = tall ? 165 : 82;
  if (brand) {
    box(pad, top - 27, 54, 54, 15, "#376bff");
    c.save();
    c.translate(pad + 15, top + 13);
    c.rotate(0.18);
    for (let i = 0; i < 3; i++)
      box(i * 11, -14 - i * 10, 6, 14 + i * 8, 3, "white");
    c.restore();
    text("Tradefold", pad + 69, top, 36, ink, 750);
  } else text("Trading journal", pad, top, 32);
  if (s.sample || s.warning) {
    box(w - pad - 205, top - 24, 205, 48, 24, "#ffffff1c");
    text(
      s.sample ? "SAMPLE DATA" : "PARTIAL DATA",
      w - pad - 102,
      top + 1,
      21,
      ink,
      650,
      "center",
    );
  }
  const titleY = tall ? 338 : wide ? 228 : 196;
  const leftWidth = wide ? 575 : w - pad * 2;
  text(
    s.title,
    pad,
    titleY,
    tall ? 59 : wide ? 51 : 41,
    ink,
    650,
    "left",
    leftWidth,
  );
  const hy = tall ? 495 : wide ? 385 : 304;
  text(
    hero[0],
    pad,
    hy - (tall ? 95 : wide ? 79 : 61),
    tall ? 29 : 24,
    muted,
    500,
  );
  const color = privacy ? ink : s.total > 0 ? green : s.total < 0 ? red : ink;
  text(
    hero[1],
    pad,
    hy,
    tall ? 122 : wide ? 97 : 88,
    color,
    750,
    "left",
    wide ? leftWidth : 540,
  );
  function chart(values, x, y, bw, bh) {
    let lo = 0,
      hi = 0;
    for (const n of values) {
      lo = Math.min(lo, n);
      hi = Math.max(hi, n);
    }
    const point = (n, i) => [
      x + (bw * i) / (values.length - 1),
      y + (hi === lo ? bh / 2 : (bh * (hi - n)) / (hi - lo)),
    ];
    const line = values.at(-1) < 0 ? red : values.at(-1) > 0 ? green : blue;
    const fill = c.createLinearGradient(0, y, 0, y + bh);
    fill.addColorStop(0, line + "54");
    fill.addColorStop(1, line + "00");
    c.beginPath();
    values.forEach((v, i) => c.lineTo(...point(v, i)));
    c.lineJoin = "round";
    c.lineWidth = 5;
    c.strokeStyle = line;
    c.stroke();
    c.lineTo(x + bw, y + bh);
    c.lineTo(x, y + bh);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    const [px, py] = point(values.at(-1), values.length - 1);
    box(px - 8, py - 8, 16, 16, 8, line);
  }
  const curve = [0];
  for (const v of s.values) curve.push(curve.at(-1) + v);
  if (s.calendar) {
    if (wide) chart(curve, pad, 487, 560, 112);
    else chart(curve, 650, hy - (tall ? 65 : 55), 350, tall ? 115 : 84);
  }
  const x = wide ? 731 : pad,
    bw = w - pad - x,
    y = wide ? 198 : tall ? 690 : 410;
  const bottom = wide ? 715 : tall ? 1330 : 792;
  box(x - 22, y - 46, bw + 44, bottom - y + 133, 30, "#ffffff09");
  if (s.calendar) {
    const { days, offset } = s.calendar;
    const col = bw / 7,
      row = (bottom - y - 30) / Math.ceil((days.length + offset) / 7);
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((d, i) =>
      text(d, x + (i + 0.5) * col, y, 23, muted, 550, "center"),
    );
    days.forEach((v, i) => {
      const n = i + offset,
        l = x + (n % 7) * col,
        r = y + 31 + Math.floor(n / 7) * row;
      const tone = v > 0 ? green : v < 0 ? red : v === 0 ? blue : muted;
      box(
        l + 5,
        r + 5,
        col - 10,
        row - 10,
        13,
        tone + (v === null ? "10" : "32"),
      );
      text(
        i + 1,
        l + col / 2,
        r + row / 2,
        Math.min(33, row * 0.42),
        v === null ? "#8795ae" : tone,
        650,
        "center",
      );
    });
  } else {
    text("Cumulative P&L", x + 18, y + 10, 29, ink);
    chart(curve, x + 20, y + 85, bw - 40, bottom - y - 110);
  }
  text(
    s.green + " positive " + (s.green === 1 ? "day" : "days"),
    x + 15,
    bottom + 40,
    24,
    green,
  );
  text(
    s.red + " negative " + (s.red === 1 ? "day" : "days"),
    x + bw - 15,
    bottom + 40,
    24,
    red,
    600,
    "right",
  );
  const metrics = [
    [s.count, "Trades"],
    privacy ? [s.wins + " / " + s.loss, "Wins / losses"] : [s.rate, "Win rate"],
    [s.factor, "Profit factor"],
  ];
  const my = wide ? 701 : tall ? 1510 : 951;
  box(pad, my - 66, leftWidth, 2, 0, "#ffffff26");
  metrics.forEach(([v, label], i) => {
    const cx = pad + ((i + 0.5) * leftWidth) / 3;
    text(
      v,
      cx,
      my,
      wide ? 39 : tall ? 55 : 44,
      ink,
      700,
      "center",
      leftWidth / 3 - 12,
    );
    text(
      label,
      cx,
      my + (tall ? 65 : 49),
      wide ? 21 : 25,
      muted,
      500,
      "center",
    );
  });
}

export function designer({
  dialog,
  modal,
  btn,
  icon,
  events,
  start,
  end,
  sample,
  currency,
  precision,
  warning,
}) {
  const s = summarize(events, start, end, sample);
  s.warning = warning;
  const controls = Object.entries(sizes)
    .map(
      ([name, [w, h]]) =>
        '<option value="' +
        name +
        '">' +
        name +
        " · " +
        w +
        " × " +
        h +
        "</option>",
    )
    .join("");
  modal(
    "Share performance",
    '<div class="export-grid"><div class="preview"><canvas aria-label="Performance card preview"></canvas></div><div class="export-options"><label>Format<select name="size">' +
      controls +
      '</select></label><label>Show<select name="mode"><option value="private">Win rate · Hide money</option><option value="money">Net P&L · Amount</option><option value="percent">Net P&L · Percentage</option></select></label><label hidden id="capital">Starting balance<input name="base" autocomplete="off" type="number" min="0" step="any" placeholder="Enter a positive amount"><small>Use the total at the start of this period. No cash flow adjustment.</small></label><label class="check"><input name="branding" type="checkbox" checked> Tradefold branding</label><p>Only the preview is exported. Account details, balances and notes stay private.</p>' +
      (warning
        ? '<p class="error">Incomplete history. Some closes are missing.</p>'
        : "") +
      btn("save-card", icon("Download") + "Download PNG", "primary") +
      "</div></div>",
  );
  dialog.classList.add("export-dialog");
  dialog.addEventListener(
    "close",
    () => {
      dialog.classList.remove("export-dialog");
      form.remove();
    },
    { once: true },
  );
  const canvas = dialog.querySelector("canvas"),
    form = dialog.querySelector("form"),
    button = dialog.querySelector('[data-act="save-card"]');
  const { size, mode, base, branding } = form.elements;
  function update() {
    const percent = mode.value === "percent";
    dialog.querySelector("#capital").hidden = !percent;
    base.disabled = !percent;
    base.placeholder = "Starting amount in " + currency;
    const hero = headline(s, mode.value, base.value, currency, precision);
    button.disabled = !hero;
    canvas.hidden = !hero;
    if (hero)
      paint(
        canvas,
        s,
        size.value,
        hero,
        branding.checked,
        mode.value === "private",
      );
  }
  form.oninput = update;
  form.onsubmit = (e) => {
    e.preventDefault();
    button.click();
  };
  button.onclick = () => {
    const link = document.createElement("a");
    link.download = "performance-" + size.value.toLowerCase() + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };
  update();
  document.fonts.ready.then(() => {
    if (form.isConnected) update();
  });
}
