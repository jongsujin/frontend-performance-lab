import { expect, test, type Page } from "@playwright/test";
import { getLesson } from "../../src/content/learning/catalog";
import type { RunRecord } from "../../src/lib/runs/types";

async function openAdvanced(page: Page) {
  const advanced = page.locator(".quiz-advanced");
  if (await advanced.count() && await advanced.getAttribute("open") === null) await advanced.locator("summary").first().click();
}

for (const id of ["main-thread", "microtasks", "web-workers", "worker-transfer"]) {
  test(`${id}: 개념부터 실제 실행·적용 질문·재도전까지`, async ({ page }) => {
    const lesson = getLesson(id)!;
    const mobile = id === "worker-transfer";
    if (mobile) await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.locator(`a[href="/topics/${lesson.categoryId}"]`).click();
    await expect(page).toHaveURL(`/topics/${lesson.categoryId}`);
    await page.getByRole("region", { name: "소주제 목록" }).locator(`a[href="/learn/${id}"]`).click();
    await expect(page).toHaveURL(`/learn/${id}`);
    await openAdvanced(page);
    const concept = page.getByTestId("lesson-concept");
    const scenario = page.getByTestId("lesson-scenario");
    await expect(concept).toContainText(lesson.teaching.title);
    await expect(scenario).toContainText(lesson.scenario.change);
    expect(await concept.evaluate((element) => !!(element.compareDocumentPosition(document.querySelector('[data-testid="lesson-scenario"]')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await page.getByRole("link", { name: "이 개념을 상황에 적용하기" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#lesson-scenario")).toBeFocused();
    await page.getByRole("link", { name: "03 실행과 관찰" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#lesson-experiment")).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
    // No answer is required to execute. Predictions remain optional and null in the record.
    await page.getByTestId("run-experiment").click();
    await expect(page.getByTestId("run-state")).toHaveText("측정 완료");
    await expect(page.getByTestId("save-state")).toContainText("저장했습니다");
    const record: RunRecord = JSON.parse(await page.getByTestId("run-record").textContent() || "null");
    expect(record.learningContext?.prediction).toBeNull();
    expect(record.conditions.targets).toEqual(lesson.targets);
    expect(record.samples.every((sample) => sample.resultMatches)).toBe(true);
    const result = page.getByTestId("learning-interpretation");
    const check = result.getByRole("region", { name: "다른 상황에 적용하기" });
    await expect(check).toContainText(lesson.transfer.question);
    const wrong = 1 - lesson.transfer.answer;
    await check.getByRole("radio", { name: lesson.transfer.choices[wrong].text, exact: true }).check();
    await expect(check.getByRole("status")).toContainText(lesson.transfer.choices[wrong].feedback);
    await check.getByRole("radio", { name: lesson.transfer.choices[lesson.transfer.answer].text, exact: true }).check();
    await expect(check.getByRole("status")).toContainText("원리와 연결했어요");
    await check.getByRole("button", { name: "적용 질문 다시 풀기" }).click();
    await expect(check.getByRole("radio").first()).not.toBeChecked();
    await expect(check.getByRole("radio").last()).not.toBeChecked();
    await page.getByRole("button", { name: "데이터 탐색", exact: true }).click();
    await page.getByRole("link", { name: "03 실행과 관찰" }).click();
    await expect(page.getByRole("button", { name: "실행 비교", exact: true })).toHaveAttribute("aria-pressed", "true");
    await result.getByRole("link", { name: "개념으로 돌아가기" }).click();
    await expect(page.locator("#lesson-concept")).toBeFocused();
    expect(JSON.parse(await page.getByTestId("run-record").textContent() || "null").runId).toBe(record.runId);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (id === "microtasks" || mobile) {
      await page.screenshot({ path: `test-results/concept-first-${mobile ? "mobile" : "desktop"}.png`, fullPage: true });
    }
    await result.getByRole("link", { name: "10만 건으로 조건 바꾸기" }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${id}\\?.*count=100000`));
    await expect(page.getByTestId("run-result")).toHaveCount(0);
  });
}

test("같은 소주제의 이력 여러 개에서도 적용 질문 답은 독립적이다", async ({ page }) => {
  await page.goto("/learn/microtasks");
  await openAdvanced(page);
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  for (let index = 0; index < 2; index++) {
    await page.getByTestId("run-experiment").click();
    await expect(page.getByTestId("run-state")).toHaveText("측정 완료");
    await expect(page.getByTestId("save-state")).toContainText("저장했습니다");
  }
  await page.goto("/runs");
  const entries = page.getByTestId("history-entry");
  await expect(entries).toHaveCount(2);
  await entries.nth(0).getByRole("checkbox").check();
  await entries.nth(1).getByRole("checkbox").check();
  await entries.nth(0).getByRole("button", { name: "상세 보기" }).click();
  const checks = page.getByRole("region", { name: "다른 상황에 적용하기" });
  await expect(checks).toHaveCount(3);
  await checks.nth(0).getByRole("radio").first().check();
  await checks.nth(1).getByRole("radio").last().check();
  await expect(checks.nth(0).getByRole("radio").first()).toBeChecked();
  await expect(checks.nth(1).getByRole("radio").last()).toBeChecked();
  await expect(checks.nth(2).getByRole("radio").first()).not.toBeChecked();
  expect(new Set(await checks.locator("input").evaluateAll((elements) => elements.map((element) => (element as HTMLInputElement).name))).size).toBe(3);
  await expect(page.locator("#lesson-reflection")).toHaveCount(0);
  await page.getByRole("link", { name: "데이터·반복 조건으로 학습 다시 시작" }).first().click();
  await expect(page).toHaveURL(/\/learn\/microtasks\?/);
  await expect(page.getByTestId("run-result")).toHaveCount(0);
});
