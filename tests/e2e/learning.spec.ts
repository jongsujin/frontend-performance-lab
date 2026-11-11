import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { getLesson } from "../../src/content/learning/catalog";
import type { RunRecord } from "../../src/lib/runs/types";

test("표시한 코드는 실제 소스와 일치하고 원문 복사와 실패 안내를 제공한다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/microtasks");
  await openAdvanced(page);
  await page.getByText("실제로 실행하는 코드 보기", { exact: true }).click();
  const sources = page.locator(".source-file");
  await expect(sources).toHaveCount(3);
  await expect(page.locator(".experiment-source")).not.toContainText("Worker 내부 계산");
  await sources.filter({ hasText: "동기 처리" }).locator("summary").click();
  const code = page.getByRole("region", { name: "sync.ts 코드", exact: true });
  const original = await readFile("src/experiments/main-thread/sync.ts", "utf8");
  expect(await code.locator("code").textContent()).toBe(original);
  await code.getByRole("button", { name: "sync.ts 복사" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(original);
  await expect(code.getByRole("status")).toHaveText("복사했습니다.");
  await page.evaluate(() => Object.defineProperty(navigator.clipboard, "writeText", { value: () => Promise.reject(new Error("denied")) }));
  await code.getByRole("button", { name: "sync.ts 복사" }).click();
  await expect(code.getByRole("status")).toContainText("직접 선택해 복사");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/source-code-mobile.png", fullPage: true });
});

async function openAdvanced(page: Page) {
  const advanced = page.locator(".quiz-advanced");
  if (await advanced.count() && await advanced.getAttribute("open") === null) await advanced.locator("summary").first().click();
}
async function ready(page: Page) { await openAdvanced(page); await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible(); }
async function run(page: Page): Promise<RunRecord> {
  await ready(page);
  await page.getByTestId("run-experiment").click();
  await expect(page.getByTestId("run-state")).toHaveText("측정 완료");
  await expect(page.getByTestId("save-state")).toContainText("저장했습니다");
  return JSON.parse(await page.getByTestId("run-record").textContent() || "null");
}

test("학습은 질문·실험·결과·해설로 나뉘고 선택 사항은 접혀 있다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "출력 순서 퀴즈 시작", exact: false }).click();
  await expect(page).toHaveURL("/learn/microtasks");
  await ready(page);
  await expect(page.locator(".prediction-panel input").first()).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "실험하기", exact: true })).toBeVisible();
  await expect(page.getByTestId("learning-interpretation")).toHaveCount(0);
  await run(page);
  const interpretation = page.getByTestId("learning-interpretation");
  await expect(interpretation).toBeVisible();
  await expect(interpretation.getByRole("heading", { name: "왜 이런 결과가 나왔을까요?" })).toBeVisible();
  await expect(page.getByTestId("statistics-table")).not.toBeVisible();
  await page.getByText("상세 수치와 원본 표본", { exact: true }).click();
  await expect(page.getByTestId("statistics-table")).toBeVisible();
  await expect(interpretation.locator(".prediction-review")).not.toBeVisible();
  await interpretation.getByText("내 예상 확인", { exact: true }).click();
  await expect(interpretation.locator(".prediction-review")).toBeVisible();
});

test("카테고리에서 예상·실험·해석·조건 변경까지 학습한다", async ({ page }) => {
  await page.goto("/");
  await page.locator('a.subject-card[href="/topics/javascript"]').click();
  await page.getByRole("region", { name: "소주제 목록" }).locator('a[href="/learn/microtasks"]').click();
  await expect(page).toHaveURL(/\/learn\/microtasks$/);
  await openAdvanced(page);
  await page.getByText("실행 전 예상해 보기", { exact: true }).click();
  await page.getByRole("radio", { name: "별도 스레드에서 실행된다", exact: true }).check();
  const record = await run(page);
  expect(record.conditions.targets).toEqual(getLesson("microtasks")!.targets);
  expect(record.samples).toHaveLength(12);
  expect(record.learningContext).toEqual({ lessonId: "microtasks", lessonVersion: "1.0.0", prediction: 0 });
  const interpretation = page.getByTestId("learning-interpretation");
  await expect(interpretation).toBeVisible();
  await expect(interpretation).toContainText(record.summary[0].computeMs.value!.median.toFixed(2));
  await expect(interpretation).toContainText("실행 전 예상: 별도 스레드에서 실행된다");
  await expect(interpretation).toContainText("개념상 답: 메인 스레드에서 실행된다");
  await page.getByRole("button", { name: "데이터 탐색", exact: true }).click();
  await page.getByRole("button", { name: "실행 비교", exact: true }).click();
  expect(JSON.parse(await page.getByTestId("run-record").textContent() || "null").runId).toBe(record.runId);
  await page.screenshot({ path: "test-results/learning-results-desktop.png", fullPage: true });
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSON 다운로드", exact: true }).click();
  const download = await downloadEvent;
  expect(JSON.parse(await readFile((await download.path())!, "utf8")).learningContext).toEqual(record.learningContext);
  await interpretation.getByRole("link", { name: "10만 건으로 조건 바꾸기" }).click();
  await ready(page);
  await expect(page).toHaveURL(/\/learn\/microtasks\?.*count=100000/);
  await expect(page.getByTestId("run-result")).toHaveCount(0);
  const href = await page.getByRole("link", { name: "조건 공유 링크", exact: true }).getAttribute("href");
  await page.goto(`/learn/microtasks${href}`);
  await ready(page);
  await expect(page.getByLabel("데이터 규모")).toHaveValue("100000");
  await page.goto("/runs");
  await page.reload();
  await page.getByTestId("history-entry").filter({ hasText: record.runId }).getByRole("button", { name: "상세 보기" }).click();
  await expect(page.getByTestId("learning-interpretation")).toContainText("실행 전 예상: 별도 스레드에서 실행된다");
});

test("Worker의 조건과 해석을 작은 화면에서도 확인한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/learn/worker-transfer?seed=43&sort=duration&direction=asc");
  const record = await run(page);
  expect(record.conditions.targets).toEqual(getLesson("worker-transfer")!.targets);
  expect(record.samples).toHaveLength(18);
  expect(record.samples.every((sample) => sample.resultMatches)).toBe(true);
  await expect(page.getByTestId("statistics-table").locator("tbody tr")).toHaveCount(3);
  await expect(page.getByTestId("learning-interpretation")).toContainText("순수 복사 시간이 아닙니다");
  await expect(page.getByTestId("learning-interpretation")).toContainText("실행 전 예상은 선택하지 않았습니다");
  await page.getByLabel("비교 지표", { exact: true }).selectOption("computeMs");
  await expect(page.getByLabel("계산 시간 중앙값 비교", { exact: true }).locator(".chart-row")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/learning-results-mobile.png", fullPage: true });
});

for (const id of ["main-thread", "web-workers"]) test(`${id} 소주제는 설정된 대상만 실행한다`, async ({ page }) => {
  await page.goto(`/learn/${id}`);
  const record = await run(page);
  expect(record.conditions.targets).toEqual(getLesson(id)!.targets);
  expect(record.samples.every((sample) => sample.resultMatches)).toBe(true);
  await expect(page.getByTestId("learning-interpretation")).toBeVisible();
});

test("준비 중인 주제에는 실행 링크가 없고 잘못된 소주제는 404다", async ({ page }) => {
  await page.goto("/topics/nextjs");
  await expect(page.getByText("Next.js 전용 개념 노트와 실습은 준비 중입니다.", { exact: false })).toBeVisible();
  expect(await page.locator('a[href^="/learn/"]').count()).toBe(0);
  await page.getByRole("link", { name: "라우팅·CSR·SSR·SEO와 전달 전략", exact: false }).click();
  await expect(page).toHaveURL("/topics/engineering");
  expect((await page.goto("/learn/missing-lesson"))?.status()).toBe(404);
});
