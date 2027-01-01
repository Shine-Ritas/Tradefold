import { scheduleSupport } from "./support.js";
import { journalDays } from "./journal.js";
import { balanceSummary, formatBalance } from "./balance.js";
import { advance } from "./switch-check.js";
import { selectTrades, reviewTotals } from "./review.js";
import "@fontsource-variable/inter";
import "./style.css";

import {
  createElement,
  ChartNoAxesCombined,
  CalendarDays,
  BookOpen,
  ArrowLeftRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Upload,
  Download,
  Share2,
  Trophy,
  Coffee,
  Wallet,
  Target,
  Scale,
  TrendingUp,
  X,
  Sun,
  Moon,
  Monitor,
  Settings,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Pencil,
  Trash2,
  Check,
  Info,
} from "lucide";
import { iso, day, shift, demo, stats } from "./data";
const $ = (s) => document.querySelector(s),
  icons = {
    ChartNoAxesCombined,
    CalendarDays,
    BookOpen,
    ArrowLeftRight,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Plus,
    Upload,
    Download,
    Share2,
    Trophy,
    Coffee,
    Wallet,
    Target,
    Scale,
    TrendingUp,
    X,
    Sun,
    Moon,
    Monitor,
    Settings,
    ArrowUpRight,
    ArrowDownRight,
    Search,
    Pencil,
    Trash2,
    Check,
    Info,
  };
const icon = (s, size = 17) =>
  createElement(icons[s], { width: size, height: size, "stroke-width": 1.8 })
    .outerHTML;
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll(">", "&gt;");
const sign = (v) => (v > 0 ? "green" : v < 0 ? "red" : "");
const btn = (act, label, cls = "", title = "") =>
  `<button type="button" class="${cls}" data-act="${esc(act)}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ""}>${label}</button>`;
const segment = (items, current, act) =>
  `<div class="segment">${items.map((i) => btn(act + ":" + i, i, i === current ? "active" : "")).join("")}</div>`;
function themeButton() {
  const dark = document.documentElement.dataset.theme === "dark";
  return btn(
    "theme",
    icon(dark ? "Sun" : "Moon", 19),
    "plain theme-toggle",
    dark ? "Switch to light mode" : "Switch to dark mode",
  );
}
function appearanceOptions() {
  return (
    '<div class="appearance" role="group" aria-label="Appearance">Appearance<div class="segment">' +
    [
      ["System", "Monitor"],
      ["Light", "Sun"],
      ["Dark", "Moon"],
    ]
      .map(([label, glyph]) =>
        btn("appearance:" + label.toLowerCase(), icon(glyph, 16) + label),
      )
      .join("") +
    "</div></div>"
  );
}
function refreshAppearance() {
  const toggle = $(".theme-toggle");
  if (toggle) {
    const focused = document.activeElement === toggle;
    toggle.outerHTML = themeButton();
    if (focused) $(".theme-toggle").focus();
  }
  document.querySelectorAll(".appearance button").forEach((button) => {
    const active =
      button.dataset.act ===
      "appearance:" + document.documentElement.dataset.appearance;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}
window.addEventListener("appearancechange", refreshAppearance);
let timer;
function toast(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
function modal(title, body, submit, fn) {
  dialog.classList.remove("detail-list", "journal-form");
  dialog.innerHTML = `<form><div class="row"><h2>${esc(title)}</h2>${btn("close", icon("X", 21), "plain", "Close")}</div>${body}<div class="error"></div>${submit ? `<button class="primary wide">${submit}</button>` : ""}</form>`;
  dialog.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const submitButton = e.target.querySelector("button:not([type])");
    if (submitButton?.disabled) return;
    if (submitButton) submitButton.disabled = true;
    try {
      await fn?.(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      e.target.querySelector(".error").textContent = err.message;
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  };
  dialog.showModal();
  dialog.scrollTop = 0;
}
function spark(values, color) {
  let min = Math.min(...values),
    max = Math.max(...values),
    pts = values.map((y, i) => [
      (i * 98) / (values.length - 1 || 1),
      34 - (30 * (y - min)) / (max - min || 1),
    ]);
  return `<svg class="spark" viewBox="0 0 100 42"><defs><linearGradient id="spark-${color.slice(1)}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".19"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon points="0,42 ${pts.join(" ")} 98,42" fill="url(#spark-${color.slice(1)})"/><polyline fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" points="${pts.join(" ")}"/></svg>`;
}
function cards(t) {
  let s = stats(t),
    series = t
      .slice(-26)
      .map((_, i, arr) => stats(t.slice(0, t.length - arr.length + i + 1)));
  return (
    '<section class="cards">' +
    [
      ["Net P&L", "Wallet", money(s.total), "total", "#3269fa"],
      ["Win rate", "Target", s.rate.toFixed(1) + "%", "rate", "#11ae80"],
      [
        "Profit factor",
        "Scale",
        s.factor === null
          ? "—"
          : s.factor === Infinity
            ? "∞"
            : s.factor.toFixed(2),
        "factor",
        "#9061ed",
      ],
      ["Expectancy", "TrendingUp", money(s.avg), "avg", "#f59a22"],
    ]
      .map(
        ([name, ic, v, key, c]) =>
          `<article><div class="label"><span style="color:${c};background:${c}14">${icon(ic)}</span>${name}</div><div class="value">${v}${
            series.length > 1
              ? spark(
                  series.map((x) => (Number.isFinite(x[key]) ? x[key] : 0)),
                  c,
                )
              : ""
          }</div></article>`,
      )
      .join("") +
    "</section>"
  );
}
function chart(t) {
  let scale = 10 ** precision,
    days = new Map(),
    sum = 0,
    peak = 0;
  for (let x of t)
    days.set(x.date, (days.get(x.date) || 0) + Math.round(x.pnl * scale));
  let points = [...days].map(([date, v]) => {
    sum += v;
    peak = Math.max(sum, peak);
    return [
      date,
      (mode === "Daily" ? v : mode === "Drawdown" ? sum - peak : sum) / scale,
    ];
  });
  if (mode !== "Daily" && points.length) points.unshift([start, 0]);
  let vals = points.map((p) => p[1]),
    lo = Math.min(0, ...vals),
    hi = Math.max(0, ...vals),
    raw = (hi - lo || 1) / 4,
    unit = 10 ** Math.floor(Math.log10(raw)),
    step = (Math.ceil((raw / unit) * 2) * unit) / 2;
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  if (hi === lo) hi += step;
  let x = (i) =>
      points.length === 1
        ? 350
        : mode === "Daily"
          ? (700 * (i + 0.5)) / points.length
          : (700 * i) / (points.length - 1),
    y = (v) => (200 * (hi - v)) / (hi - lo);
  let line = points.map((p, i) => x(i) + "," + y(p[1])).join(" "),
    last = points.at(-1);
  let grid = "";
  for (let i = 0; i <= Math.round((hi - lo) / step); i++) {
    let v = hi - i * step;
    grid += `<div class="grid" style="top:${y(v) / 2}%"><span>${money(v, step < 1 ? 2 : 0)}</span></div>`;
  }
  let ticks = points
    .map(
      ([d, v], i) =>
        `<div class="hit" style="left:${x(i) / 7}%;width:${100 / points.length}%" data-tip="${fmt(d)} · ${money(v)}">${(i % Math.max(1, Math.ceil((points.length - 1) / 5)) === 0 && points.length - 1 - i >= Math.ceil((points.length - 1) / 6)) || i === points.length - 1 ? "<small>" + fmt(d) + "</small>" : ""}</div>`,
    )
    .join("");
  return `<article class="chart"><div class="row"><h2>P&L performance</h2>${segment(["Cumulative", "Daily", "Drawdown"], mode, "mode")}</div>${!last ? '<p class="empty">No trades in this period</p>' : `<div class="plot">${grid}<svg viewBox="0 0 700 200" preserveAspectRatio="none"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#3474ff" stop-opacity=".24"/><stop offset="1" stop-color="#3474ff" stop-opacity=".015"/></linearGradient></defs>${mode === "Daily" ? points.map(([, v], i) => `<rect x="${x(i) - 220 / points.length}" y="${Math.min(y(v), y(0))}" width="${440 / points.length}" height="${Math.abs(y(v) - y(0))}" rx="3" fill="${v < 0 ? "#fa6876" : "#12b889"}"/>`).join("") : `<polygon points="0,200 ${line} 700,200" fill="url(#area)"/><polyline points="${line}" fill="none" stroke="#336cff" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`}</svg>${mode !== "Daily" ? `<b style="top:${y(last[1]) / 2}%"></b>` : ""}${ticks}<output></output></div>`}</article>`;
}
function outcomes(t) {
  let s = stats(t),
    offset = 0,
    n = s.wins + s.loss + s.flat;
  let list = [
    ["Wins", s.wins, "#13b788"],
    ["Losses", s.loss, "#f56876"],
    ["Breakeven", s.flat, "#ced5e2"],
  ];
  return `<article class="outcomes"><h2>Trade outcomes</h2><div class="ring"><svg viewBox="0 0 120 120">${
    n
      ? list
          .map(([, count, c]) => {
            let len = (count / n) * 100,
              o = offset;
            offset += len;
            return `<circle cx="60" cy="60" r="51" pathLength="100" stroke="${c}" stroke-dasharray="${Math.max(0, len - (len === 100 ? 0 : 0.65))} 100" stroke-dashoffset="-${o}"/>`;
          })
          .join("")
      : '<circle cx="60" cy="60" r="51" stroke="#eee"/>'
  }</svg><strong>${n}</strong> Total trades</div>${list.map(([name, count, c]) => `<div class="legend"><i style="background:${c}"></i>${name}<b>${count}</b><span>${(n ? (count / n) * 100 : 0).toFixed(1)}%</span></div>`).join("")}</article>`;
}
function month(s, n = 0) {
  let d = day(s);
  return iso(new Date(d.getFullYear(), d.getMonth() + n, 1));
}
const dialog = $("dialog"),
  fmt = (s, opt = { month: "short", day: "numeric" }) =>
    day(s).toLocaleDateString("en-US", opt);
const post = async (path, data = {}) => {
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, generation: db.sample?.generation }),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Local journal unavailable");
  return result;
};
let db = { accounts: [], notes: {} },
  zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  today = iso(new Date()),
  start = shift(today, -29),
  end = today,
  focus = today,
  tab = "Calendar",
  mode = "Cumulative",
  view = "Month",
  selected = "all",
  currency = "",
  precision = 2,
  active = "",
  status = "Connecting",
  limit = 75,
  sample = false,
  analysisView = "Overview",
  split = true,
  byDay = true,
  report = "Performance",
  reports,
  visible = [],
  accounts = [],
  formatMoney,
  formatTime;
const labels = ["Calendar", "Analytics", "Trades", "Journal", "Prop firm"];
const note = (k) => db.notes[k] || {};
const dailyKey = (d) => (sample ? "demo" : selected) + ":" + d;
const reviewed = (t) => !!note(t.group).reviewed;
const money = (value, d = precision) => formatMoney(d).format(value);
const normal = (t) => t.filter((e) => e.final);
const range = () => visible.filter((t) => t.date >= start && t.date <= end);
const stamp = (ms) =>
  ms
    ? new Date(ms).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: zone,
      })
    : "Never";

const count = (t) => normal(t).length;
function initialize(state) {
  db = state;
  if (db.sample) sample = true;
  zone = db.zone || zone;
  const f = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  let old = today;
  today = f.format(Date.now()).slice(0, 10);
  if (focus === old) focus = today;
  if (end === old) end = today;
  formatTime = (ms) => f.format(ms);
  for (const a of db.accounts)
    for (const t of a.events) {
      t.date = formatTime(t.time).slice(0, 10);
      t.hour = formatTime(t.opened).slice(11, 13);
    }
}
function sampleData() {
  const a = db.sample || demo(today);
  const openTime = (t, i) =>
    Date.parse(t.date + "T00:00:00Z") + ((i * 7) % 22) * 3600000;
  return {
    name: "Demo account",
    id: "demo",
    currency: "USD",
    precision: 2,
    events: a.trades
      .map((t, i) => ({
        ...t,
        group: t.id,
        account: "demo",
        final: true,
        result: t.pnl,
        gross: t.pnl + 2,
        fee: 0,
        commission: -2,
        swap: 0,
        volume: 0.1,
        size: 0.1,
        hour: formatTime(openTime(t, i)).slice(11, 13),
        time: openTime(t, i) + 1800000,
        opened: openTime(t, i),
      }))
      .sort((a, b) => a.time - b.time),
  };
}
function select() {
  accounts = sample ? [sampleData()] : db.accounts;
  if (selected !== "all" && !accounts.some((a) => a.id === selected))
    selected = "all";
  const current = accounts.find((a) => a.id === selected);
  if (current || !accounts.some((a) => a.currency === currency))
    currency = (current || accounts[0])?.currency || "USD";
  const group = accounts.filter(
    (a) => a.currency === currency && (!current || a === current),
  );
  precision = group[0]?.precision ?? 2;
  const cache = {};
  formatMoney = (d) =>
    (cache[d] ??= new Intl.NumberFormat("en-US", {
      ...(/^[A-Z]{3}$/.test(currency)
        ? { style: "currency", currency }
        : { style: "decimal" }),
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    }));
  visible = group.flatMap((a) => a.events).sort((a, b) => a.time - b.time);
}
function accountLabel(name) {
  const parts = name.split(" · •");
  return parts.length === 2
    ? "<b>Account •" +
        esc(parts[1]) +
        '</b><small class="server">' +
        esc(parts[0]) +
        "</small>"
    : "<b>" + esc(name) + "</b>";
}
function headline() {
  const name = sample
    ? "Demo account"
    : accounts.find((a) => a.id === selected)?.name || "All accounts";

  const tabs = labels
    .map((label, i) =>
      btn(
        "tab:" + label,
        icon(
          [
            "CalendarDays",
            "ChartNoAxesCombined",
            "ArrowLeftRight",
            "BookOpen",
            "Trophy",
          ][i],
          18,
        ) + label,
        label === tab ? "selected" : "",
      ),
    )
    .join("");
  const picker = db.sample
    ? '<div class="demo-label">' +
      icon("Wallet", 18) +
      "<span>Demo account<small>Sample data · Saved locally</small></span></div>"
    : btn(
        "accounts",
        `<span><small>Viewing</small>${accountLabel(name)}</span>${icon("ChevronDown", 16)}`,
        "picker",
      );
  $("header").innerHTML = `<nav>
 <div class="brand"><img src="/icon.svg" width="32" height="32" alt="">Tradefold</div>
 <div class="scope">${picker}${sample ? "" : balancePanel(viewed())}</div>
 <div class="tabs">${tabs}</div>
 ${sample ? "" : connection()}
 <div class="tools">${btn("settings", icon("Settings", 19) + "<span>Settings</span>", "plain", "Settings")}${themeButton()}</div></nav>`;
}
function viewed() {
  return selected === "all"
    ? accounts
    : accounts.filter((a) => a.id === selected);
}
function connection() {
  const current = db.accounts.find((a) => a.id === active);
  return btn(
    "connection",
    `<span><i class="dot ${current ? "on" : ""}"></i>${current ? "MT5 connected" : esc(status)}</span>${current ? `${accountLabel(current.name)}<small>Synced ${stamp(current.synced)}</small>` : ""}`,
    "plain sync",
  );
}
function balancePanel(list) {
  const { amount, label, digits, count } = balanceSummary(
    list,
    currency,
    active,
  );
  if (!count) return "";
  const relevant = list.filter((a) => a.currency === currency);
  const detail =
    amount === null
      ? "Waiting for balance data from MT5"
      : count > 1
        ? count + " accounts · Last sync"
        : "As of " + stamp(relevant[0].synced);

  return `<div class="balance-info"><small>${icon("Wallet", 15)} ${label}</small><strong>${esc(formatBalance(amount, currency, digits))}</strong><small>${esc(detail)}</small></div>`;
}
function portfolio() {
  if (db.sample) return "";
  if (sample)
    return (
      '<div class="banner">Sample data · Separate from your MT5 accounts ' +
      btn("exit", "Exit demo") +
      "</div>"
    );
  return viewed().some((a) => a.missing)
    ? '<p class="error">Incomplete MT5 history. Unmatched closes were excluded. Verify the broker history before using totals.</p>'
    : "";
}
function currencies() {
  const list = viewed(),
    units = [...new Set(list.map((a) => a.currency))];
  if (units.length < 2) return "";
  return (
    '<div class="period-units" aria-label="Period P&amp;L by currency">' +
    units
      .map((c) => {
        const group = list.filter((a) => a.currency === c);
        const v = stats(
          group.flatMap((a) =>
            a.events.filter((t) => t.date >= start && t.date <= end),
          ),
        ).total;
        return btn(
          "unit:" + c,
          esc(c) +
            ' <strong class="' +
            sign(v) +
            '">' +
            v.toLocaleString("en-US", {
              minimumFractionDigits: group[0].precision,
              maximumFractionDigits: group[0].precision,
            }) +
            "</strong>",
          currency === c ? "chosen" : "",
        );
      })
      .join("") +
    "</div>"
  );
}
function alignCalendar() {
  if (view === "All-time") {
    start = accounts.map((a) => a.events[0]?.date || today).sort()[0] || today;
    end = today;
  } else if (view === "Year") {
    start = focus.slice(0, 4) + "-01-01";
    end = focus.slice(0, 4) + "-12-31";
  } else if (view === "Week") {
    start = shift(focus, -((day(focus).getDay() + 6) % 7));
    end = shift(start, 6);
  } else if (view === "Day") start = end = focus;
  else {
    start = month(focus);
    end = shift(month(focus, 1), -1);
  }
}
function calendar(period) {
  const year = view === "Year",
    all = view === "All-time",
    week = view === "Week",
    daily = view === "Day";
  let first = month(focus),
    base = week ? focus : first,
    from = shift(base, -((day(base).getDay() + 6) % 7));
  let title = all
    ? "All years"
    : year
      ? focus.slice(0, 4)
      : daily
        ? fmt(focus, { dateStyle: "medium" })
        : week
          ? fmt(from) + " – " + fmt(shift(from, 6), { dateStyle: "medium" })
          : fmt(first, { month: "long", year: "numeric" });
  const key = (d) => (all ? d.slice(0, 4) : year ? d.slice(0, 7) : d);
  let buckets = new Map();
  for (let t of period) {
    const k = key(t.date);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(t);
  }
  const compact = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumSignificantDigits: 3,
  });
  function cell(d, label, cls = "") {
    let t = buckets.get(key(d)) || [],
      v = stats(t).total,
      n = count(t);
    return btn(
      (all ? "year:" : year ? "month:" : "day:") + d,
      `<span>${label}${db.notes[dailyKey(d)] && !year && !all ? icon("BookOpen", 13) : ""}</span>${t.length ? `<strong class="${sign(v)}"><i class="exact">${v > 0 ? "+" : ""}${money(v, Number.isInteger(v) ? 0 : precision)}</i><i class="short">${compact.format(v)}</i></strong><small>${n ? n + " trade" + (n === 1 ? "" : "s") : "Partial close"}</small>` : ""}`,
      "cell " + cls + " " + (t.length ? sign(v) : ""),
      esc(
        (year || all ? label : fmt(d, { dateStyle: "full" })) +
          (t.length
            ? " · " +
              money(v) +
              " · " +
              (n ? n + " completed trades" : "Partial close")
            : ""),
      ),
    );
  }
  let cells = "";
  if (all) {
    const years = new Set([...buckets.keys(), today.slice(0, 4)]);
    for (let y of [...years].sort().reverse()) cells += cell(y + "-01-01", y);
  } else if (year) {
    for (let i = 0; i < 12; i++) {
      let d = month(title + "-01-01", i);
      cells += cell(d, fmt(d, { month: "long" }));
    }
  } else if (!daily) {
    cells = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Weekly P&L"]
      .map((v) => '<div class="weekday">' + v + "</div>")
      .join("");
    for (let i = 0; i < (week ? 1 : 6); i++) {
      const d = shift(from, 7 * i),
        days = [];
      if (!week && d >= month(first, 1)) break;
      for (let j = 0; j < 7; j++) {
        const date = shift(d, j),
          t = buckets.get(date) || [];
        if (!week && month(date) !== first) {
          cells += `<div class="cell adjacent">${day(date).getDate()}</div>`;
          continue;
        }
        days.push(...t);
        cells += cell(date, day(date).getDate(), date === today ? "today" : "");
      }
      const v = stats(days).total;
      cells +=
        '<div class="cell week"><span>' +
        (week ? "Total" : "Week " + (i + 1)) +
        '</span><strong class="' +
        sign(v) +
        '">' +
        (days.length ? money(v, Number.isInteger(v) ? 0 : precision) : "—") +
        "</strong><small>" +
        count(days) +
        (count(days) === 1 ? " trade" : " trades") +
        "</small></div>";
    }
  }
  const controls = all
    ? "<h2>All years</h2>"
    : btn("prev", icon("ChevronLeft"), "mini", "Previous period") +
      btn("jump", title + icon("ChevronDown", 14), "period-title") +
      btn("next", icon("ChevronRight"), "mini", "Next period");
  return `<article class="calendar"><div class="row cal-bar"><div class="tools">${controls}${btn("today", "Today")}</div>${segment(["Day", "Week", "Month", "Year", "All-time"], view, "view")}</div>${daily ? dayPanel(focus) : '<div class="scroll"><div class="cal ' + (all || year ? "year" : "") + '">' + cells + "</div></div>"}</article>`;
}
function rows(t) {
  return t.length
    ? t
        .slice()
        .reverse()
        .map((x) => {
          let j = note(x.group);
          return btn(
            "trade:" + x.id,
            `<span>${esc(x.symbol)} ${j.reviewed ? icon("Check", 14) : ""}<small>${x.date} · ${x.side} · ${x.volume} lots</small></span><em>${esc(j.strategy || j.text || x.note || "")}</em><b class="${sign(x.pnl)}">${money(x.pnl)}<small>${x.final ? "Closed" : "Partial"}</small></b>${icon("Pencil", 15)}`,
            "trade",
          );
        })
        .join("")
    : '<p class="empty">No closes in this period</p>';
}
function dayPanel(date) {
  const keys = [dailyKey(date)];
  if (!sample && selected !== "all") keys.unshift("all:" + date);
  if (!sample && selected === "all")
    keys.push(...accounts.map((a) => a.id + ":" + date));
  return (
    '<div class="entries">' +
    keys
      .map((k) =>
        btn(
          "note:" + k,
          `<b>${esc(accounts.find((a) => k.startsWith(a.id + ":"))?.name || "Portfolio")} · Daily reflection</b><p>${esc(note(k).text || "Add a note or screenshot")}</p>`,
          "entry",
        ),
      )
      .join("") +
    "</div>" +
    rows(visible.filter((t) => t.date === date))
  );
}
const defaults = {
  mode: "Positions",
  outcome: "All",
  review: "All",
  side: "Both",
  query: "",
};
let filters = { ...defaults },
  drillRows = [],
  drillLimit = 75;
function tradeBrowser() {
  const selector = (key, label, values) =>
    '<select data-filter="' +
    key +
    '" aria-label="' +
    label +
    '">' +
    values
      .map(
        ([id, name]) =>
          '<option value="' +
          id +
          '" ' +
          (filters[key] === id ? "selected" : "") +
          ">" +
          name +
          "</option>",
      )
      .join("") +
    "</select>";
  return `<article class="trade-browser">
 <div class="row"><h2>Trade history</h2>${segment(["Positions", "Exits"], filters.mode, "tradeMode")}</div>
 <div class="filterbar">
 <label class="find">${icon("Search")}<input type="search" id="query" aria-label="Search trades" placeholder="Symbol, tag or journal text" value="${esc(filters.query)}"></label>
 ${selector("side", "Direction", [
   ["Both", "Both sides"],
   ["Buy", "Buy"],
   ["Sell", "Sell"],
 ])}
 ${selector("outcome", "Outcome", [
   ["All", "All results"],
   ["Wins", "Wins"],
   ["Losses", "Losses"],
   ["Flat", "Breakeven"],
 ])}
 ${selector("review", "Review status", [
   ["All", "All reviews"],
   ["Reviewed", "Reviewed"],
   ["Unreviewed", "Unreviewed"],
 ])}
 ${btn("clearFilters", "Reset", "plain")}
 </div><div id="rows">${trades()}</div></article>`;
}
function tradeList(items, positions, cap, moreAction) {
  const { net, winRate } = reviewTotals(items, positions);
  const amount = positions ? "Position P&L" : "Realized P&L";
  const unit = positions ? "position" : "exit";
  const summary = `<div class="resultbar" aria-live="polite"><b>${items.length} ${unit}${items.length === 1 ? "" : "s"}</b><span>${amount} <b class="${sign(net)}">${money(net)}</b></span><span>Win rate <b>${winRate === null ? "—" : winRate.toFixed(1) + "%"}</b></span></div>`;
  if (!items.length)
    return (
      summary +
      '<p class="empty">No matches. Try another date range or clear the filters.</p>'
    );
  const accountNames = new Map(accounts.map((a) => [a.id, a.name]));
  const rows = items
    .slice(-cap)
    .reverse()
    .map((t) => {
      const entry = note(t.group),
        amount = positions ? t.result : t.pnl;
      const label = entry.strategy || entry.text || t.note || "Untagged";
      return btn(
        "trade:" + t.id,
        `<span class="instrument"><i class="side ${t.side === "Buy" ? "green" : "red"}">${icon(t.side === "Buy" ? "ArrowUpRight" : "ArrowDownRight", 16)}</i><span>${esc(t.symbol)}<small>${esc(t.side)} · ${positions ? t.size : t.volume} lots</small></span></span>
 <span class="when">${t.date}<small>${formatTime(t.time).slice(11)}${positions ? "" : t.final ? " · Final" : " · Partial"}</small></span>
 <span class="origin">${esc(accountNames.get(t.account))}</span>
 <span class="strategy">${esc(label)}${entry.rating ? "<small>" + esc(entry.rating) + " / 5 ★</small>" : ""}</span>
 <span class="review-flag ${entry.reviewed ? "done" : ""}">${entry.reviewed ? icon("Check", 14) + " Reviewed" : "Unreviewed"}</span>
 <strong class="${sign(amount)}">${money(amount)}</strong>`,
        "history-row",
      );
    })
    .join("");
  return (
    summary +
    '<div class="history-row headings"><span>Instrument</span><span>Closed</span><span class="origin">Account</span><span class="strategy">Journal</span><span class="review-flag">Review</span><span>Net P&L</span></div>' +
    rows +
    (items.length > cap ? btn(moreAction, "Show more", "more-results") : "")
  );
}
function trades() {
  return tradeList(
    selectTrades(range(), db.notes, filters),
    filters.mode === "Positions",
    limit,
    "more",
  );
}
function drillDown(index, keepScroll = false) {
  const previous = dialog.scrollTop;
  const group = drillRows[index];
  if (!group) return;
  modal(
    group.label,
    tradeList(group.events, group.positions, drillLimit, "drillMore:" + index),
  );
  dialog.classList.add("detail-list");
  if (keepScroll) dialog.scrollTop = previous;
}
function positionSummary(t) {
  const exits = visible.filter((x) => x.group === t.group);
  const final = exits.find((e) => e.final);
  const total = stats(exits).total;
  const costs = ["gross", "commission", "swap", "fee"]
    .map(
      (key, i) =>
        "<span>" +
        ["Gross", "Commission", "Swap", "Fees"][i] +
        "<b>" +
        money(exits.reduce((s, x) => s + x[key], 0)) +
        "</b></span>",
    )
    .join("");
  return `<section class="position-summary">
 <small>${esc(accounts.find((a) => a.id === t.account)?.name)} · ${esc(currency)}</small>
 <div class="row"><b>${final ? "Position result" : "Realized so far"}</b><strong class="${sign(total)}">${money(total)}</strong></div>
 <div class="cost-line">${costs}</div>
 <p>Opened ${formatTime(t.opened)} · ${esc(zone)}</p>
 <details ${exits.length > 1 ? "open" : ""}><summary>${exits.length} exit${exits.length === 1 ? "" : "s"} · Shared position journal</summary>
 ${exits.map((x) => `<div class="exit-row ${x.id === t.id ? "current" : ""}"><span>${formatTime(x.time)}<small>${x.final ? "Final" : "Partial"}${x.price != null ? " · Price " + x.price : ""}</small></span><span>${x.volume} lots</span><b class="${sign(x.pnl)}">${money(x.pnl)}</b></div>`).join("")}</details></section>`;
}
let journalScroll = 0,
  journalDate = "",
  journalFilter = "All days",
  reading = false,
  noteOwner = "";
function journalOwners() {
  return new Map(
    sample
      ? [["demo", "Demo account"]]
      : [
          ["all", "Portfolio"],
          ...viewed()
            .filter((a) => a.currency === currency)
            .map((a) => [a.id, a.name]),
        ],
  );
}
function journal(list) {
  const owners = journalOwners();
  const all = journalDays(list, db.notes, owners, start, end);
  const total = count(list),
    done = list.filter((e) => e.final && reviewed(e)).length;
  const progress = total
    ? Math.min(done === total ? 100 : 99, Math.round((100 * done) / total))
    : 0;
  const days = all.filter(
    (d) =>
      journalFilter === "All days" ||
      (journalFilter === "To review"
        ? d.reviewed < d.completed
        : d.reflections.length),
  );
  const chosen = days.find((d) => d.date === journalDate) || days[0];
  journalDate = chosen?.date || "";
  if (chosen) limit = Math.max(limit, days.indexOf(chosen) + 1);
  if (!owners.has(noteOwner)) noteOwner = "";
  const left = `<article class="day-index">
 <div class="review-head"><div class="review-ring" style="--progress:${progress}%"><b>${progress}%</b></div>
 <div><h2>Review progress</h2><p>${done} of ${total} trades reviewed</p></div>${done < total ? btn("unreviewed", icon("ArrowUpRight", 18), "plain open-pending", "View unreviewed trades") : ""}</div>
 ${segment(["All days", "To review", "With notes"], journalFilter, "journal-filter")}
 <div class="day-list">${
   days
     .slice(0, limit)
     .map((d) => {
       const symbols = [...new Set(d.events.map((e) => e.symbol))];
       const preview =
         d.reflections.find((n) => n.text?.trim())?.text ||
         symbols.slice(0, 3).join(" · ") +
           (symbols.length > 3 ? " +" + (symbols.length - 3) : "") ||
         "Screenshot";
       return btn(
         "journal-day:" + d.date,
         `<span class="date-tile"><small>${fmt(d.date, { month: "short" })}</small>${d.date.slice(-2)}</span>
 <span class="day-copy"><b>${fmt(d.date, { weekday: "long" })} ${d.reflections.length ? icon("BookOpen", 13) : ""}</b><small>${esc(preview)}</small></span>
 <span class="day-score"><b class="${sign(d.total)}">${d.events.length ? money(d.total) : "—"}</b><small>${d.completed ? (d.reviewed === d.completed ? icon("Check", 13) + " Reviewed" : d.reviewed + "/" + d.completed + " reviewed") : d.events.length ? "Partial" : "Note only"}</small></span>`,
         "day-item" + (d === chosen ? " picked" : ""),
       );
     })
     .join("") || '<p class="empty">No matching days</p>'
 }
 ${days.length > limit ? btn("more", "Show more", "more-results") : ""}</div></article>`;
  const right = chosen
    ? journalDetail(chosen, owners)
    : `<article class="journal-empty">${icon("BookOpen", 34)}<h2>${journalFilter === "To review" && total ? "All trades reviewed" : journalFilter === "With notes" ? "No daily notes yet" : "No entries in this period"}</h2><p>Choose another date range or write a reflection.</p>${btn("new-reflection", "Write a reflection")}</article>`;
  return (
    '<section class="journal-space ' +
    (chosen && reading ? "reading" : "") +
    '">' +
    left +
    right +
    "</section>"
  );
}
function journalDetail(d, owners) {
  const scope =
    noteOwner ||
    d.reflections.find((n) => n.owner === selected)?.owner ||
    d.reflections[0]?.owner ||
    (owners.has(selected) ? selected : null) ||
    owners.keys().next().value;
  const id = scope + ":" + d.date,
    j = note(id),
    has = j.text?.trim() || j.photos?.length;
  const options = [...owners]
    .map(
      ([k, name]) =>
        '<option value="' +
        esc(k) +
        '" ' +
        (k === scope ? "selected" : "") +
        ">" +
        esc(name) +
        (d.reflections.some((n) => n.owner === k) ? " •" : "") +
        "</option>",
    )
    .join("");
  const completed = d.completed;
  const stat = (l, v, c = "") =>
    `<div><small>${l}</small><strong class="${c}">${v}</strong></div>`;
  return `<div class="journal-detail">
 <article class="day-focus">
 ${btn("journal-back", icon("ChevronLeft") + "All days", "plain journal-back")}
 <div class="row"><h2>${fmt(d.date, { dateStyle: "full" })}</h2>${completed ? '<span class="day-status ' + (completed === d.reviewed ? "done" : "") + '">' + d.reviewed + " of " + completed + " reviewed</span>" : ""}</div>
 <div class="day-metrics">${stat("Realized P&L", d.events.length ? money(d.total) : "—", sign(d.total))}${stat("Closed trades", completed)}${stat("Win rate", completed ? d.rate.toFixed(1) + "%" : "—")}${stat("Wins / Losses / Flat", d.wins + " / " + d.loss + " / " + d.flat)}</div>
 <div class="reflection"><div class="row"><h3>${icon("BookOpen", 17)} Daily reflection</h3>${owners.size > 1 ? '<select id="reflection-owner" aria-label="Reflection account">' + options + "</select>" : ""}</div>
 ${btn("note:" + id, `<span>${has ? esc(j.text || "View screenshots") : "What went well? What would you change next time?"}</span><b>${icon(has ? "Pencil" : "Plus", 15)} ${has ? "Edit" : "Write"}</b>`, "write-note")}
 ${(j.photos || []).map((k) => '<a href="/photo/' + esc(k) + '" target="_blank" rel="noopener"><img loading="lazy" alt="Chart screenshot" src="/photo/' + esc(k) + '"></a>').join("")}</div>
 </article>
 <article class="day-trades"><div class="row"><h2>Trade journal</h2>${completed > d.reviewed ? btn("trade:" + d.events.find((e) => e.final && !reviewed(e)).id, "Review next " + icon("ChevronRight", 14), "plain next-review") : ""}</div>
 ${
   d.events
     .slice()
     .reverse()
     .map((t) => {
       const n = note(t.group);
       const info = [n.strategy, n.emotion, n.lesson || n.text || t.note]
         .filter(Boolean)
         .join(" · ");
       return btn(
         "trade:" + t.id,
         `<span class="instrument"><i class="side ${t.side === "Buy" ? "green" : "red"}">${icon(t.side === "Buy" ? "ArrowUpRight" : "ArrowDownRight", 16)}</i><span>${esc(t.symbol)}${owners.size > 2 ? " · " + esc(owners.get(t.account)?.split(" · ").at(-1)) : ""}<small>${esc(t.side)} · ${formatTime(t.time).slice(11)}${t.final ? "" : " · Partial"}</small></span></span>
 <span class="trade-preview">${esc(info || "Add trade notes")}${n.rating ? "<small>★ " + esc(n.rating) + " / 5</small>" : ""}</span>
 <span class="journal-flag ${n.reviewed ? "done" : ""}">${n.reviewed ? icon("Check", 13) + " Reviewed" : "To review"}</span>
 <strong class="${sign(t.pnl)}">${money(t.pnl)}</strong>${icon("ChevronRight", 15)}`,
         "journal-trade",
       );
     })
     .join("") || '<p class="empty">No closes on this day.</p>'
 }</article></div>`;
}
// Store each evaluation as a reserved account document in the local notes table.
// The key cannot match a position ID or a dated reflection.
function evaluation() {
  const list = viewed(),
    account = list.length === 1 ? list[0] : null;
  const key = account ? "evaluation-" + account.id : null;
  const config = key ? db.notes[key]?.rules : null;
  const example = sample && !config;
  const last = account?.events.at(-1)?.date || today;
  const demoDate = Number(last.slice(-2)) < 8 ? shift(month(last), -1) : last;
  return { account, key, config, example, date: sample ? demoDate : today };
}
function showInsights(root, t) {
  const register = (label, events, positions, cls = "", title = "") =>
    btn(
      "drill:" +
        (drillRows.push({ label: title || label, events, positions }) - 1),
      esc(label) + (cls ? "" : " ›"),
      cls ? "step " + cls : "drill",
      esc(title),
    );
  import("./analytics-panels.js")
    .then((m) => {
      if (!root.isConnected) return;
      drillRows = [];
      const common = { money, esc, segment, btn, precision, drill: register };
      if (tab === "Prop firm") {
        const { account, config, example, date } = evaluation();
        root.innerHTML = m.propPanel({
          ...common,
          account,
          example,
          rules: config || (example ? m.defaults("UTC", date, true) : null),
        });
      } else
        root.innerHTML =
          analysisView === "Sessions"
            ? m.sessionPanel({ ...common, t, split, zone: esc(zone) })
            : m.streakPanel({ ...common, t, byDay });
    })
    .catch(() => {
      root.innerHTML =
        "<article>Unable to load this panel. Refresh the dashboard.</article>";
    });
}
function configureEvaluation() {
  const { account, key, config, date } = evaluation();
  if (!account) return;
  import("./analytics-panels.js").then((m) =>
    m.editRules({
      modal,
      esc,
      precision,
      rules: config || m.defaults(sample ? "UTC" : zone, date, sample),
      save: async (rules) => {
        db.notes[key] = await post("note", {
          id: key,
          details: { rules, photos: [] },
          images: [],
        });
        dialog.close();
        render();
      },
    }),
  );
}
function render() {
  const oldList = $(".day-list");
  const dayScroll = oldList?.clientHeight ? oldList.scrollTop : journalScroll;
  select();
  if (tab === "Calendar") alignCalendar();
  headline();
  const t = range(),
    completed = count(t);
  const datesButton =
    tab === "Calendar"
      ? ""
      : btn(
          "dates",
          icon("CalendarDays") +
            fmt(start, { dateStyle: "medium" }) +
            " – " +
            fmt(end, { dateStyle: "medium" }) +
            icon("ChevronDown", 14),
        );
  $("main").innerHTML =
    tab === "Prop firm"
      ? '<div class="row heading"><div><h1>Prop firm</h1><p>Evaluation tracker · Realized results</p></div></div>' +
        portfolio() +
        '<div id="insights"></div>'
      : `<div class="row heading"><div><h1>${tab === "Calendar" ? "P&L calendar" : tab}</h1><p>${completed} completed ${completed === 1 ? "trade" : "trades"} · ${esc(currency)} · ${esc(zone)}</p></div><div class="tools">${currencies()}${datesButton}${t.length && ["Calendar", "Analytics"].includes(tab) ? btn("share", icon("Share2") + "Share card") : ""}${tab === "Journal" ? btn("new-reflection", icon("Plus") + "New reflection", "primary") : btn("day:" + today, icon("BookOpen") + "Daily journal", "primary")}</div></div>${portfolio()}` +
        (tab === "Calendar"
          ? cards(t) + calendar(t)
          : tab === "Analytics"
            ? '<div class="analytics-nav">' +
              segment(
                ["Overview", "Sessions", "Streaks"],
                analysisView,
                "analysis",
              ) +
              "</div>" +
              (analysisView !== "Overview"
                ? '<div id="insights"></div>'
                : cards(t) +
                  '<section class="charts">' +
                  chart(t) +
                  outcomes(t) +
                  '</section><article id="reports"></article>')
            : tab === "Journal"
              ? journal(t)
              : tradeBrowser()) +
        (!accounts.length
          ? '<article class="setup"><h2>Connect your first account</h2><p>Run Start MT5 Sync.command with MT5 Desktop closed, or start Tradefold in Navigator → Services. Your history will appear here automatically.</p><div class="tools">' +
            btn("connection", "Connection details") +
            btn("demo", "Explore sample data") +
            "</div></article>"
          : "");
  if ($(".day-list")) {
    journalScroll = dayScroll;
    const list = $(".day-list");
    list.scrollTop = dayScroll;
    const picked = list.querySelector(".picked");
    if (picked && list.clientHeight) {
      const delta =
        picked.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (delta < 0 || delta + picked.offsetHeight > list.clientHeight)
        list.scrollTop += delta;
    }
  }
  if ($("#reflection-owner"))
    $("#reflection-owner").onchange = (e) => {
      noteOwner = e.target.value;
      render();
    };
  if ($("#query"))
    $("#query").oninput = (e) => {
      filters.query = e.target.value;
      limit = 75;
      $("#rows").innerHTML = trades();
    };
  document.querySelectorAll("[data-filter]").forEach(
    (el) =>
      (el.onchange = () => {
        filters[el.dataset.filter] = el.value;
        limit = 75;
        $("#rows").innerHTML = trades();
      }),
  );
  if ($("#insights")) showInsights($("#insights"), t);
  const reportRoot = $("#reports");
  if (reportRoot)
    import("./reports.js").then((m) => {
      if (!reportRoot.isConnected) return;
      reports = m;
      drillRows = [];
      if ($("#reports"))
        $("#reports").innerHTML = reports.reportView({
          register: (group) => drillRows.push(group) - 1,
          t,
          report,
          segment,
          esc,
          money,
          note,
          zone,
        });
    });
  document.querySelectorAll(".hit").forEach(
    (el) =>
      (el.onpointerenter = () => {
        let out = $("output");
        out.textContent = el.dataset.tip;
        out.style.left = "clamp(65px," + el.style.left + ",100% - 65px)";
      }),
  );
}
const field = (label, name, value = "", type = "text") =>
  `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}"></label>`;
function openEntry(id, t) {
  const j = note(id),
    photos = new Set(j.photos || []);
  const picture = (k) =>
    `<div class="photo"><a href="/photo/${k}" target="_blank" rel="noopener"><img src="/photo/${k}" alt="Chart screenshot"></a>${btn("remove:" + k, "Remove", "plain")}</div>`;
  let title = t
    ? t.symbol + " · " + t.side
    : id.split(":")[1] + " · Daily note";
  modal(
    title,
    (t
      ? positionSummary(t)
      : "<p>" +
        esc(
          accounts.find((a) => id.startsWith(a.id + ":"))?.name || "Portfolio",
        ) +
        "</p>") +
      `<label>Notes<textarea name="text" rows="3">${esc(j.text ?? t?.note)}</textarea></label>` +
      (t
        ? '<div class="pair">' +
          [
            ["Strategy", "strategy"],
            ["Emotion", "emotion"],
            ["Mistake", "mistake"],
            ["Discipline", "discipline"],
          ]
            .map(([l, k]) => field(l, k, j[k]))
            .join("") +
          '</div><label>Trade rating<select name="rating"><option value="">Unrated</option>' +
          [1, 2, 3, 4, 5]
            .map(
              (n) =>
                "<option " +
                (j.rating == n ? "selected" : "") +
                ' value="' +
                n +
                '">' +
                "★".repeat(n) +
                "</option>",
            )
            .join("") +
          "</select></label>" +
          field("Lesson learned", "lesson", j.lesson) +
          '<label class="check"><input type="checkbox" name="reviewed" ' +
          (j.reviewed ? "checked" : "") +
          "> Mark as reviewed</label>"
        : "") +
      '<label>Chart screenshots<input type="file" accept="image/png,image/jpeg,image/webp" id="images" multiple></label><div class="photos">' +
      [...photos].map(picture).join("") +
      "</div>",
    "Save journal",
    async (values) => {
      const files = [...$("#images").files];
      if (files.reduce((n, f) => n + f.size, 0) > 17000000)
        throw Error("Select up to 17 MB at a time.");
      const images = await Promise.all(
        files.map(
          (file) =>
            new Promise((resolve, reject) => {
              let r = new FileReader();
              r.onload = () => resolve(r.result);
              r.onerror = () => reject(Error("Unable to read image"));
              r.readAsDataURL(file);
            }),
        ),
      );
      const details = {
        ...values,
        reviewed: !!values.reviewed,
        photos: [...photos],
      };
      db.notes[id] = await post("note", { id, details, images });
      if (tab === "Journal" && !t) {
        [noteOwner, journalDate] = id.split(":");
        if (journalDate < start || journalDate > end) {
          start = month(journalDate);
          end = shift(month(journalDate, 1), -1);
          focus = journalDate;
        }
        journalFilter = "All days";
        reading = true;
      }
      dialog.close();
      render();
      toast("Journal saved");
    },
  );
  dialog.classList.add("journal-form");
  dialog.querySelectorAll(".photo button").forEach(
    (b) =>
      (b.onclick = () => {
        photos.delete(b.dataset.act.split(":")[1]);
        b.parentNode.remove();
      }),
  );
}
function dates(s, e) {
  if (!s || !e || s > e) throw Error("Choose a valid date range");
  reading = false;
  journalDate = noteOwner = "";
  start = s;
  end = e;
  focus = e;
  dialog.close();
  limit = 75;
  render();
}
function settings() {
  const options = [
    "UTC",
    "NY+7",
    ...Intl.supportedValuesOf("timeZone"),
    ...Array.from(
      { length: 27 },
      (_, i) => "UTC" + (i >= 12 ? "+" : "") + (i - 12),
    ),
  ];
  function zones(label, key, value, broker = false) {
    return (
      "<label>" +
      esc(label) +
      '<select name="' +
      key +
      '">' +
      [...new Set([value, ...options])]
        .filter((z) => broker || z !== "NY+7")
        .map(
          (z) =>
            '<option value="' +
            esc(z) +
            '">' +
            esc(z === "NY+7" ? "New York + 7 hours (UTC+2 / +3)" : z) +
            "</option>",
        )
        .join("") +
      "</select></label>"
    );
  }
  modal(
    "Settings",
    appearanceOptions() +
      zones("Reporting time zone", "zone", zone) +
      "<p>Changing this setting regroups closes across all accounts. Daily reflections stay on their original calendar dates.</p>" +
      (db.sample
        ? btn("reset", "Reset demo")
        : db.accounts
            .map((a) =>
              zones(a.name + " · MT5 server clock", a.id, a.clock, true),
            )
            .join("") +
          "<p>Confirm your broker’s clock against MT5 history. The initial assumption is seven hours ahead of New York. The journal stays on this Mac.</p>" +
          btn("connection", "MT5 connection") +
          btn(
            sample ? "exit" : "demo",
            sample ? "Exit demo" : "Explore sample data",
          )),
    "Save settings",
    async ({ zone, ...clocks }) => {
      initialize(await post("settings", { zone, clocks }));
      dialog.close();
      render();
    },
  );
  refreshAppearance();
}
function accountMenu() {
  function choice(id, name, info = "") {
    const chosen = !sample && selected === id;
    return btn(
      "switch:" + id,
      `<span><b>${esc(name)}</b>${info}</span>${chosen ? icon("Check", 18) : ""}`,
      "choice " + (chosen ? "chosen" : ""),
    );
  }
  modal(
    "View accounts",
    "<p>Choose what to display here. MT5 Desktop controls which account syncs.</p>" +
      choice(
        "all",
        "All accounts",
        "<small>Separate totals for each currency</small>",
      ) +
      db.accounts
        .map((a) =>
          choice(
            a.id,
            a.name,
            `<strong>${esc(formatBalance(a.balance, a.currency, a.precision))}</strong><small>${a.id === active ? '<i class="dot on"></i> MT5 active · ' : ""}Last sync ${stamp(a.synced)}</small>`,
          ),
        )
        .join("") +
      (!sample ? btn("verify", "Verify account switching", "wide") : "") +
      btn("connection", "MT5 connection") +
      btn("demo", "Demo account"),
  );
}
let switchCheck = null;
function updateSwitchPanel() {
  const panel = $("#switch-check");
  if (!panel || !switchCheck) return;
  const { phase, first, second, message } = switchCheck;
  const failed = phase === "error",
    finished = phase === "complete";
  const steps = [
    ["Original account", first],
    ["Second account", second],
    ["Return to original", finished ? first : null],
  ];
  const help = {
    initial:
      "Keep the original account connected in MT5 Desktop while Tradefold reads its history.",
    second:
      "Switch to another account in MT5 Desktop. Keep this window and the connector open. Wait here until the second login appears.",
    return:
      "Switch back to the original account in MT5 Desktop. Tradefold will check both saved histories and journal entries.",
    complete:
      first?.count === 0 || second?.count === 0
        ? "Both logins were detected and the original account is active again. At least one history was empty, so trade separation could only be checked for available records."
        : "Both accounts retained their saved histories and journal entries. No duplicate or misassigned close IDs were found.",
    error: message,
  };
  panel.innerHTML = `<div class="switch-steps">${steps.map(([label, a], i) => `<div><span class="avatar">${a ? icon("Check") : i + 1}</span><div><b>${label}</b><p>${a ? esc(a.name) + " · " + a.count + (a.count === 1 ? " close" : " closes") : "Waiting for sync"}</p></div></div>`).join("")}</div>
 <p class="${failed ? "error" : finished ? "green" : ""}">${esc(help[phase])}</p>
 ${finished || failed ? btn("verify", "Run again", "wide") : `<small>${busy ? "Checking MT5…" : active ? "Checking automatically every 45 seconds." : "Waiting for Desktop. Check the connection and the TradefoldSync chart."}</small>${btn("checkNow", "Check now", "primary wide")}`}`;
  const button = panel.querySelector('[data-act="checkNow"]');
  if (button) button.disabled = busy;
}
function beginSwitchCheck() {
  switchCheck = { phase: "initial" };
  modal(
    "Verify account switching",
    '<div id="switch-check" aria-live="polite"></div><p>Use saved logins in Desktop. No test order is needed. Avoid editing notes during this check.</p>',
  );
  updateSwitchPanel();
  sync();
}
dialog.addEventListener("close", () => {
  switchCheck = null;
});

let busy = false;
async function sync() {
  if (busy || sample) return;
  busy = true;
  updateSwitchPanel();
  try {
    let r = await post("sync");
    active = r.active;
    status = "Connected";
    if (
      r.version !== db.version ||
      (switchCheck && !["complete", "error"].includes(switchCheck.phase))
    ) {
      const fresh = await fetch("/api/state").then((r) => r.json());
      if (switchCheck) switchCheck = advance(switchCheck, fresh, r.active);
      initialize(fresh);
      if (!dialog.open) {
        const input = $("#query");
        const selection =
          input && document.activeElement === input
            ? [input.selectionStart, input.selectionEnd]
            : null;
        render();
        if (selection && $("#query")) {
          $("#query").focus({ preventScroll: true });
          $("#query").setSelectionRange(...selection);
        }
      } else dialog.addEventListener("close", render, { once: true });
    } else {
      const a = db.accounts.find((a) => a.id === active);
      if (a) a.synced = r.synced;
    }
  } catch (e) {
    active = "";
    status = "Waiting for MT5";
  } finally {
    busy = false;
    updateSwitchPanel();
    if ($(".sync")) $(".sync").outerHTML = connection();
    if ($(".balance-info")) {
      const list =
        selected === "all"
          ? db.accounts
          : db.accounts.filter((a) => a.id === selected);
      $(".balance-info").outerHTML = balancePanel(list);
    }
  }
}
document.addEventListener("click", (e) => {
  let action = e.target.closest("[data-act]")?.dataset.act;
  if (!action) return;
  let [k, ...args] = action.split(":"),
    v = args.join(":");
  switch (k) {
    case "close":
      dialog.close();
      break;
    case "share": {
      const selection = {
        events: range(),
        start,
        end,
        sample,
        currency,
        precision,
        warning: viewed().some((a) => a.currency === currency && a.missing),
      };
      import("./share.js")
        .then(({ designer }) => {
          if (!dialog.open)
            designer({ dialog, modal, btn, icon, ...selection });
        })
        .catch(() =>
          modal(
            "Card unavailable",
            "<p>Reload the dashboard to load the card designer.</p>",
          ),
        );
      return;
    }
    case "journal-filter":
      journalFilter = v;
      journalDate = noteOwner = "";
      reading = false;
      limit = 75;
      render();
      $(".day-list").scrollTop = 0;
      return;
    case "journal-day":
      journalDate = v;
      noteOwner = "";
      reading = true;
      break;
    case "journal-back":
      reading = false;
      break;
    case "new-reflection": {
      const owners = journalOwners();
      return modal(
        "New reflection",
        field("Date", "date", today, "date") +
          (owners.size > 1
            ? '<label>Reflection for<select name="owner">' +
              [...owners]
                .map(
                  ([k, n]) =>
                    '<option value="' +
                    esc(k) +
                    '" ' +
                    (k === selected ? "selected" : "") +
                    ">" +
                    esc(n) +
                    "</option>",
                )
                .join("") +
              "</select></label>"
            : ""),
        "Continue",
        ({ date, owner }) => {
          if (!date) throw Error("Choose a date");
          openEntry(owner ? owner + ":" + date : dailyKey(date));
        },
      );
    }
    case "tab":
      reading = false;
      tab = v;
      window.scrollTo(0, 0);
      limit = 75;
      break;
    case "drill":
      drillLimit = 75;
      return drillDown(+v);
    case "drillMore":
      drillLimit += 75;
      return drillDown(+v, true);
    case "tradeMode":
      filters.mode = v;
      limit = 75;
      break;
    case "clearFilters":
      filters = { ...defaults, mode: filters.mode };
      limit = 75;
      break;
    case "unreviewed":
      filters = { ...defaults, review: "Unreviewed" };
      limit = 75;
      tab = "Trades";
      break;
    case "more":
      limit += 75;
      break;
    case "mode":
      mode = v;
      break;
    case "analysis":
      analysisView = v;
      break;
    case "sessions":
      split = v === "Split overlaps";
      break;
    case "streaks":
      byDay = v === "Days";
      break;
    case "rules":
      return configureEvaluation();
    case "report":
      report = v;
      break;
    case "view":
      view = v;
      break;
    case "today":
      focus = today;
      view = "Month";
      break;
    case "year":
      focus = v;
      view = "Year";
      break;
    case "month":
      focus = v;
      view = "Month";
      break;
    case "prev":
    case "next": {
      let n = k === "prev" ? -1 : 1;
      focus =
        view === "Day"
          ? shift(focus, n)
          : view === "Week"
            ? shift(focus, n * 7)
            : month(focus, n * (view === "Year" ? 12 : 1));
      break;
    }
    case "day":
      const trades = visible.filter((t) => t.date === v);
      const net = stats(trades).total;
      return modal(
        fmt(v, { dateStyle: "full" }),
        '<div class="row day-total"><span>Net P&L · ' +
          esc(currency) +
          '</span><strong class="' +
          sign(net) +
          '">' +
          money(net) +
          "</strong></div>" +
          dayPanel(v),
      );
    case "note":
      return openEntry(v);
    case "trade": {
      let t = visible.find((t) => t.id === v);
      if (t) return openEntry(t.group, t);
      return;
    }
    case "theme":
      return window.setAppearance(
        document.documentElement.dataset.theme === "dark" ? "light" : "dark",
      );
    case "appearance":
      return window.setAppearance(v);
    case "reset":
      if (!db.sample) return;
      return modal(
        "Reset demo?",
        "<p>Delete the demo notes, screenshots and settings in this copy and generate fresh sample trades? This cannot be undone.</p>",
        "Reset demo",
        async () => {
          await post("reset");
          location.reload();
        },
      );
    case "settings":
      return settings();
    case "accounts":
      return accountMenu();
    case "unit":
      reading = false;
      journalDate = noteOwner = "";
      limit = 75;
      currency = v;
      break;
    case "demo":
    case "exit":
    case "switch":
      reading = false;
      journalDate = noteOwner = "";
      sample = k === "demo";
      selected = v || "all";
      limit = 75;
      filters = { ...defaults };
      dialog.close();
      if (!sample && !active) sync();
      break;
    case "verify":
      return beginSwitchCheck();
    case "checkNow":
      return sync();
    case "connection":
      return modal(
        "MT5 Desktop",
        `<p>${esc(status)} · Automatic checks every 45 seconds while open.</p><p>1. With Desktop closed, open Start MT5 Sync.command on this Mac. Keep the TradefoldSync chart open. The connector only reads history.</p><p>2. If you started Desktop normally instead, use Navigator → Services → Tradefold. Use only one connector. Leave Algo Trading off.</p><p>3. Leave Desktop connected, preferably with your investor login. The journal follows the active Desktop account. Confirm the server clock in Settings.</p>` +
          db.accounts
            .map(
              (a) =>
                "<p>" +
                esc(a.name) +
                " · Last sync " +
                stamp(a.synced) +
                "</p>",
            )
            .join("") +
          (!sample ? btn("verify", "Verify account switching", "wide") : "") +
          btn("retry", "Check now", "primary"),
      );
    case "retry":
      dialog.close();
      sample = false;
      render();
      return sync();
    case "jump":
      return modal(
        "Jump to date",
        field("Date", "focus", focus, "date"),
        "Show period",
        (r) => {
          if (!r.focus) throw Error("Choose a date");
          focus = r.focus;
          dialog.close();
          render();
        },
      );
    case "dates":
      return modal(
        "Date range",
        '<div class="tools presets">' +
          [7, 30, 90].map((n) => btn("days:" + n, n + " days")).join("") +
          btn("days:all", "All time") +
          "</div>" +
          field("From", "start", start, "date") +
          field("To", "end", end, "date"),
        "Apply range",
        (r) => dates(r.start, r.end),
      );
    case "days":
      return dates(
        v === "all"
          ? [
              ...accounts.map((a) => a.events[0]?.date || today),
              ...Object.keys(db.notes)
                .filter((k) => k.includes(":"))
                .map((k) => k.split(":")[1]),
              today,
            ].sort()[0]
          : shift(today, 1 - v),
        today,
      );
    default:
      return;
  }

  render();
});
async function boot() {
  try {
    initialize(await fetch("/api/state").then((r) => r.json()));
    const last =
      db.sample?.trades.at(-1)?.date ||
      db.accounts
        .map((a) => a.events.at(-1)?.date)
        .filter(Boolean)
        .sort()
        .at(-1);
    if (db.sample && last) {
      // Early in a month show the last populated month instead of a mostly blank grid.
      focus = Number(last.slice(-2)) < 8 ? shift(month(last), -1) : last;
    } else if (last && last < month(today)) focus = last;
    render();
    scheduleSupport({
      dialog,
      post,
      modal,
      icon,
      btn,
      shared: db.supportSchedule,
    });
    // Refresh daily room at the configured reset even when no new trades arrive.
    setInterval(() => {
      if (tab === "Prop firm" && !dialog.open && !document.hidden) render();
    }, 60000);
    if (db.sample) return;
    sync();
    setInterval(sync, 45000);
  } catch (e) {
    console.error(e);
    $("main").textContent =
      "Cannot open the local journal. Start Tradefold and reload.";
  }
}
boot();
