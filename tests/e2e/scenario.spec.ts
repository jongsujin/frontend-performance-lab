import { expect, test } from "@playwright/test";

test("상황을 이해하고 새 데이터 조건을 준비한 뒤 정렬을 비교한다", async ({ page }) => {
  await page.goto("/experiments/main-thread");
  await expect(page.getByRole("heading", { name: "쇼핑몰의 활동 기록을 정렬해야 합니다" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  const run = page.getByTestId("run-experiment");
  await expect(run).toHaveText("1만 건 정렬 비교하기");
  await expect(page.getByTestId("apply-conditions")).not.toBeVisible();
  await page.getByLabel("데이터 규모", { exact: true }).selectOption("100000");
  await expect(page.getByTestId("pending-conditions")).toContainText("새 조건");
  await expect(run).toBeDisabled();
  await page.getByRole("button", { name: "10만 건 데이터 준비하기", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toContainText("100,000건");
  await expect(run).toBeEnabled();
  await expect(run).toHaveText("10만 건 정렬 비교하기");
  await run.click();
  await expect(page.getByTestId("run-state")).toHaveText("측정 완료");
  await expect(run).toHaveText("같은 설정으로 다시 비교");
  await expect(page.getByText("결과를 읽는 순서", { exact: true })).toBeVisible();
  const record = JSON.parse(await page.getByTestId("run-record").textContent() || "null");
  expect(record.conditions.dataset.count).toBe(100000);
  expect(record.samples.every((sample: { resultMatches: boolean }) => sample.resultMatches)).toBe(true);
});

test("조건 변경을 되돌리면 적용 없이 준비된 데이터로 실행할 수 있다", async ({ page }) => {
  await page.goto("/learn/worker-transfer");
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await page.getByLabel("데이터 규모", { exact: true }).selectOption("100000");
  await expect(page.getByTestId("run-experiment")).toBeDisabled();
  await page.getByLabel("데이터 규모", { exact: true }).selectOption("10000");
  await expect(page.getByTestId("run-experiment")).toBeEnabled();
  await expect(page.getByTestId("apply-conditions")).not.toBeVisible();
  await expect(page.getByTestId("pending-conditions")).toHaveCount(0);
});

test("비어 있는 재현 조건으로 이전 데이터를 실행하지 않고 수정하면 복구된다", async ({ page }) => {
  await page.goto("/experiments/main-thread");
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await page.getByText("재현 설정", { exact: true }).click();
  await page.getByLabel("Seed", { exact: true }).fill("");
  await expect(page.getByTestId("run-experiment")).toBeDisabled();
  await page.getByTestId("apply-conditions").click();
  await expect(page.getByTestId("pending-conditions")).toBeVisible();
  await page.getByLabel("Seed", { exact: true }).fill("42");
  await expect(page.getByTestId("run-experiment")).toBeEnabled();
  await expect(page.getByTestId("pending-conditions")).toHaveCount(0);
});
