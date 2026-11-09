import { expect, test, type Page } from "@playwright/test";
import type { RunRecord } from "../../src/lib/runs/types";
import { writeFile } from "node:fs/promises";

async function prepare(page: Page, query = "") {
  await page.goto(`/experiments/main-thread${query}`);
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
}
async function record(page: Page, timeout = 15_000): Promise<RunRecord> {
  await expect(page.getByTestId("run-state")).toHaveText("측정 완료", { timeout });
  return JSON.parse(await page.getByTestId("run-record").textContent() || "null");
}

test("production Worker cold/warm과 두 메인 스레드 전략은 같은 결과로 완료한다", async ({ page }) => {
  await prepare(page);
  await page.getByText("측정 환경 설정", { exact: false }).click();
  await page.getByLabel("기기 설명", { exact: true }).fill("browser test device");
  await page.getByLabel("DevTools 상태", { exact: true }).selectOption("closed");
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  await expect(page.getByRole("button", { name: "조건 적용", exact: true })).toBeDisabled();
  const result = await record(page);
  expect(result.status).toBe("completed");
  expect(result.samples).toHaveLength(24);
  expect(result.samples.every((sample) => sample.status === "completed" && sample.resultMatches)).toBe(true);
  expect(result.samples.filter((sample) => sample.phase === "measurement")).toHaveLength(20);
  expect(result.environment.deviceDescription).toBe("browser test device");
  expect(result.environment.devtools).toBe("closed");
  expect(result.environment.buildMode).toBe("production");
  expect(result.buildCommit.status).toBe("collected");
  for (const sample of result.samples) {
    expect(sample.timings.compute.status).toBe("collected");
    expect(sample.timings.completion.status).toBe("collected");
    expect(sample.timings.render.value).toBeNull();
    expect(sample.longTasks.status).toBe("collected");
    expect(sample.contaminationReasons).toEqual([]);
  }
  await expect(page.getByRole("button", { name: "조건 적용", exact: true })).toBeEnabled();
  expect(await page.evaluate(() => performance.getEntriesByType("measure").filter((entry) => entry.name.startsWith("fpl/")).length)).toBe(0);
});

test("미지원 Long Tasks는 null과 사유로 기록하고 다음 실행도 가능하다", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window.PerformanceObserver, "supportedEntryTypes", { value: [] }); });
  await prepare(page);
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
    const result = await record(page);
    expect(result.samples.every((sample) => sample.longTasks.status === "unsupported" && sample.longTasks.value === null && !!sample.longTasks.reason)).toBe(true);
  }
});

test("진행 중 중복 실행을 막고 중단 뒤 다시 실행할 수 있다", async ({ page }) => {
  await prepare(page);
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  await page.getByRole("button", { name: "실행 중단", exact: true }).click();
  await expect(page.getByTestId("run-state")).toHaveText("실행 중단");
  expect(JSON.parse(await page.getByTestId("run-record").textContent() || "null").status).toBe("cancelled");
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  expect((await record(page)).status).toBe("completed");
});

test("visibilitychange 표본은 원본을 보존하고 유효 표본에서 제외한다", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeObserver = window.PerformanceObserver;
    window.PerformanceObserver = class extends NativeObserver {
      constructor(callback: PerformanceObserverCallback) { super(callback); document.dispatchEvent(new Event("visibilitychange")); }
    };
  });
  await prepare(page);
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  const result = await record(page);
  expect(result.samples).toHaveLength(24);
  expect(result.samples.every((sample) => sample.contaminationReasons.includes("visibility-change"))).toBe(true);
  await expect(page.getByTestId("run-result")).toContainText("유효 측정 표본 0개");
});

test("정렬 Worker 시작 실패를 기록하고 새 실행에서 복구한다", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    let created = 0;
    window.Worker = class extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        if (++created === 2) throw new Error("Simulated sort Worker startup failure");
        super(url, options);
      }
    };
  });
  await prepare(page);
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  await expect(page.getByTestId("run-state")).toHaveText("실행 실패");
  const failed = JSON.parse(await page.getByTestId("run-record").textContent() || "null") as RunRecord;
  expect(failed.samples.at(-1)?.status).toBe("failed");
  expect(failed.samples.at(-1)?.timings.compute.value).toBeNull();
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  expect((await record(page)).status).toBe("completed");
});

test("Chrome trace의 User Timing 구간과 저장한 표본 duration을 대조한다", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Chrome trace requires CDP");
  const session = await page.context().newCDPSession(page);
  test.setTimeout(120_000);
  await page.goto("/experiments/main-thread?count=1000000");
  await page.getByRole("button", { name: "100만 건 준비 시작" }).click();
  await expect(page.getByRole("status").filter({ hasText: "데이터 준비 완료" })).toBeVisible();
  await session.send("Tracing.start", { categories: "toplevel,devtools.timeline,blink.user_timing", transferMode: "ReturnAsStream" });
  await page.getByRole("button", { name: "네 조건 비교 실행" }).click();
  const result = await record(page, 90_000);
  await writeFile("test-results/execution-run.json", JSON.stringify(result, null, 2));
  const complete = new Promise<{ stream: string }>((resolve, reject) => session.once("Tracing.tracingComplete", (value) => value.stream ? resolve({ stream: value.stream }) : reject(new Error("Missing trace stream"))));
  await session.send("Tracing.end");
  const { stream } = await complete;
  let source = "";
  for (;;) {
    const part = await session.send("IO.read", { handle: stream });
    source += part.base64Encoded ? Buffer.from(part.data, "base64").toString() : part.data;
    if (part.eof) break;
  }
  await session.send("IO.close", { handle: stream });
  await writeFile("test-results/execution-chrome-trace.json", source);
  const trace = JSON.parse(source) as { traceEvents: { name: string; ph: string; ts: number; pid: number; tid: number; dur?: number; id2?: { local?: string } }[] };
  const measures = trace.traceEvents.filter((entry) => entry.name.startsWith(`fpl/${result.runId}/`));
  expect(measures.length).toBeGreaterThan(0);
  for (const sample of result.samples) {
    const name = `fpl/${result.runId}/${sample.sampleId}/completion`;
    const entries = measures.filter((entry) => entry.name === name);
    const begin = entries.find((entry) => entry.ph === "b");
    const end = entries.find((entry) => entry.ph === "e");
    expect(begin, name).toBeTruthy(); expect(end, name).toBeTruthy();
    const traceMs = (end!.ts - begin!.ts) / 1000;
    // Serialization precision tolerance, never a performance pass threshold.
    expect(Math.abs(traceMs - sample.timings.completion.value!)).toBeLessThan(0.1);
    // Trace top-level tasks can include browser/native work not surfaced by the
    // Long Tasks API. Bound observed durations by the overlapping main thread
    // tasks; never add Worker thread task durations to the main-thread metric.
    const tasks = trace.traceEvents.filter((entry) => entry.name === "ThreadControllerImpl::RunTask" && entry.pid === begin!.pid && entry.tid === begin!.tid &&
      entry.ts < end!.ts && entry.ts + (entry.dur ?? 0) > begin!.ts);
    if (sample.longTasks.status === "collected") {
      expect(sample.longTasks.value.count).toBeLessThanOrEqual(tasks.length);
      const traceTaskMs = tasks.reduce((sum, entry) => sum + (entry.dur ?? 0) / 1000, 0);
      expect(sample.longTasks.value.totalDurationMs).toBeLessThanOrEqual(traceTaskMs + tasks.length * 2);
    }
  }
  await session.detach();
});
