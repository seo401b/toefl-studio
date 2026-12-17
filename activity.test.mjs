import assert from "node:assert/strict";
import { localDay, range, days, record } from "./activity.mjs";
import { bank, items } from "./readbank.mjs";
const date = new Date(2026, 0, 1, 0, 30),
  t = +date,
  key = localDay(date),
  state = {};
function change(k, v) {
  record(state, k, v);
  state[k] = structuredClone(v);
}
const first = bank[0][0];
change("readingHistory", [
  {
    ps: [first, bank[0][1]],
    answers: { "0-0": items(first)[0].tail, "0-1": "", "1-0": 0 },
    at: t,
  },
]);
change("readingHistory", []);
change("listenHistory", [{ answers: [0, 2, null], at: t }]);
const w = {
  id: t,
  at: t,
  sentences: [
    { options: [1, 2, 3], chosen: [1, 2] },
    { options: [4, 5, 6], chosen: [] },
  ],
  text: ["Answer", "  "],
};
change("writeExams", [w]);
change("writeExams", [w]);
change("writing", {
  history: [
    { examId: t, time: date.toISOString(), answer: "Answer" },
    { kind: "sentence", answer: "Ok", time: date.toISOString() },
  ],
});
change("practiceLogs", [{ at: t, answer: "Sample" }]);
change("oralHistory", [{ id: t, rows: [{ seconds: 1 }, {}] }]);
change("oralHistory", [
  { id: t, rows: [{ seconds: 1, grade: {} }, { seconds: 2 }] },
]);
assert.deepEqual(days(state)[key], [2, 2, 4, 2]);
assert.deepEqual(range(date, 2), ["2025-12-31", "2026-01-01"]);
assert.deepEqual(
  days({
    speaking: { records: { 0: { history: [{ date: date.toISOString() }] } } },
  })[key],
  [0, 0, 0, 1],
);
console.log("Daily counts, rollover, unattempted answers and regrading OK");
