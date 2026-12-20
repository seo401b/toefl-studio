import { chromium } from "@playwright/test";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5178 },
});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  page.on("pageerror", (e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
  await page.route("**/db.ts*", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
const user={id:"fake",identities:[{provider:"google"}]}
export const recovery={}
export const db={auth:{getSession:async()=>({data:{session:{user}}}),getUser:async()=>({data:{user}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},from:()=>({select:()=>({eq:async()=>({data:[]})})}),rpc:async k=>({data:k==="studio_active"?true:[],error:k==="study_save"?{}:null}),functions:{invoke:async()=>({data:{pool:[]}})}}
`,
    }),
  );
  await page.goto(server.resolvedUrls.local[0]);
  const ready = () => page.waitForFunction(() => window.studio);
  await ready();
  const go = (x) => page.evaluate((x) => window.studio.go(x), x);
  await go("combined");
  await page.getByText("선택한 영역으로 시작").click();
  await page.getByText("Reading · 30분 실전 시작").click();
  await page.locator(".rdword input").first().fill("a");
  const until = await page.evaluate(() => window.studio.state.readDraft.until);
  await page.reload();
  await ready();
  await go("combined");
  assert.equal(await page.locator(".rdword input").first().inputValue(), "a");
  assert.equal(
    await page.evaluate(() => window.studio.state.readDraft.until),
    until,
  );
  await page.evaluate(async () => {
    const { save } = window.studio;
    save("combined", null);
    save("listenDraft", {
      ids: [0],
      mode: "full",
      answers: [1],
      n: 0,
      until: Date.now() + 60000,
      heard: true,
      flags: {},
    });
    const h = {
      id: 9,
      title: "sample",
      start: 1,
      seconds: 4,
      rows: [
        { question: "Hello", type: "repeat", seconds: 4 },
        { question: "World", type: "repeat" },
      ],
    };
    save("oralDraft", h);
    const c = await caches.open("oti-voice");
    await c.put(
      location.origin + "/oti:fake:9-0",
      new Response(new Blob(["sample"]), { headers: { levels: "[0.1]" } }),
    );
  });
  await page.reload();
  await ready();
  await go("listening");
  await page.locator(".rdoption[aria-pressed=true]").waitFor();
  await page.getByText("저장 후 나가기").click();
  await go("speaking");
  await page.getByText(/2번부터 이어서 녹음/).waitFor();
  await page.evaluate(() =>
    window.studio.save("oralHistory", [window.studio.state.oralDraft]),
  );
  await page.getByText("학습 기록", { exact: true }).first().click();
  await page.getByText("문항별 결과").click();
  await page.locator("audio[src^='blob:']").first().waitFor();
  console.log(
    "Reload PASS reading deadline, answer, listening choice, speaking checkpoint and browser clip",
  );
} finally {
  await browser.close();
  await server.close();
}
