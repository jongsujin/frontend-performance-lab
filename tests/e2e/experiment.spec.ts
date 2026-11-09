import { expect, test } from "@playwright/test";

test("응답 체험 입력은 실행 조건과 독립적이고 결과 통계를 확인할 수 있다", async ({ page }) => {
  await page.goto("/experiments/main-thread");
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await page.getByLabel("응답 체험 입력창", { exact: true }).focus();
  await page.keyboard.type("측정 중에도 입력");
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  await page.getByLabel("응답 체험 입력창", { exact: true }).fill("independent input");
  await expect(page.getByTestId("run-state")).toHaveText("실행 상태: completed");
  await expect(page.getByLabel("응답 체험 입력창", { exact: true })).toHaveValue("independent input");
  await expect(page.getByLabel("사용자 검색", { exact: true })).toHaveValue("");
  await expect(page.getByTestId("statistics-table").locator("tbody tr")).toHaveCount(4);
  await page.screenshot({ path: "test-results/experiment-results.png", fullPage: true });
});

test("동작 축소 설정은 표시를 멈추고 작은 화면에서도 키보드로 조작한다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/experiments/main-thread");
  await expect(page.getByTestId("probe-indicator")).toHaveAttribute("data-motion", "reduced");
  await page.getByLabel("응답 체험 입력창", { exact: true }).focus();
  await page.keyboard.type("keyboard");
  await expect(page.getByLabel("응답 체험 입력창", { exact: true })).toHaveValue("keyboard");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/runs");
  await expect(page.getByText("저장된 실행 기록이 없습니다.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
