import { expect, test } from "@playwright/test";

test("홈에서 준비 상태와 문서 연결을 확인할 수 있다", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Frontend Performance Lab");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "출력 순서 퀴즈 시작" })).toHaveAttribute("href", "/learn/microtasks");
  await expect(page.locator('a[href*="github.com/jongsujin/frontend-performance-lab"]')).toHaveCount(0);
  const icon = await page.request.get("/favicon.ico");
  expect(icon.ok()).toBe(true);
  expect((await icon.body()).subarray(0, 4)).toEqual(Buffer.from([0, 0, 1, 0]));
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "본문으로 건너뛰기" })).toBeFocused();
  await page.screenshot({ path: "test-results/home-desktop.png", fullPage: true });
});

test("작은 화면에서 수평 스크롤 없이 홈을 읽을 수 있다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/home-mobile.png", fullPage: true });
});

test("없는 경로에서 홈으로 복귀한다", async ({ page }) => {
  const response = await page.goto("/missing");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "실험실 홈으로" }).click();
  await expect(page).toHaveURL("/");
});
