import { expect, test } from "@playwright/test";

const base = "/experiments/main-thread";
test("링크·새로고침·뒤로/앞으로 이동이 동일 조건과 결과를 복원한다", async ({ page }) => {
  await page.goto(`${base}?experiment=main-thread&count=10000&seed=7&strategy=worker&search=user-00001&type=click&sort=duration&direction=asc`);
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await expect(page.getByLabel("Seed", { exact: true })).toHaveValue("7");
  await expect(page.getByLabel("공유할 전략", { exact: false })).toHaveValue("worker");
  await expect(page.getByLabel("사용자 검색")).toHaveValue("user-00001");
  await expect(page.getByLabel("정렬 기준", { exact: true })).toHaveValue("duration");
  await expect(page.getByLabel("이벤트 유형", { exact: true })).toHaveValue("click");
  const originalRows = await page.locator("tbody tr").allTextContents();
  expect(originalRows.length).toBeGreaterThan(0);
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  expect(await page.locator("tbody tr").allTextContents()).toEqual(originalRows);
  await page.getByRole("button", { name: "데이터 탐색", exact: true }).click();
  await page.getByLabel("사용자 검색").fill("does-not-exist");
  await page.getByRole("button", { name: "조건 적용", exact: true }).click();
  await expect(page.getByTestId("filtered-count")).toHaveText("0건");
  await page.goBack();
  await expect(page.getByLabel("사용자 검색")).toHaveValue("user-00001");
  expect(await page.locator("tbody tr").allTextContents()).toEqual(originalRows);
  await page.goForward();
  await expect(page.getByLabel("사용자 검색")).toHaveValue("does-not-exist");
  await expect(page.getByTestId("filtered-count")).toHaveText("0건");
  const href = await page.getByRole("link", { name: "조건 공유 링크", exact: true }).getAttribute("href");
  const params = new URLSearchParams(href!.slice(1));
  expect(params.get("seed")).toBe("7");
  expect(params.get("strategy")).toBe("worker");
  expect(params.has("events")).toBe(false);
  expect(params.has("results")).toBe(false);
  await page.goto(base + href);
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await expect(page.getByTestId("filtered-count")).toHaveText("0건");
});

test("잘못된 URL 조건은 안전한 기본값으로 복원한다", async ({ page }) => {
  await page.goto(`${base}?count=999&seed=-1&strategy=unknown&type=bad&sort=bad&direction=bad`);
  await expect(page.getByLabel("Seed", { exact: true })).toHaveValue("42");
  await expect(page.getByLabel("데이터 규모")).toHaveValue("10000");
  await expect(page.getByLabel("공유할 전략", { exact: false })).toHaveValue("sync");
  await expect(page.getByLabel("이벤트 유형", { exact: true })).toHaveValue("all");
  await expect(page.getByLabel("정렬 기준", { exact: true })).toHaveValue("timestamp");
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
});
