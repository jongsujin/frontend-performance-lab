import { expect, test } from "@playwright/test";

test("페이지 이동 후 해당 경로만 피드백 폼에 미리 입력한다", async ({ page }) => {
  const external: string[] = [];
  page.on("request", request => { if (request.url().startsWith("https://docs.google.com")) external.push(request.url()); });
  await page.goto("/notes/js-promises?token=do-not-share#concept-reading");
  const feedback = page.getByRole("contentinfo", { name: "학습 공간 피드백" });
  const link = feedback.getByRole("link", { name: "의견 보내기" });
  const url = new URL((await link.getAttribute("href"))!);
  expect(url.searchParams.get("entry.2090054890")).toBe("https://lab.fantajin.com/notes/js-promises");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await link.focus();
  await expect(link).toBeFocused();
  await page.getByRole("navigation", { name: "주 메뉴" }).getByRole("link", { name: "상황 판단" }).click();
  await expect(page).toHaveURL("/scenarios");
  await expect.poll(async () => new URL((await link.getAttribute("href"))!).searchParams.get("entry.2090054890")).toBe("https://lab.fantajin.com/scenarios");
  expect(external).toEqual([]);
});

test("모바일 라이트·다크 피드백 링크와 파비콘, 비공개 주소 부재", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "라이트 모드로 전환" }).click();
  const feedback = page.getByRole("contentinfo", { name: "학습 공간 피드백" });
  await feedback.scrollIntoViewIfNeeded();
  await expect(feedback.getByRole("link", { name: "의견 보내기" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('a[href*="github.com/jongsujin/frontend-performance-lab"]')).toHaveCount(0);
  await page.screenshot({ path: "test-results/feedback-mobile.png" });
});
