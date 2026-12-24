import { bank, additional, items, isRight, fullSet, readingForm } from "./readbank.mjs";
import { wordPacks } from "./wordPacks.mjs";
export const order = ["Reading", "Listening", "Writing", "Speaking"];
export const notePages = [
  "readingNotes",
  "listeningNotes",
  "review",
  "oralNotes",
];
export const pages = ["reading", "listening", "study", "speaking"];
export function passageId(p) {
  let h = 2166136261;
  for (const c of p.text.toLowerCase().replace(/[^a-z0-9]/g, ""))
    h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function seenIds(state) {
  return [
    ...new Set([
      ...(state.readSeen || []),
      ...(state.readingHistory || []).flatMap((r) =>
        r.ps.filter((p) => !p.focus).map(passageId),
      ),
    ]),
  ];
}
export function available(state) {
  const seen = new Set(seenIds(state));
  const pool = [
    ...readingForm,
    ...bank.flat(),
    ...additional,
    ...(state.readExtra || []),
    ...wordPacks.slice(0, state.wordPackSize || 0),
  ].filter((p) => {
    const id = passageId(p);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const groups = [0, 1, 2].map((i) => pool.filter((p) => p.kind === i));
  function assemble(template) {
    const next = [0, 0, 0];
    const ps = template.map(({ kind }) => groups[kind][next[kind]++]);
    return ps.every(Boolean) ? ps : null;
  }
  return { pool, groups, mini: assemble(bank[0]), full: assemble(fullSet()) };
}
export function nextWordPack(state) {
  const seen = new Set([...seenIds(state), ...available(state).pool.map(passageId)]);
  let size = state.wordPackSize || 0;
  const added = [];
  while (size < wordPacks.length && added.length < 3) {
    const passage = wordPacks[size++];
    const id = passageId(passage);
    if (!seen.has(id)) added.push(passage);
    seen.add(id);
  }
  return {size, added};
}
export function snapshot(run, part, n, t) {
  const spent = [...run.spent];
  spent[part] += Math.max(0, Math.min(t, run.until || t) - run.since);
  return { ...run, spent, part, n, since: t };
}
export function resume(r, t) {
  return r
    ? {
        ...r,
        since: t,
        until: r.until ? t + Math.max(0, r.until - r.since) : 0,
      }
    : null;
}
export function practice(state) {
  const records = [[], [], [], []];
  function add(i, t, s) {
    if (Number.isFinite(t) && Number.isFinite(s))
      records[i].push({
        t,
        v: Math.round(2 + 10 * Math.min(1, Math.max(0, s))) / 2,
      });
  }
  for (const r of state.readingHistory || []) {
    if (r.mode === "집중 복습") continue;
    const qs = r.ps.flatMap((p, j) =>
      items(p).map((_, i) => isRight(p, i, r.answers[j + "-" + i])),
    );
    if (qs.length) add(0, r.at, qs.filter(Boolean).length / qs.length);
  }
  for (const r of state.listenHistory || [])
    if (!r.retry) add(1, r.at, r.correct / r.total);
  for (const r of state.practiceLogs || [])
    if (typeof r.feedback?.score === "number")
      add(2, r.at, r.feedback.score / 5);
  for (const r of state.writing?.history || [])
    if (r.kind === "writing" && typeof r.score === "number")
      add(2, Date.parse(r.time || r.date), r.score / 5);
  for (const r of state.oralHistory || []) {
    const marks = r.rows.map((x) => x.grade?.score).filter(Number.isFinite);
    if (marks.length)
      add(
        3,
        Number(r.id),
        marks.reduce((a, b) => a + b, 0) / (5 * marks.length),
      );
  }
  return records.map((g) => g.sort((a, b) => a.t - b.t));
}
export function trend(records) {
  const dates = [...new Set(records.flat().map((x) => x.t))]
    .sort((a, b) => a - b)
    .slice(-20);
  return dates.map((t) => ({
    t,
    values: records.map((g) => {
      const recent = g.filter((x) => x.t <= t).slice(-3);
      return recent.length
        ? Math.round(
            (2 * recent.reduce((a, x) => a + x.v, 0)) / recent.length,
          ) / 2
        : null;
    }),
  }));
}

export function readNotes(history) {
  const index = new Map();
  for (const r of history) {
    r.ps.forEach((p, j) =>
      items(p).forEach((q, i) => {
        const id = passageId(p) + ":" + (q.prompt ?? q.pos),
          key = j + "-" + i;
        const value = r.answers[key],
          right = isRight(p, i, value),
          flag = !!r.flags?.[key];
        if (!index.has(id))
          index.set(id, {
            r,
            p,
            j,
            q,
            i,
            value,
            right,
            flag,
            count: 0,
            misses: 0,
          });
        const item = index.get(id);
        if (!right || flag) item.count++;
        if (!right) item.misses++;
      }),
    );
  }
  return [...index.values()]
    .filter((x) => x.count)
    .map((x) => ({ ...x, solved: x.right && !x.flag }));
}
