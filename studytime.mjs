export const areas = {
  reading: 1,
  readingNotes: 1,
  listening: 2,
  listeningNotes: 2,
  study: 3,
  exam: 3,
  history: 3,
  drill: 3,
  library: 3,
  review: 3,
  speaking: 4,
  oralNotes: 4,
};
export function accepted({ from, to, last, visible, media, waiting, area }) {
  if (!area || !visible || waiting || to - from > 5000) return 0;
  return Math.max(0, Math.min(to, media ? to : last + 180000) - from);
}
export function putSeconds(map, start, end, area) {
  for (let s = Math.floor(start / 1000); s < Math.floor(end / 1000); s++) {
    const m = Math.floor(s / 60),
      i = s % 60,
      slots = map[m] || "0".repeat(60);
    if (slots[i] === "0")
      map[m] = slots.slice(0, i) + area + slots.slice(i + 1);
  }
}
export function kday(t) {
  return new Date(t + 32400000).toISOString().slice(0, 10);
}
export function sumSlots(map, base = {}) {
  const out = structuredClone(base);
  for (const [m, str] of Object.entries(map)) {
    const a = (out[kday(+m * 60000)] ||= [0, 0, 0, 0]);
    for (const v of str) if (+v) a[+v - 1]++;
  }
  return out;
}
export function duration(s) {
  if (!s) return "0분";
  if (s < 60) return Math.floor(s) + "초";
  return (
    (s >= 3600 ? Math.floor(s / 3600) + "시간 " : "") +
    Math.floor((s % 3600) / 60) +
    "분"
  );
}
let last = 0,
  from = 0,
  area = 0,
  media = 0,
  waiting = 0,
  visible = false,
  started = false,
  client = null,
  storage = "",
  pending = {},
  totals = {},
  inflight = false,
  revision = 0;
const handlers = new Set(),
  session = [0, 0, 0, 0];
export const subscribe = (fn) => {
  handlers.add(fn);
  return () => handlers.delete(fn);
};
export const version = () => revision;
function update() {
  revision++;
  handlers.forEach((fn) => fn());
}
function sample() {
  const to = Date.now();
  const ms = accepted({ from, to, last, area, waiting, visible, media });
  if (ms) {
    putSeconds(pending, from, from + ms, area);
    session[area - 1] += ms;
  }
  from = to;
}
export function counter(i) {
  sample();
  return Math.floor(session[i] / 1000);
}
export const studyDays = () => sumSlots(pending, totals);
function activity() {
  sample();
  last = from;
}
export function changeArea(page) {
  sample();
  area = areas[page] || 0;
  last = 0;
  if (area) activity();
  else flushTime(true);
}
export function during(kind) {
  sample();
  if (kind === "media") media++;
  else waiting++;
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    sample();
    if (kind === "media") media--;
    else waiting--;
    last = from;
  };
}
export function clearClock() {
  storage = "";
  client = null;
  pending = {};
}
function cache() {
  if (storage)
    try {
      localStorage.setItem(storage, JSON.stringify(pending));
      return true;
    } catch {}
  return false;
}
export async function flushTime(force = false) {
  sample();
  cache();
  if (
    !client ||
    inflight ||
    !navigator.onLine ||
    (!force && !Object.keys(pending).length)
  )
    return;
  inflight = true;
  try {
    const batch = Object.entries(pending)
      .map(([m, s]) => [+m, s])
      .slice(0, 300);
    const { data, error } = await client.rpc("toefl_clock", { batch });
    if (!client || error || !data) return;
    totals = Object.fromEntries(
      data.map((x) => [x.day_key, x.seconds_by_area]),
    );
    for (const [m, s] of batch) {
      const rest = [...pending[m]]
        .map((v, i) => (s[i] === v ? "0" : v))
        .join("");
      if (/[1-4]/.test(rest)) pending[m] = rest;
      else delete pending[m];
    }
    cache();
    update();
  } finally {
    inflight = false;
  }
}
export function bindInteraction(doc) {
  const listeners = [
    "pointerdown",
    "keydown",
    "input",
    "scroll",
    "touchstart",
    "wheel",
  ];
  listeners.forEach((t) =>
    doc.addEventListener(t, activity, { passive: true, capture: true }),
  );
  const active = new WeakMap();
  doc.addEventListener(
    "playing",
    (e) => {
      if (!active.has(e.target)) active.set(e.target, during("media"));
    },
    true,
  );
  for (const t of ["pause", "ended", "error"])
    doc.addEventListener(
      t,
      (e) => {
        active.get(e.target)?.();
        active.delete(e.target);
      },
      true,
    );
}
export function initTime(db, user) {
  if (started) return;
  started = true;
  client = user ? db : null;
  if (user) {
    const prefix = "studio-clock:" + user + ":";
    let id = crypto.randomUUID();

    storage = prefix + id;
    for (const k of Object.keys(localStorage).filter((k) =>
      k.startsWith(prefix),
    )) {
      try {
        const data = JSON.parse(localStorage.getItem(k) || "{}");
        for (const [m, slots] of Object.entries(data)) {
          const prev = pending[m] || "0".repeat(60);
          pending[m] = [...slots]
            .map((v, i) => (prev[i] === "0" ? v : prev[i]))
            .join("");
        }
      } catch {}
    }
    if (cache())
      for (const k of Object.keys(localStorage).filter(
        (k) => k.startsWith(prefix) && k !== storage,
      )) {
        try {
          const slots = JSON.parse(localStorage.getItem(k) || "{}");
          if (Object.entries(slots).every(([m, v]) => pending[m] === v))
            localStorage.removeItem(k);
        } catch {}
      }
  }
  visible = document.visibilityState === "visible" && document.hasFocus();
  bindInteraction(document);
  const focus = () => {
    sample();
    visible = document.visibilityState === "visible" && document.hasFocus();
    if (visible) activity();
    else flushTime();
  };
  document.addEventListener("visibilitychange", focus);
  window.addEventListener("focus", focus);
  window.addEventListener("blur", focus);
  window.addEventListener("pagehide", () => flushTime());
  window.addEventListener("online", () => flushTime(true));
  setInterval(sample, 1000);
  setInterval(cache, 5000);
  setInterval(() => flushTime(!area && visible), 30000);
  flushTime(true);
}
