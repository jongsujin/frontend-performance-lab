import { expect, test } from "@playwright/test";

test("기술 주제에서 개념·질문으로 이동하고 같은 주제로 돌아온다", async ({ page }) => {
  await page.goto("/");
  await page.locator('a.subject-card[href="/topics/html"]').click();
  await page.getByRole("link", { name: "HTML 의미와 DOM의 현재 상태", exact: false }).click();
  await expect(page).toHaveURL("/notes/html-semantics");
  await page.getByRole("navigation", { name: "이 개념의 학습 경로" }).getByRole("link", { name: /관련 질문/ }).click();
  await page.locator("#concept-questions a").first().click();
  await expect(page).toHaveURL(/\/questions\//);
  await page.locator(".study-return a").click();
  await expect(page).toHaveURL("/topics/html");
});

test("모바일 주제 탐색에서 질문을 펼치고 실습을 직접 실행한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator('a.subject-card[href="/topics/javascript"]').click();
  await page.locator(".subject-concept-list details").first().locator("summary").click();
  await expect(page.locator(".subject-concept-list details").first().getByRole("link").first()).toBeVisible();
  await page.getByRole("region", { name: "소주제 목록" }).locator('a[href="/learn/microtasks"]').click();
  await page.getByRole("button", { name: "실행하고 확인" }).click();
  await expect(page.getByTestId("quiz-observed-output")).toHaveText("A → C → B");
  await page.goto("/topics/nextjs");
  await expect(page.getByRole("heading", { name: "준비 중", exact: true })).toBeVisible();
  for (const path of ["/", "/topics/javascript", "/topics/html", "/topics/react"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (path === "/topics/javascript") await page.screenshot({ path: "test-results/subject-javascript-mobile.png", fullPage: true });
    if (path === "/") await page.screenshot({ path: "test-results/subject-home-mobile.png", fullPage: true });
  }
});
