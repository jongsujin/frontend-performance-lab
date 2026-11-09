import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import type { RunRecord } from "../../src/lib/runs/types";
import { summarizeSamples } from "../../src/lib/measurement/statistics";

async function run(page: Page): Promise<RunRecord> {
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  await expect(page.getByTestId("run-state")).toHaveText("실행 상태: completed", { timeout: 15000 });
  await expect(page.getByTestId("save-state")).toContainText("저장했습니다");
  return JSON.parse(await page.getByTestId("run-record").textContent() || "null");
}
async function prepare(page: Page) {
  await page.goto("/experiments/main-thread");
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
}
async function content(download: import("@playwright/test").Download): Promise<string> { return readFile((await download.path())!, "utf8"); }

test("결과 통계→저장→새로고침→상세→비교→내보내기→삭제", async ({ page }) => {
  await prepare(page);
  const first = await run(page);
  expect(first.summary).toEqual(summarizeSamples(first.samples, first.conditions.targets));
  const stats = page.getByTestId("statistics-table");
  await expect(stats.locator("tbody tr")).toHaveCount(4);
  await expect(stats.locator("tbody tr").first()).toContainText(first.summary[0].computeMs.value!.median.toFixed(2));
  const jsonEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSON 다운로드", exact: true }).click();
  const json = JSON.parse(await content(await jsonEvent));
  expect(json).toEqual(first); expect(json.events).toBeUndefined();
  const csvEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV 다운로드", exact: true }).click();
  const csv = await content(await csvEvent);
  expect(csv).toContain('"completion_ms"'); expect(csv).toContain(first.runId);
  expect(csv.split("\r\n")).toHaveLength(first.samples.length + 2);
  const second = await run(page);
  await page.getByRole("link", { name: "실행 기록 보기", exact: false }).click();
  await expect(page.getByTestId("history-entry")).toHaveCount(2);
  await page.reload();
  await expect(page.getByTestId("history-entry")).toHaveCount(2);
  const card = page.getByTestId("history-entry").filter({ hasText: first.runId });
  await card.getByRole("button", { name: "상세 보기" }).click();
  expect(JSON.parse(await page.getByTestId("history-record").textContent() || "null")).toEqual(first);
  await page.getByRole("checkbox", { name: `기록 선택 ${first.runId}` }).check();
  await page.getByRole("checkbox", { name: `기록 선택 ${second.runId}` }).check();
  await expect(page.getByRole("region", { name: "선택 기록 비교" })).toContainText("기록된 조건과 환경이 같습니다");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/history-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await card.getByRole("button", { name: "이 기록 삭제", exact: true }).click();
  await expect(page.getByTestId("history-entry")).toHaveCount(1);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "모든 기록 삭제", exact: true }).click();
  await expect(page.getByTestId("history-entry")).toHaveCount(0);
  await expect(page.getByText("저장된 실행 기록이 없습니다.", { exact: false })).toBeVisible();
});

test("저장소 실패 시 현재 결과를 보존하고 JSON을 다운로드한다", async ({ page }) => {
  await page.addInitScript(() => { indexedDB.open = () => { throw new DOMException("Simulated quota exceeded", "QuotaExceededError"); }; });
  await prepare(page);
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  await expect(page.getByTestId("run-state")).toHaveText("실행 상태: completed");
  await expect(page.getByTestId("save-state")).toContainText("현재 결과는 유지됩니다");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSON 다운로드", exact: true }).click();
  const parsed = JSON.parse(await content(await download));
  expect(parsed.samples).toHaveLength(24);
  await page.goto("/runs");
  await expect(page.getByRole("alert").filter({ hasText: "불러오지 못했습니다" })).toContainText("불러오지 못했습니다");
});

test("미지원 미래 기록은 보존·다운로드하고 집계에서 제외한다", async ({ page }) => {
  await prepare(page); await run(page);
  const future = { runId: "future-run", schemaVersion: 99, keep: { original: true } };
  await page.evaluate(async (raw) => {
    await new Promise<void>((resolve, reject) => { const request = indexedDB.open("frontend-performance-lab", 1); request.onerror = () => reject(request.error); request.onsuccess = () => { const db = request.result; const tx = db.transaction("runs", "readwrite"); tx.objectStore("runs").put(raw); tx.oncomplete = () => { db.close(); resolve(); }; }; });
  }, future);
  await page.goto("/runs");
  await expect(page.getByTestId("unknown-entry")).toContainText("미지원 실행 기록 버전 99");
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "원본 JSON 다운로드", exact: true }).click();
  expect(JSON.parse(await content(await download))).toEqual(future);
  await page.reload();
  await expect(page.getByTestId("unknown-entry")).toHaveCount(1);
});

test("다른 환경·버전 기록은 동일 조건 비교에 섞지 않는다", async ({ page }) => {
  await prepare(page); const source = await run(page);
  await page.evaluate(async (raw) => {
    await new Promise<void>((resolve, reject) => { const request = indexedDB.open("frontend-performance-lab", 1); request.onerror = () => reject(request.error); request.onsuccess = () => { const db = request.result; const tx = db.transaction("runs", "readwrite"); tx.objectStore("runs").put({ ...raw, runId: "other-version", experimentVersion: "2.0.0", environment: { ...raw.environment, devtools: "open" } }); tx.oncomplete = () => { db.close(); resolve(); }; }; });
  }, source);
  await page.goto("/runs");
  await page.getByRole("checkbox", { name: `기록 선택 ${source.runId}` }).check();
  await page.getByRole("checkbox", { name: "기록 선택 other-version" }).check();
  await expect(page.getByRole("region", { name: "선택 기록 비교" })).toContainText("동일 조건 비교 불가: 실험 버전, 환경");
});
