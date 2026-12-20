import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { listeningTitle, reviewSets } from "./sets.mjs";
import { bank, items } from "./readbank.mjs";
import { listenBank } from "./listenbank.mjs";
const rows = [
  { id: "a", area: 0, group: 0, at: 20 },
  { id: "b", area: 0, group: 0, done: true, at: 20 },
  { id: "c", area: 1, group: 0, at: 20, done: true, due: 25 },
];
assert.deepEqual(
  reviewSets(rows, 30).map((g) => g.all.length),
  [1, 2],
);
assert.deepEqual(
  reviewSets(rows, 21).map((g) => g.pending.length),
  [1, 0],
);
const [dated] = reviewSets([
  { id: "one", area: 1, at: 100, runs: [{ at: 200, pass: true }] },
]);
assert.equal(dated.solvedAt, 100);
assert.equal(dated.reviewedAt, 200);
assert.equal(
  listeningTitle({ track: 24, title: "강의 · Hi" }),
  "강의 · 도시의 나무와 소음",
);
assert.equal(
  listeningTitle({ track: "대화:1", title: "대화 · Hi" }, [
    { id: "대화:1", title: "새 도서관" },
  ]),
  "대화 · 새 도서관",
);
const server = await createServer({
  plugins: [
    {
      name: "mock-review",
      enforce: "pre",
      transform(src, id) {
        if (!id.endsWith("/sync.ts")) return;
        return src.replace(
          "if (!owner && !import.meta.env.SSR)",
          `if(action==="check" && data.task?.type==="discussion" && data.task.material.includes("Alex:") && data.responses[0]==="I prefer music." && !note) return {result:{pass:true,feedback:"Mock feedback",revision:"Mock revision",next:"Next"}};
    if (!owner && !import.meta.env.SSR)`,
        );
      },
    },
  ],
  server: { host: "127.0.0.1", port: 5182 },
});
await server.listen();
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  p.setDefaultTimeout(4500);
  const ps = [1, 2, 0].map((k) => bank.flat().find((x) => x.kind === k));
  const ids = listenBank
    .map((q, i) => i)
    .filter((i) => listenBank[i][0] === listenBank.at(-1)[0]);
  assert(ids.length > 1);
  for (const width of [1100, 390]) {
    await p.setViewportSize({ width, height: 820 });
    await p.goto(server.resolvedUrls.local[0] + "?preview");
    await p.waitForFunction(() => window.studio);
    await p.evaluate(
      ({ ps, ids }) => {
        const { save, go } = window.studio;
        save("readingHistory", [
          { at: Date.now() - 86400000, ps, answers: {}, flags: {} },
        ]);
        save("listenHistory", [
          { at: Date.now(), ids, answers: [], flags: {} },
        ]);
        go("readingNotes");
      },
      { ps, ids },
    );
    await p.locator(".setRow").first().waitFor();
    assert.equal(await p.locator(".setRow").count(), 3);
    assert.equal(await p.getByText(/미분류|미해결|복습 예정/).count(), 0);
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/sets" + width + ".png" });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.getByRole("button", { name: /복습 시작/ }).click();
    await p.getByText(/세트 1 \/ 3/).waitFor();
    await click("여기까지 복습하기");
    await p.locator(".setMain").filter({ hasText: ps[0].title }).click();
    for (const [i, q] of items(ps[0]).entries()) {
      await p.locator(".rdoption").nth(q.key).click();
      await click("제출");
      await click(
        i === items(ps[0]).length - 1 ? "다음 세트 →" : "다음 문제 →",
      );
    }
    await p.getByText(/세트 2 \/ 3/).waitFor();
    await click("여기까지 복습하기");
    await p.getByText(/여기까지 복습했어요/).waitFor();
    await p.getByRole("button", { name: /해결한 것.*1/ }).click();
    assert.equal(await p.locator(".setRow").count(), 1);
    await p.getByText(/최근 복습일/).waitFor();
    await p.getByRole("button", { name: /복습할 것/ }).click();
    await p.locator(".setMain").filter({ hasText: ps[2].title }).click();
    const fields = p.locator(".rdword input");
    await fields.first().waitFor();
    assert.equal(await fields.count(), 10);
    assert.equal(await p.locator("textarea").count(), 0);
    for (const [i, q] of items(ps[2]).entries()) {
      await fields
        .nth(i)
        .fill(i === 0 ? "z".repeat(q.tail.length) : q.tail.toUpperCase());
      if (i < 9)
        assert(
          await fields.nth(i + 1).evaluate((e) => e === document.activeElement),
        );
    }
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/word" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("지문 채점");
    await p.getByText("9 / 10 정답").waitFor();
    await click("여기까지 복습하기");
    await p.locator(".setMain").filter({ hasText: ps[2].title }).click();
    await fields.first().waitFor();
    assert.equal(await fields.count(), 1);
    await fields.first().fill(items(ps[2])[0].tail);
    await click("제출");
    await click("여기까지 복습하기");
    await p.evaluate(() => window.studio.go("listeningNotes"));
    await p.locator(".setMain").waitFor();
    assert(!/음원 [0-9]/.test(await p.locator(".setMain").innerText()));
    await p.locator(".setMain").click();
    await click("듣기");
    await p.locator(".rdoption").first().click();
    await click("제출");
    await click("다음 문제 →");
    await p.getByText("같은 음원 다시 듣기").waitFor();
    await click("여기까지 복습하기");
    await p.getByText(/1문항 중/).waitFor();
    await p.evaluate(() => {
      window.studio.save(
        "extraReviews",
        ["first", "second"].map((id, i) => ({
          id,
          area: 2,
          topic: "연습",
          title: id,
          prompt: id,
          key: "ok",
          at: 1 + i,
        })),
      );
      window.studio.go("review");
    });
    await p.getByRole("button", { name: /복습 시작/ }).click();
    for (const end of ["다음 세트 →", "목록으로"]) {
      await p.locator("textarea").last().fill("ok");
      await click("제출");
      await click(end);
    }
    await p.getByText("복습 완료 · 2문항 중 2문항 해결").waitFor();
    await p.evaluate(() => {
      const { save, go } = window.studio;
      const h = {
        id: 222,
        at: Date.now(),
        questions: [
          { id: 2, type: "email", recipient: "Jamie", subject: "Library" },
        ],
        text: ["You can came."],
        sentences: [
          {
            prompt: "When does the bookstore close?",
            lead: "Do you know",
            end: "?",
            chosen: ["does close"],
            options: [
              "closes",
              "does close",
              "what time",
              "on Fridays",
              "the bookstore",
            ],
            answer: "what time the bookstore closes on Fridays",
            why: "간접의문문",
          },
        ],
      };
      save("writeExams", [h]);
      save("writing", {
        history: [
          {
            kind: "writing",
            examId: 222,
            questionId: 2,
            noted: true,
            prompt: "Invite Jamie.",
            title: "Library",
            type: "email",
            points: ["Suggest a date."],
            answer: "You can came.",
          },
          {
            kind: "writing",
            noted: true,
            type: "discussion",
            prompt: "What do you prefer?",
            points: ["Alex: Music", "Lisa: Painting"],
            title: "Art",
            answer: "I prefers music.",
          },
        ],
      });
      save("notebook", [
        {
          id: "demo",
          skill: "writing",
          action: "writing",
          context: "Invite Jamie.",
          at: h.at,
          items: [
            {
              pattern: "조동사",
              original: "can came",
              corrected: "can come",
              explanation: "동사 원형",
            },
          ],
        },
        {
          id: "talk",
          action: "writing",
          skill: "writing",
          context: "What do you prefer?",
          at: h.at + 1,
          items: [
            {
              pattern: "일치",
              original: "prefers",
              corrected: "prefer",
              explanation: "수일치",
            },
          ],
        },
      ]);
      go("review");
    });
    await p.locator(".setMain").filter({ hasText: "문장 조립" }).click();
    const pick = (value) =>
      p
        .locator(".rdprompt + .rdbar")
        .getByRole("button", { name: value, exact: true })
        .click();
    await pick("does close");
    await p.locator(".rdprompt button").click();
    for (const piece of ["what time", "the bookstore", "closes", "on Fridays"])
      await pick(piece);
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/build" + width + ".png" });
    await click("제출");
    await p.getByText("정답", { exact: true }).first().waitFor();
    await click("다음 세트 →");
    await p.getByText("Suggest a date.").waitFor();
    await p.getByText(/Subject.*Library/).waitFor();
    const entry = p.getByLabel("영어 답안");
    await entry.fill("You can come on Friday.");
    await click("AI 채점");
    await p.getByText(/답안은 그대로/).waitFor();
    assert.equal(await entry.inputValue(), "You can come on Friday.");
    await click("직접 비교");
    await click("스스로 해결");
    await click("다음 세트 →");
    await p.getByText("Alex: Music").waitFor();
    await entry.fill("I prefer music.");
    await click("AI 채점");
    await p.getByText("Mock feedback").waitFor();
    await click("목록으로");
    await p.getByText("복습 완료 · 3문항 중 3문항 해결").waitFor();
    await p.evaluate(() => window.studio.go("learn"));
    await p.locator("img.otter").first().waitFor();
    await p.waitForFunction(() =>
      [...document.querySelectorAll("img.otter")].every(
        (i) => i.naturalWidth > 0,
      ),
    );
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/learn" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(await p.getByText(/2분 학습 점검/).count(), 0);
    await p.evaluate(() => window.studio.go("combined"));
    await p
      .locator(".sectionPicker button[aria-pressed=true]")
      .first()
      .waitFor();
    assert(
      await p
        .locator(".sectionPicker button[aria-pressed=true] :is(b,small)")
        .evaluateAll((nodes) =>
          nodes.every(
            (n) => getComputedStyle(n).color === "rgb(255, 255, 255)",
          ),
        ),
    );
    console.log("Sets PASS", width);
  }
} finally {
  await b.close();
  await server.close();
}
