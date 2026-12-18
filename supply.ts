import { state, save, ask, flush, budget } from "./sync";
import { deficits, kinds, oralPool, writingPool, ears } from "./inventory";
import { bank, additional, valid } from "./readbank.mjs";
import { kday } from "./studytime.mjs";
import { clip, clips, say } from "./sound";
const words = (s) => s.trim().split(/\s+/).length;
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
const unique = (a) =>
  a.every((s) => s.trim()) && new Set(a.map(norm)).size === a.length;
export function check(action, k, x) {
  const choice = (q) =>
    q.options.length === 4 &&
    unique(q.options) &&
    Number.isInteger(q.key) &&
    q.key >= 0 &&
    q.key < 4 &&
    q.why.trim();
  switch (action) {
    case "readingTask":
      return valid(x) && (k === 0 || x.questions.every(choice));
    case "writingTask":
      return (
        unique(x.points) &&
        words(x.prompt) >= 45 &&
        words(x.sample) >= 85 &&
        (k === "email"
          ? x.recipient.trim() && x.subject.trim() && x.points.length === 3
          : x.points.length === 2)
      );
    case "buildTask":
      return (
        x.tasks.length &&
        unique(x.tasks.map((t) => t.prompt)) &&
        x.tasks.every(
          (t) => t.parts.length >= 3 && unique([...t.parts, t.extra]),
        )
      );
    case "speakingSet":
      return (
        x.repeat.length === 7 &&
        x.interview.length === 4 &&
        unique([...x.repeat, ...x.interview]) &&
        x.repeat.every((t) => words(t) <= 26)
      );
    case "listeningTask":
      return (
        x.questions.length === [1, 3, 2, 4][kinds.indexOf(k)] &&
        x.lines.length >= { 응답: 1, 대화: 6, 공지: 2, 강의: 3 }[k] &&
        x.lines.every(
          (l) =>
            l.text.trim() &&
            [
              "chat",
              "worried",
              "relieved",
              "request",
              "notice",
              "lecture",
            ].includes(l.tone),
        ) &&
        x.questions.every(
          (q) =>
            choice(q) &&
            words(q.focus) >= 2 &&
            x.lines[q.line]?.text.includes(q.focus),
        )
      );
    case "transferTask":
      return choice(x) && words(x.text) > 5;
  }
}
export function similar(a, b) {
  const shingles = (t) => {
    const words = norm(t).split(/ +/);
    return new Set(
      words.slice(2).map((_, i) => words.slice(i, i + 3).join(" ")),
    );
  };
  const x = shingles(a),
    y = shingles(b);
  if (!x.size || !y.size) return norm(a) === norm(b);
  return [...x].filter((w) => y.has(w)).length / Math.max(x.size, y.size) > 0.7;
}
function known(a) {
  if (a === "readingTask")
    return [...bank.flat(), ...additional, ...(state.readExtra || [])].map(
      (p) => p.title + " " + p.text.slice(0, 65),
    );
  if (a === "listeningTask")
    return Object.values<string>(ears(state).scripts).map((s) =>
      s.slice(0, 85),
    );
  if (a === "speakingSet") return oralPool(state, true).map((x) => x.topic);
  const w = writingPool(state, true);
  return a === "buildTask"
    ? w.tasks.map((t) => t[0])
    : [...w.email, ...w.discussion].map((q) => q.title);
}
function append(key, ...values) {
  save(key, [...(state[key] || []), ...values]);
}
function publish(x) {
  if (x.category) append("listenExtra", x);
  else append("speakingSets", x);
  save(
    "staging",
    state.staging.filter((y) => y.id !== x.id),
  );
}
export async function create({ action, kind, count }) {
  const previous = known(action),
    avoid = previous.slice(-55);
  const { result: v } = await ask(action, {
    kind,
    type: kind,
    category: kind,
    count: Math.min(5, count),
    avoid,
    ...(action === "speakingSet" ? { previous: avoid } : {}),
  });
  const x = action === "readingTask" ? { ...v, kind } : v;
  if (!check(action, kind, x)) return false;
  const exclude = new Set(previous.map(norm));
  if (
    (x.tasks?.map((t) => t.prompt) || [x.topic || x.title]).some((t) =>
      exclude.has(norm(t)),
    )
  )
    return false;
  if (
    action === "readingTask" &&
    [...bank.flat(), ...additional, ...(state.readExtra || [])].some(
      (p) =>
        similar(p.text, x.text) ||
        (kind === 2 && norm(p.title) === norm(x.title)),
    )
  )
    return false;
  if (
    action === "listeningTask" &&
    Object.values<string>(ears(state).scripts).some((s) =>
      similar(s.replaceAll("|", " "), x.lines.map((l) => l.text).join(" ")),
    )
  )
    return false;
  if (action === "writingTask") {
    const w = writingPool(state, true);
    if ([...w.email, ...w.discussion].some((q) => similar(q.prompt, x.prompt)))
      return false;
  }
  if (
    action === "speakingSet" &&
    oralPool(state, true).some((s) =>
      similar(
        [...s.repeat, ...s.interview].join(" "),
        [...x.repeat, ...x.interview].join(" "),
      ),
    )
  )
    return false;
  const { result } = await ask("auditTask", { kind, item: x, avoid });
  if (!result.pass || result.issues.length) return false;
  const id = kind + ":" + crypto.randomUUID();
  if (action === "readingTask") append("readExtra", x);
  else if (action === "writingTask")
    append("writeExtra", { ...x, id, type: kind });
  else if (action === "buildTask")
    append(
      "buildExtra",
      ...x.tasks.map((t) => [
        t.prompt,
        t.lead,
        t.parts.join("|"),
        t.end,
        t.extra,
        t.why,
      ]),
    );
  else
    append("staging", {
      ...x,
      id,
      seed: Math.floor(Math.random() * 6),
      category: action === "listeningTask" ? kind : null,
      progress: 0,
    });
  return true;
}
export async function step(blocked) {
  const jobs = deficits(state),
    pending = state.staging || [];
  const job = jobs.find(
    (j) =>
      !blocked.has(j.kind) &&
      !pending.some((x) => (x.category || "oral") === j.kind),
  );
  const x = pending.find((x) => !blocked.has(x.category || "oral"));
  if (
    x &&
    (!job ||
      (jobs.find((j) => j.kind === (x.category || "oral"))?.ratio ?? 0) <=
        job.ratio)
  ) {
    const specs = x.category
      ? clips(x.id)
      : [
          ...x.repeat.map((t) => say(t, "repeat")),
          ...x.interview.map((t) => say(t, "interview")),
        ];
    try {
      await clip(specs[x.progress]);
    } catch (e) {
      if (/일치/.test(e.message)) {
        save(
          "staging",
          pending.filter((y) => y.id !== x.id),
        );
        blocked.add(x.category || "oral");
        return true;
      }
      if (!/한도|예산|60회/.test(e.message)) {
        blocked.add(x.category || "oral");
        return true;
      }
      throw e;
    }
    if (x.progress + 1 === specs.length) publish(x);
    else
      save(
        "staging",
        pending.map((y) =>
          y.id === x.id ? { ...y, progress: y.progress + 1 } : y,
        ),
      );
    return true;
  }
  if (job) {
    try {
      if (!(await create(job))) blocked.add(job.kind);
    } catch (e) {
      if (/한도|예산|60회/.test(e.message)) throw e;
      blocked.add(job.kind);
    }
    return true;
  }
  if (jobs.length || pending.length || budget?.daily > 550000) return false;
  const id = [15, 16, 17, 18, ...Array.from({ length: 26 }, (_, i) => i)].find(
    (i) => !state.upgrades?.includes(i),
  );
  if (id == null) return false;
  for (const spec of clips(id)) await clip(spec);
  append("upgrades", id);
  return true;
}
let running = false;
export function supply() {
  let timer;
  async function work() {
    if (
      running ||
      !navigator.onLine ||
      document.hidden ||
      state.supplyStatus?.retry > Date.now()
    )
      return;
    running = true;
    const blocked = new Set();
    try {
      for (let i = 0; i < 50 && !document.hidden; i++) {
        if (window.examRunning || window.readingRunning) break;
        const day = kday(Date.now()),
          n = state.autoCalls?.day === day ? state.autoCalls.n : 0;
        if (n >= 42) break;
        if (
          !deficits(state).length &&
          !state.staging?.length &&
          state.upgrades?.length >= 26
        )
          break;
        save("autoCalls", { day, n: n + (state.staging?.length ? 1 : 2) });
        if (!(await step(blocked))) break;
        await flush();
      }
      save("supplyStatus", {
        message: blocked.size ? "품질 검사 미통과 · 다음 점검 때 재시도" : "",
      });
    } catch (e) {
      save("supplyStatus", { message: e.message, retry: Date.now() + 900000 });
    } finally {
      running = false;
    }
  }
  const launch = () =>
    navigator.locks
      ? navigator.locks.request(
          "studio-stock",
          { ifAvailable: true },
          (lock) => lock && work(),
        )
      : work();
  const queue = () => {
    clearTimeout(timer);
    timer = setTimeout(launch, 1800);
  };
  queue();
  const interval = setInterval(queue, 900000);
  document.addEventListener("visibilitychange", queue);
  window.addEventListener("inventory", queue);
  window.addEventListener("online", queue);
  return () => {
    clearTimeout(timer);
    clearInterval(interval);
    document.removeEventListener("visibilitychange", queue);
    window.removeEventListener("inventory", queue);
    window.removeEventListener("online", queue);
  };
}
