import { expect, test } from "@playwright/test";
import { generateDataset, GENERATOR_VERSION } from "../../src/lib/dataset/generate";
import { filterEvents, sortEvents, summarizeEvents } from "../../src/lib/dataset/operations";

const base = "/experiments/main-thread";
async function ready(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "데이터 탐색", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
}

test("실제 준비 Worker와 100행 페이지·전체 집계·조건 적용", async ({ page }) => {
  await page.goto("/");
  await page.getByText("전체 실행 비교와 분석 자료", { exact: true }).click();
  await page.getByRole("link", { name: "데이터 탐색 시작" }).click();
  await ready(page);
  await expect(page.locator("tbody tr")).toHaveCount(100);
  await expect(page.getByTestId("filtered-count")).toHaveText("10,000건");
  const source = generateDataset({ generatorVersion: GENERATOR_VERSION, seed: 42, count: 10_000 });
  const expected = sortEvents(source, { field: "timestamp", direction: "desc" });
  await expect(page.locator("tbody tr").first().locator("td").first()).toHaveText(expected[0].id);
  await page.screenshot({ path: "test-results/dashboard-desktop.png", fullPage: true });
  const summary = summarizeEvents(source);
  for (const type of ["page_view", "click", "purchase"] as const) {
    await expect(page.getByTestId(`count-${type}`)).toHaveText(`${summary[type].toLocaleString("ko-KR")}건`);
  }
  await page.getByRole("button", { name: "다음 페이지" }).click();
  await expect(page.getByTestId("page-number")).toHaveText("2 / 100 페이지");
  await expect(page.locator("tbody tr").first().locator("td").first()).toHaveText(expected[100].id);
  await page.getByLabel("이벤트 유형", { exact: true }).selectOption("purchase");
  await page.getByLabel("정렬 기준", { exact: true }).selectOption("duration");
  await page.getByLabel("정렬 방향", { exact: true }).selectOption("asc");
  await page.getByRole("button", { name: "조건 적용", exact: true }).click();
  const purchases = sortEvents(filterEvents(source, { search: "", eventType: "purchase" }), { field: "duration", direction: "asc" });
  await expect(page.getByTestId("page-number")).toHaveText(`1 / ${Math.ceil(purchases.length / 100)} 페이지`);
  await expect(page.getByTestId("filtered-count")).toHaveText(`${purchases.length.toLocaleString("ko-KR")}건`);
  await expect(page.locator("tbody tr").first().locator("td").first()).toHaveText(purchases[0].id);
  await page.getByLabel("사용자 검색").fill("missing-user");
  await page.getByRole("button", { name: "조건 적용", exact: true }).click();
  await expect(page.getByText("일치하는 이벤트가 없습니다.", { exact: false })).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(0);
  await expect(page.getByTestId("filtered-count")).toHaveText("0건");
  await expect(page.getByRole("button", { name: "다음 페이지" })).toBeDisabled();
});

test("규모·seed 변경은 이전 Worker를 종료하고 페이지 이탈 시 정리한다", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    const counts = { created: 0, terminated: 0, active: 0 };
    Object.assign(window, { workerCounts: counts });
    window.Worker = class extends NativeWorker {
      private ended = false;
      constructor(url: string | URL, options?: WorkerOptions) { super(url, options); counts.created++; counts.active++; }
      terminate() { if (!this.ended) { this.ended = true; counts.terminated++; counts.active--; } super.terminate(); }
    };
  });
  await page.goto(base);
  await ready(page);
  await page.getByLabel("데이터 규모").selectOption("100000");
  await page.getByText("재현 설정", { exact: true }).click();
  await page.getByLabel("Seed", { exact: true }).fill("43");
  await page.getByRole("button", { name: "조건 적용", exact: true }).click();
  await ready(page);
  await expect(page.getByTestId("filtered-count")).toHaveText("100,000건");
  await expect(page.locator("tbody tr")).toHaveCount(100);
  await expect(page.getByRole("status").filter({ hasText: "seed 43" })).toBeVisible();
  await page.getByRole("link", { name: "실험실 홈", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { workerCounts: { created: number; terminated: number; active: number } }).workerCounts)).toEqual({ created: 2, terminated: 2, active: 0 });
});

test("Worker 시작 실패를 표시하고 재시도할 수 있다", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    let first = true;
    window.Worker = class extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        if (first) { first = false; throw new Error("Simulated constructor failure"); }
        super(url, options);
      }
    };
  });
  await page.goto(base);
  await expect(page.getByRole("alert").filter({ hasText: "시작하지 못했습니다" })).toContainText("시작하지 못했습니다");
  await page.getByRole("button", { name: "데이터 준비 재시도" }).click();
  await ready(page);
  await expect(page.locator("tbody tr")).toHaveCount(100);
});

test("100만 건 링크는 추가 선택 후에만 준비하고 100행만 표시한다", async ({ page }) => {
  await page.goto(`${base}?count=1000000`);
  await expect(page.getByRole("button", { name: "100만 건 준비 시작" })).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(0);
  await page.getByRole("button", { name: "100만 건 준비 시작" }).click();
  await ready(page);
  await expect(page.getByTestId("filtered-count")).toHaveText("1,000,000건");
  await expect(page.locator("tbody tr")).toHaveCount(100);
});

test("모바일에서 조건 입력과 테이블의 가로 스크롤을 사용할 수 있다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  await ready(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("region", { name: "이벤트 목록", exact: false }).focus();
  await expect(page.getByRole("region", { name: "이벤트 목록", exact: false })).toBeFocused();
  await page.screenshot({ path: "test-results/dashboard-mobile.png", fullPage: true });
});
