import { createServer } from "vite";
import { chromium } from "@playwright/test";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5192 },
});
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
});
try {
  const page = await browser.newPage();
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => {
    console.log(e.stack);
    process.exitCode = 1;
  });
  page.setDefaultTimeout(4500);
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator("form").waitFor();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(server.resolvedUrls.local[0] + "?preview");
    await page.waitForFunction(() => window.studio);
    await page.getByLabel("마이페이지").click();
    await page.locator(".account").waitFor();
    if (await page.getByText("운영자 도구").count())
      throw Error("manager visibility");
    await page.locator(".accountRow summary").first().click();
    await page.locator(".avatars button").last().click();
    await page.getByPlaceholder("20자 이내").fill("새 학습자");
    await page.getByText("프로필 저장").click();
    await page.locator(".accountCover h2").getByText("새 학습자").waitFor();
    for (const row of await page.locator(".accountRow summary").all()) {
      await row.click();
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error("width");
    }
    await page.evaluate(() => window.studio.go("profile"));
    if (await page.getByText(/공식 성적 입력|나의 학습 목표/).count())
      throw Error("old controls");
    await page.evaluate(() => window.studio.go("learn"));
    await page.locator("svg.otter").first().waitFor();
    console.log("PASS", width);
  }
} finally {
  await browser.close();
  await server.close();
}
