import { tasks } from "./buildbank.mjs";
import { lessons } from "./lessons";
import { sets } from "./speaking.mjs";
import { listenBank, category } from "./listenbank.mjs";
import tracks from "./tracks.json";
import { available } from "./progress.mjs";
export const kinds = ["응답", "대화", "공지", "강의"],
  quota = [15, 4, 4, 3];
export function ears(state, replay = false) {
  const bank = [...listenBank],
    scripts = { ...tracks },
    used = new Set(
      replay ? [] : (state.listenHistory || []).flatMap((r) => r.ids),
    );
  const ids = new Map<any, any[]>();
  function add(t, i) {
    if (!ids.has(t)) ids.set(t, []);
    ids.get(t).push(i);
  }
  listenBank.forEach(([t], i) => t !== 26 && add(t, i));
  for (const x of state.listenExtra || []) {
    scripts[x.id] = x.lines.map((l) => l.text).join("|");
    x.questions.forEach((q, j) => {
      const id = x.id + ":" + j;
      bank[id] = [x.id, q.prompt, q.options, q.key, q.why, q.line, q.focus];
      add(x.id, id);
    });
  }
  const kind = (i) =>
    typeof bank[i][0] === "string"
      ? bank[i][0].split(":")[0]
      : category(bank[i][0]);
  const groups = kinds.map((k) =>
    [...ids.values()].filter(
      (a) => kind(a[0]) === k && !a.some((i) => used.has(i)),
    ),
  );
  function select(mode) {
    if (kinds.includes(mode))
      return groups[kinds.indexOf(mode)]
        .slice(0, mode === "응답" ? 5 : 1)
        .flat();
    const n = mode === "full" ? quota : [3, 1, 1, 1];
    return groups.some((a, i) => a.length < n[i])
      ? []
      : groups.flatMap((a, i) => a.slice(0, n[i]).flat());
  }
  return { bank, scripts, kind, groups, select };
}
export function writingPool(state, replay = false) {
  const used = new Set(
      replay ? [] : (state.writing?.history || []).map((h) => h.questionId),
    ),
    built = new Set(
      replay
        ? []
        : (state.writeExams || []).flatMap((h) =>
            h.sentences.map((s) => s.prompt),
          ),
    );
  const list = [...lessons, ...(state.writeExtra || [])].filter(
    (q) => !used.has(q.id),
  );
  return {
    tasks: [...tasks, ...(state.buildExtra || [])].filter(
      (t) => !built.has(t[0]),
    ),
    email: list.filter((q) => q.type === "email"),
    discussion: list.filter((q) => q.type === "discussion"),
  };
}
export function oralPool(state, replay = false) {
  const used = new Set(
    replay
      ? []
      : (state.oralHistory || []).flatMap((h) =>
          h.rows.filter((x) => x.seconds || x.grade).map((x) => x.question),
        ),
  );
  return [...sets, ...(state.speakingSets || [])].filter(
    (s) => ![...s.repeat, ...s.interview].some((q) => used.has(q)),
  );
}
export function deficits(state) {
  const jobs = [],
    w = writingPool(state);
  function add(action, kind, n, target) {
    if (n < target)
      jobs.push({ action, kind, count: target - n, ratio: n / target });
  }
  available(state).groups.forEach((a, i) =>
    add("readingTask", i, a.length, [4, 10, 8][i]),
  );
  ears(state).groups.forEach((a, i) =>
    add("listeningTask", kinds[i], a.length, 2 * quota[i]),
  );
  add("buildTask", "sentence", w.tasks.length, 20);
  for (const k of ["email", "discussion"])
    add("writingTask", k, w[k].length, 2);
  add("speakingSet", "oral", oralPool(state).length, 2);
  return jobs.sort((a, b) => a.ratio - b.ratio);
}
