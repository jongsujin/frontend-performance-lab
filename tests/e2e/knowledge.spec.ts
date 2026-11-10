import { expect, test } from "@playwright/test";

test("질문 검색과 개념 연결, 빈 검색 결과", async ({ page }) => {
  await page.goto("/notes");
  await page.getByRole("button", { name: "질문 목록 197" }).click();
  await page.getByRole("searchbox").fill("197");
  await expect(page.getByRole("status")).toContainText("1개 자료");
  await page.locator(".knowledge-list a").click();
  await expect(page).toHaveURL(/questions\/q-197/);
  await page.goto("/notes");
  await page.getByRole("searchbox").fill("없는검색어xyz");
  await expect(page.getByText("일치하는 자료가 없습니다.", { exact: false })).toBeVisible();
  await page.getByRole("searchbox").fill("Promise");
  await page.locator(".knowledge-list a").first().click();
  await expect(page).toHaveURL(/notes\//);
  await expect(page.locator("pre").first()).toBeVisible();
});

test("상황 선택의 해설과 기존 실험 연결, 초기화", async ({ page }) => {
  await page.goto("/scenarios/large-dashboard");
  const next = page.getByRole("button", { name: "다음 장면" });
  await expect(next).toBeDisabled();
  for (let index = 0; index < 3; index++) {
    await page.locator(".scenario-options button").first().click();
    await expect(page.getByTestId("scenario-feedback")).toBeVisible();
    if (index < 2) await next.click();
  }
  await expect(page.locator('.scenario-debrief a[href="/experiments/main-thread"]')).toBeVisible();
  await page.getByRole("button", { name: "처음부터 생각하기" }).click();
  await expect(next).toBeDisabled();
  await expect(page.getByTestId("scenario-feedback")).toHaveCount(0);
});

test("모바일 학습 화면과 실제 SQLite 배포 파일", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/notes", "/notes/js-promises", "/scenarios/seat-selection"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  const response = await request.get("/data/cs-knowledge.sqlite");
  expect(response.ok()).toBe(true);
  expect((await response.body()).subarray(0, 16).toString()).toBe("SQLite format 3\u0000");
});
