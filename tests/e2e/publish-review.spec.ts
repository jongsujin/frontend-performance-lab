import { expect, test } from "@playwright/test";

test("기록10회와 다음5회 설정을 구분하고 이력 링크는10회만 복원한다", async ({ page }) => {
  await page.goto("/learn/main-thread?repetitions=10");
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await page.locator(".environment-settings > summary").click();
  await page.getByLabel("기기 설명", { exact: true }).fill("PRIVATE-DEVICE");
  await expect(page.getByLabel("전략별 측정 횟수")).toHaveValue("10");
  await page.getByTestId("run-experiment").click();
  await expect(page.getByTestId("save-state")).toContainText("저장했습니다");
  const original = JSON.parse(await page.getByTestId("run-record").textContent() || "null");
  expect(original.conditions.repetitionsPerTarget).toBe(10);
  await page.getByLabel("전략별 측정 횟수").selectOption("5");
  await expect(page.getByTestId("next-settings-changed")).toBeVisible();
  await expect(page.getByTestId("run-experiment")).toHaveText("변경한 설정으로 비교");
  await expect(page.getByTestId("recorded-conditions")).toContainText("측정 10회");
  expect(JSON.parse(await page.getByTestId("run-record").textContent() || "null").runId).toBe(original.runId);
  await page.screenshot({ path: "test-results/publish-review-record-snapshot-desktop.png", fullPage: true });
  await page.goBack();
  await expect(page.getByLabel("전략별 측정 횟수")).toHaveValue("10");
  await expect(page.getByTestId("next-settings-changed")).toHaveCount(0);
  await page.getByLabel("기기 설명", { exact: true }).fill("CHANGED-DEVICE");
  await expect(page.getByTestId("next-settings-changed")).toBeVisible();
  expect(JSON.parse(await page.getByTestId("run-record").textContent() || "null").environment.deviceDescription).toBe("PRIVATE-DEVICE");
  await page.getByLabel("기기 설명", { exact: true }).fill("PRIVATE-DEVICE");
  await expect(page.getByTestId("next-settings-changed")).toHaveCount(0);
  await page.goForward();
  await expect(page.getByLabel("전략별 측정 횟수")).toHaveValue("5");
  expect(JSON.parse(await page.getByTestId("run-record").textContent() || "null").runId).toBe(original.runId);
  await page.goto("/runs");
  await page.getByTestId("history-entry").filter({ hasText: original.runId }).getByRole("button", { name: "상세 보기" }).click();
  const restart = page.getByRole("link", { name: "데이터·반복 조건으로 학습 다시 시작" });
  expect(await restart.getAttribute("href")).toContain("repetitions=10");
  expect(await restart.getAttribute("href")).not.toContain("PRIVATE");
  await expect(page.getByTestId("learning-interpretation")).toContainText("기기·OS·throttling·DevTools·캐시 정보는 링크에 담지 않습니다");
  await restart.click();
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await page.locator(".environment-settings > summary").click();
  await expect(page.getByLabel("전략별 측정 횟수")).toHaveValue("10");
  await expect(page.getByLabel("기기 설명", { exact: true })).toHaveValue("");
  await page.getByTestId("run-experiment").click();
  await expect(page.getByTestId("save-state")).toContainText("저장했습니다");
  expect(JSON.parse(await page.getByTestId("run-record").textContent() || "null").conditions.repetitionsPerTarget).toBe(10);
});

test("모바일에서 자기 설명의 힌트와 예시 답변을 키보드로 펼친다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of ["js-scope", "ts-generics", "os-paging", "fe-windowing", "react-performance", "js-promises", "js-event-loop", "react-state-snapshot", "react-render-model"]) {
    await page.goto(`/notes/${id}`);
    const guide = page.locator(".self-check-guide");
    await guide.getByText("힌트 보기", { exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(guide.locator("details").first().locator("p")).toBeVisible();
    await guide.getByText("핵심 포인트와 예시 답변", { exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(guide.getByRole("heading", { name: "예시 답변", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: "test-results/publish-review-self-check-mobile.png", fullPage: true });
});
