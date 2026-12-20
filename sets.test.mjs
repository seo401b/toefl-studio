import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { reviewSets } from "./sets.mjs";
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
const server = await createServer({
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
          { at: Date.now(), ps, answers: {}, flags: {} },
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
    await p.locator(".setMain").filter({ hasText: ps[0].title }).click();
    for (const [i, q] of items(ps[0]).entries()) {
      await p.locator(".rdoption").nth(q.key).click();
      await click("제출");
      await click(i === items(ps[0]).length - 1 ? "목록으로" : "다음 문제 →");
    }
    await p.getByRole("button", { name: /해결한 것.*1/ }).click();
    assert.equal(await p.locator(".setRow").count(), 1);
    await p.evaluate(() => window.studio.go("listeningNotes"));
    await p.locator(".setMain").click();
    await click("듣기");
    await p.locator(".rdoption").first().click();
    await click("제출");
    await click("다음 문제 →");
    await p.getByText("같은 음원 다시 듣기").waitFor();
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
    console.log("Sets PASS", width);
  }
} finally {
  await b.close();
  await server.close();
}
