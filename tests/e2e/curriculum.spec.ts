import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const foundations: { concepts: { id: string; example: { code: string } }[] } = JSON.parse(readFileSync("src/content/knowledge/foundations.json", "utf8"));
const example = (id: string) => foundations.concepts.find(note => note.id === id)!.example.code;

test("JavaScript 입문부터 다음 노트로 진행하고 심화와 실험은 선택한다", async ({ page }) => {
  await page.goto("/");
  await page.locator('a.subject-card[href="/topics/javascript"]').click();
  await expect(page.locator('#principles a[href="/notes/js-scope"]')).toBeVisible();
  await page.screenshot({ path: "test-results/curriculum-javascript-desktop.png", fullPage: true });
  await page.getByRole("link", { name: "처음부터 시작", exact: false }).click();
  await expect(page).toHaveURL("/notes/js-first-run");
  await expect(page.locator(".curriculum-context")).toContainText("시작하기");
  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL("/notes/js-variables-basics");
  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL("/notes/js-types-basics");
  await page.locator(".self-check-guide details").last().locator("summary").click();
  await expect(page.locator(".self-check-guide")).toContainText("121");
  await page.locator('a[rel="prev"]').click();
  await expect(page).toHaveURL("/notes/js-variables-basics");
  await page.locator(".curriculum-context a").click();
  await expect(page).toHaveURL(/\/topics\/javascript#basics$/);
  await page.getByRole("navigation", { name: "커리큘럼 단계" }).getByRole("link", { name: "원리 이해하기", exact: false }).click();
  await page.getByRole("link", { name: "이벤트 루프: 코드는 어떤 순서로 실행될까요?", exact: false }).click();
  await expect(page).toHaveURL("/notes/js-event-loop");
});

test("각 주제의 시작점이 실제 노트로 연결되고 모바일 흐름이 유지된다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const subject of ["html", "css", "javascript", "typescript", "react", "nextjs", "network", "browser", "engineering", "operating-systems", "algorithms"]) {
    await page.goto(`/topics/${subject}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (subject === "javascript") await page.screenshot({ path: "test-results/curriculum-javascript-mobile.png", fullPage: true });
    await page.getByRole("link", { name: "처음부터 시작", exact: false }).click();
    await expect(page).toHaveURL(/\/notes\//);
    await expect(page.locator(".curriculum-context")).toContainText("시작하기");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (subject === "nextjs") await page.screenshot({ path: "test-results/curriculum-next-intro-mobile.png", fullPage: true });
  }
});

test("기초 HTML·DOM·CSS 예제가 브라우저의 실제 동작과 일치한다", async ({ page }) => {
  await page.setContent(example("html-first-page"));
  await expect(page).toHaveTitle("나의 첫 페이지");
  await expect(page.getByRole("heading", { name: "공연 안내" })).toBeVisible();
  await page.setContent(example("html-forms-basics"));
  await page.getByText("이름", { exact: true }).click();
  await expect(page.getByRole("textbox", { name: "이름" })).toBeFocused();
  expect(await page.locator("form").evaluate(form => (form as HTMLFormElement).checkValidity())).toBe(false);
  await page.getByRole("textbox", { name: "이름" }).fill("예매자");
  expect(await page.locator("form").evaluate(form => (form as HTMLFormElement).checkValidity())).toBe(true);
  await page.setContent(example("js-dom-basics"));
  await page.getByRole("button", { name: "좌석 확인" }).click();
  await expect(page.locator("#message")).toHaveText("좌석을 선택해 주세요");
  await page.setContent(`<style>${example("css-spacing-basics")}</style><button class="reserve">예매</button>`);
  expect(await page.locator("button").evaluate(button => { const style = getComputedStyle(button); return Number.parseFloat(style.width) === button.getBoundingClientRect().width && style.boxSizing === "border-box"; })).toBe(true);
});
