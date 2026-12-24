import { supply as provide } from "./shared.mjs";
import assert from "node:assert/strict";
import { accepted, putSeconds, sumSlots, kday, areas } from "./studytime.mjs";
import { matches, voiceReserve } from "./expression.mjs";
import { createServer } from "vite";
const tick = { last: 0, from: 179500, to: 180500, visible: true, area: 1 };
assert.equal(accepted(tick), 500);
assert.equal(accepted({ ...tick, from: 180001 }), 0);
assert.equal(accepted({ ...tick, media: 1 }), 1000);
for (const condition of [
  { visible: false },
  { waiting: 1 },
  { area: areas.home },
  { area: areas.settings },
])
  assert.equal(accepted({ ...tick, media: 1, ...condition }), 0);
const slots = {},
  midnight = Date.parse("2026-12-17T15:00:00Z");
putSeconds(slots, midnight - 10000, midnight + 5000, 1);
putSeconds(slots, midnight, midnight + 10000, 2);
assert.deepEqual(sumSlots(slots), {
  "2026-12-17": [10, 0, 0, 0],
  "2026-12-18": [5, 5, 0, 0],
});
assert(matches("Don't forget!", "don't forget."));
assert(!matches("We didn't leave", "We did leave"));
assert(voiceReserve("It is fine.") > 0);
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: "mock-db",
      enforce: "pre",
      load(id) {
        if (id.endsWith("/db.ts")) return "export const db={}";
      },
    },
  ],
});
try {
  const { ears, writingPool, oralPool } =
    await server.ssrLoadModule("/inventory.ts");
  const { check } = await server.ssrLoadModule("/supply.ts");
  const { clips, wav } = await server.ssrLoadModule("/sound.ts");
  const { available } = await server.ssrLoadModule("/progress.mjs");
  const fresh = ears({}),
    mini = fresh.select("mini"),
    full = fresh.select("full");
  assert.equal(full.length, 47);
  for (const id of full) {
    const [track, prompt, choices, key, why, line] = fresh.bank[id];
    assert.ok(prompt && why && choices[key] && clips(track)[line]);
    assert.equal(new Set(choices).size, 4);
  }
  assert.equal(mini.length, 12);
  assert(!full.includes(3));
  const used = { listenHistory: [{ ids: mini }] };
  assert(
    ears(used)
      .select("mini")
      .every((i) => !mini.includes(i)),
  );
  assert.equal(ears(used).select("full").length, 47);
  assert.equal(new Set(full.map(id => fresh.bank[id][0])).size, 26);
  const second = ears({listenHistory:[{ids: full}]}).select("full");
  assert.equal(second.length, 47);
  assert.ok(second.every(id => !full.includes(id)));
  assert.deepEqual(ears({listenHistory:[{ids: full},{ids:second}]}).select("full"), []);
  assert.equal(ears(used, true).select("full").length, 47);
  for (let i = 15; i <= 18; i++) {
    const voices = clips(i).map((x) => x.voice);
    assert.equal(new Set(voices).size, 2);
    assert(voices.every((v, i) => v === voices[i % 2]));
  }
  const header = new DataView(await wav([new Uint8Array(24)]).arrayBuffer());
  assert.equal(header.getUint32(24, true), 24000);
  assert.equal(header.getUint32(40, true), 24);
  const w = writingPool({}),
    s = oralPool({}),
    r = available({});
  const { sentenceForm, writingForm, oralForm } = await server.ssrLoadModule("/studioProductive.mjs");
  const { readingForm, items } = await server.ssrLoadModule("/readbank.mjs");
  assert.deepEqual(w.tasks.slice(0,10), sentenceForm);
  assert.deepEqual([w.email[0],w.discussion[0]],writingForm);
  assert.deepEqual(s[0],oralForm);
  assert.equal(s[0].repeat.length,7);
  assert.equal(s[0].interview.length,4);
  assert.equal(r.full.flatMap(items).length,50);
  assert.deepEqual(new Set(r.full), new Set(readingForm));
  for (const [, , parts, , extra] of sentenceForm) {
    assert.ok(!parts.split("|").includes(extra));
  }
  for (const q of w.email) {
    assert(
      q.subject &&
        q.recipient &&
        q.points.length === 3 &&
        q.prompt.split(" ").length > 45,
    );
  }
  const depleted = {
    listenHistory: [{ ids: full }, {ids: second}],
    writing: { history: w.email.map((q) => ({ questionId: q.id })) },
    writeExams: [{ sentences: w.tasks.map((t) => ({ prompt: t[0] })) }],
    oralHistory: s.map((q) => ({
      rows: [{ seconds: 8, question: q.repeat[0] }],
    })),
    readingHistory: [{ ps: r.pool }],
  };
  assert.equal(writingPool(depleted).tasks.length, 0);
  assert.equal(oralPool(depleted).length, 0);
  const { shortage } = await server.ssrLoadModule("/demand.mjs");
  const { default: catalog } = await server.ssrLoadModule("/catalog.json");
  assert.equal(shortage(catalog, {}, "combined"), undefined);
  for (const [mode, kind, count] of [
    ["r:full", 0, 2],
    ["w:email", "email", 1],
    ["w:mini", "sentence", 3],
    ["s:full", "oral", 1],
    ["l:full", "응답", 15],
  ]) {
    const job = shortage(catalog, depleted, mode);
    assert.equal(job.kind, kind);
    assert.equal(job.count, count);
  }
  const fail = () => assert.fail("Unexpected generation");
  function fakeStore(history) {
    return {
      rpc: () => ({ data: false }),
      from(table) {
        return {
          select() {
            return this;
          },
          eq() {
            return table === "oti_pool" ? { data: [] } : this;
          },
          in() {
            return {
              data: Object.entries(history).map(([kind, payload]) => ({
                kind,
                payload,
              })),
            };
          },
        };
      },
    };
  }
  for (const mode of [
    null,
    "combined",
    "r:full",
    "l:full",
    "w:full",
    "s:full",
  ]) {
    const result = await provide(fakeStore({}), "member", mode, fail, (x) => x);
    assert.deepEqual(result.pool, []);
  }
  assert.equal(
    (await provide(fakeStore(depleted), "member", "w:email", fail, (x) => x))
      .wait,
    true,
  );
  const q = {
    prompt: "Choose the best response.",
    options: ["Why?", "No.", "I can.", "What?"],
    key: 2,
    why: "근거",
    line: 0,
    focus: "you help",
  };
  const x = {
    id: "응답:demo",
    lines: [{ text: "Can you help me?", tone: "request" }],
    questions: [q],
  };
  assert(check("listeningTask", "응답", x));
  assert.deepEqual(ears({ ...depleted, listenExtra: [x] }).select("응답"), [
    "응답:demo:0",
  ]);
  const { db } = await server.ssrLoadModule("/db.ts");
  const { state } = await server.ssrLoadModule("/sync.ts");
  const mock = {
    writingTask: {
      ...w.email[0],
      prompt: "A rehearsal is scheduled on campus this afternoon. ".repeat(8),
      title: "New campus request",
    },
    speakingSet: {
      ...s[0],
      repeat: s[0].repeat.map((_, i) => "Test cue number " + i),
      interview: s[0].interview.map(
        (_, i) => "What about question number " + i + "?",
      ),
      topic: "Travel test",
    },
    listeningTask: { ...x, title: "Help" },
    readingTask: {
      ...r.groups[1][0],
      questions: r.groups[1][0].questions.map((y) => ({ ...y })),
      text:
        "Students who volunteer at the campus radio station must attend orientation before recording their first segment. A second session has been added to accommodate students with laboratory classes. " +
        r.groups[1][0].questions.map((x) => x.quote).join(" "),
    },
    buildTask: {
      tasks: [
        {
          prompt: "Test question",
          lead: "I",
          parts: ["saw", "her", "yesterday"],
          extra: "are",
          end: ".",
          why: "과거",
        },
      ],
    },
    auditTask: { pass: true, issues: [] },
    expressive: { audio: "AQI=" },
  };
  for (const [action, k] of [
    ["readingTask", 1],
    ["writingTask", "email"],
    ["buildTask", "sentence"],
    ["listeningTask", "응답"],
    ["speakingSet", "oral"],
  ])
    assert(check(action, k, mock[action]));
  q.options[1] = q.options[0];
  assert(!check("listeningTask", "응답", x));
  console.log(
    "Time, overlap, stock, email prompts, audio, review and validation checks passed",
  );
} finally {
  await server.close();
}
