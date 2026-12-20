import { items } from "./readbank.mjs";
const keys = [
  "readingHistory",
  "listenHistory",
  "writeExams",
  "writing",
  "oralHistory",
  "speaking",
  "practiceLogs",
  "earReviews",
  "marks",
];
export function localDay(t) {
  return new Date(+new Date(t) + 32400000).toISOString().slice(0, 10);
}
export function events(state, key) {
  const result = {};
  const add = (id, time, subject, count) => {
    const t = typeof time === "string" ? Date.parse(time) : time;
    if (Number.isFinite(t) && count) result[id] = [t, subject, count];
  };
  const wants = (k) => !key || key === k;
  if (wants("marks"))
    for (const [id, m] of Object.entries(state.marks || {}))
      for (const r of m.runs || [])
        if (r.daily) add("daily:" + id + ":" + r.at, r.at, r.area, 1);
  if (wants("readingHistory"))
    for (const r of state.readingHistory || []) {
      let n = 0;
      r.ps.forEach((p, j) =>
        items(p).forEach((q, i) => {
          const v = r.answers[j + "-" + i];
          if (p.kind === 0 ? v?.length === q.tail.length : Number.isInteger(v))
            n++;
        }),
      );
      add("r" + r.at, r.at, 0, n);
    }
  if (wants("listenHistory"))
    for (const r of state.listenHistory || [])
      add("l" + r.at, r.at, 1, r.answers.filter(Number.isInteger).length);
  if (wants("writeExams"))
    for (const r of state.writeExams || []) {
      const n =
        r.sentences.filter((s) => s.chosen.length === s.options.length - 1)
          .length + r.text.filter((t) => t?.trim()).length;
      add("w" + r.id, r.at, 2, n);
    }
  if (wants("writing"))
    for (const r of state.writing?.history || []) {
      if (!r.examId && r.answer?.trim())
        add(
          "a" + (r.time || r.date) + (r.questionId || r.id || r.title),
          r.time || r.date,
          2,
          1,
        );
    }
  if (wants("oralHistory"))
    for (const r of state.oralHistory || [])
      r.rows.forEach((x, i) => {
        if (x.seconds > 0 || x.grade)
          add("s" + r.id + "-" + i, x.recordedAt || +r.id, 3, 1);
      });
  if (wants("speaking"))
    for (const [i, rec] of Object.entries(state.speaking?.records || {}))
      for (const h of rec.history || []) add("o" + i + h.date, h.date, 3, 1);
  if (wants("practiceLogs"))
    for (const r of state.practiceLogs || []) add("p" + r.at, r.at, 2, 1);
  if (wants("earReviews"))
    for (const [key, logs] of Object.entries(state.earReviews || {}))
      for (const log of logs) {
        add("ear" + key + log.at, log.at, 1, 1);
        if (log.transfer != null)
          add("transfer" + key + log.at, log.finishedAt || log.at, 1, 1);
      }
  return result;
}
// Keep compact counts even when the detail view rotates out old sessions.
export function record(state, key, next) {
  if (!keys.includes(key)) return;
  const ledger = (state.activity ||= {});
  Object.assign(ledger, events(state, key), events({ [key]: next }, key));
}
export function days(state) {
  const byDate = {};
  for (const [at, i, count] of Object.values({
    ...state.activity,
    ...events(state),
  })) {
    const day = localDay(at);
    const totals = (byDate[day] ||= [0, 0, 0, 0]);
    totals[i] += count;
  }
  return byDate;
}
export function range(end, length = 7) {
  return Array.from({ length }, (_, i) => {
    const d = new Date(end);
    d.setDate(d.getDate() + i - length + 1);
    return localDay(d);
  });
}
