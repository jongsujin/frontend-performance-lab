import { expect, test } from "@playwright/test";

test("기본 다크에서 전환한 테마를 이동·새로고침과 첫 프레임에 복원한다", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "라이트 모드로 전환" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator('a.subject-card[href="/topics/react"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.addInitScript(() => {
    requestAnimationFrame(() => { document.documentElement.dataset.firstFrameTheme = document.documentElement.dataset.theme; });
  });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-first-frame-theme", "light");
  await expect(page.getByRole("button", { name: "다크 모드로 전환" })).toBeVisible();
  await page.getByRole("button", { name: "다크 모드로 전환" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("performance-lab-theme"))).toBe("dark");
});

test("유효하지 않은 저장값은 기본 다크로 복원한다", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("performance-lab-theme", "unexpected"));
  await page.goto("/notes/next-introduction");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "라이트 모드로 전환" })).toBeVisible();
});

test("저장소 접근이 막혀도 현재 탭의 테마를 전환한다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException("Blocked", "SecurityError"); };
    Storage.prototype.setItem = () => { throw new DOMException("Blocked", "SecurityError"); };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "라이트 모드로 전환" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "다크 모드로 전환" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(errors).toEqual([]);
});

test("모바일에서 접힌 메뉴 밖의 테마 버튼을 키보드로 사용한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "학습 메뉴" })).toHaveAttribute("aria-expanded", "false");
  const toggle = page.getByRole("button", { name: "라이트 모드로 전환" });
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "다크 모드로 전환" })).toBeFocused();
  await page.getByRole("button", { name: "학습 메뉴" }).click();
  await page.getByRole("navigation", { name: "학습 주제" }).getByRole("link", { name: "React", exact: true }).click();
  await expect(page.getByRole("button", { name: "학습 메뉴" })).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
