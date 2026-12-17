import assert from "node:assert/strict";
import { capture, clusters, recordResult, remedyRequest } from "./notebook.mjs";
import { routes, cost, reserve, backupModel } from "./routes.mjs";
const issue = {
  area: "논리",
  pattern: "사례와 근거 불일치",
  original: "It saves money because it is fast.",
  corrected: "It saves money because bus fares are lower.",
};
const a = capture(
  "logic",
  { steps: [{ answer: issue.original }] },
  { findings: [issue, issue] },
  10,
);
const b = capture(
  "speech",
  { answer: "Buses are cheap since I can read." },
  { findings: [{ ...issue, pattern: "사례와 근거  불일치" }] },
  20,
);
const state = {
  notebook: [a, b, a],
  writing: {
    history: [
      {
        kind: "writing",
        answer: "A",
        result: {
          errors: [
            { category: "동사", original: "a" },
            { category: "동사", original: "b" },
          ],
        },
      },
      {
        kind: "sentence",
        source: "문자열 비교",
        answer: "A",
        errors: [{ category: "기타" }],
      },
    ],
  },
};
const separate = clusters(state);
assert.equal(separate.filter((x) => x.skill === "speaking").length, 1);
const [g0, old] = separate.filter((x) => x.skill === "writing");
let g = g0;
assert.equal(g.count, 1);
assert.equal(g.rows.length, 1);
assert.equal(old.count, 1);
assert.equal(old.rows.length, 2);
g.practice = {
  task: { format: "빈칸", material: "new" },
  responses: ["answer"],
};
state.training = { [g.key]: recordResult(g, { pass: true }, 30) };
g = clusters(state).find((x) => x.key === g.key);
assert.equal(g.due, 86400030);
assert.equal(remedyRequest(g).previous[0].format, "빈칸");
state.notebook.push(
  capture("writing", { answer: "New error" }, { findings: [issue] }, 40),
);
g = clusters(state)[0];
assert.equal(g.streak, 0);
assert.equal(g.due, 0);
assert.equal(recordResult(g, { pass: false }, 45).misses, 1);
for (const [action, [model, max]] of Object.entries(routes)) {
  for (const m of [model, backupModel(model)])
    assert(reserve(action, 1000) >= cost(m, 1000, max));
}
assert.equal(cost("gpt-6.2-sol", 1000, 1000), 12000);
console.log(
  "Notebook frequency, relapse, legacy history and cost checks passed",
);
