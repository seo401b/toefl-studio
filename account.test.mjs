import { createServer } from "vite";
import { chromium } from "@playwright/test";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5192 },
});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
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
  for (const width of [1280, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(server.resolvedUrls.local[0] + "?preview");
    await page.waitForFunction(() => window.studio);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const go = (dest) => page.evaluate((dest) => window.studio.go(dest), dest);
    await go("home");
    await page.locator(".hero img").waitFor({ state: "attached" });
    if (process.env.CAPTURE)
      await page.screenshot({
        path: "/tmp/brandhome" + width + ".png",
        fullPage: true,
      });
    await click("목표 설정");
    await page.locator(".hub select").selectOption("5.5");
    await click("저장");
    await page.getByText(/목표 5.5점/).waitFor();
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error("home overflow");

    await page.getByText(/선택 모의고사 · 원하는/).click();
    await page.getByRole("button", { name: /Reading.*30분/ }).click();
    await page.getByRole("button", { name: /Writing.*23분/ }).click();
    await click("선택한 영역으로 시작");
    await page.getByText("Writing · 23분 실전 시작").waitFor();
    await click("Writing · 23분 실전 시작");
    await page.locator(".rdprompt + .rdbar button").first().click();
    const before = await page.evaluate(() => window.studio.state.writeDraft);
    await click("문제 신고");
    await click("닫기");
    await click("저장 후 나가기");
    await click("모의고사 이어서 풀기 →");
    await page.locator(".rdprompt button").waitFor();
    const after = await page.evaluate(() => window.studio.state.writeDraft);
    if (
      before.until !== after.until ||
      before.sentences[0].chosen[0] !== after.sentences[0].chosen[0]
    )
      throw Error("writing resume");
    await click("진행 종료");
    await page.evaluate(() =>
      window.studio.save("extraReviews", [
        {
          id: "sample",
          area: 0,
          topic: "어휘",
          title: "독해 · 어휘",
          prompt: "test",
          key: "ok",
          at: 1,
        },
      ]),
    );
    await click("추천 학습 시작 →");
    await page.getByText(/새 문제 11개 · 복습 1개/).waitFor();
    await page.locator("textarea").last().fill("ok");
    await click("제출");
    await page.getByText("정답", { exact: true }).first().waitFor();
    await click("홈으로");
    await click("추천 학습 시작 →");
    await page.getByText(/새 문제 11개 · 복습 0개/).waitFor();
    await go("home");
    await page.getByLabel("마이페이지").click();
    await page.locator(".account").waitFor();
    if (await page.getByText("운영자 도구").count())
      throw Error("manager visibility");
    await page.locator(".accountRow summary").first().click();
    await page.locator(".avatars button").last().click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll(".avatars img").length === 9 &&
        [...document.querySelectorAll(".avatars img,.otiLogo img")].every(
          (i) => i.naturalWidth > 0,
        ),
    );
    if (process.env.CAPTURE)
      await page.locator(".avatars").scrollIntoViewIfNeeded();
    if (process.env.CAPTURE)
      await page.screenshot({ path: "/tmp/avatar" + width + ".png" });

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
    await page.locator("img.otter").first().waitFor();
    console.log("PASS", width);
  }
} finally {
  await browser.close();
  await server.close();
}
