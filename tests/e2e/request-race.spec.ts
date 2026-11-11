import { expect, test } from "@playwright/test";

test("티켓팅 설계에서 요청 경쟁을 실행하고 최신 의도·무시·취소를 비교한다", async ({ page }) => {
  await page.clock.install();
  await page.goto("/scenarios#ticketing");
  await page.getByRole("link", { name: "요청 경쟁 직접 실험", exact: false }).click();
  await expect(page).toHaveURL("/practice/ticketing-requests");
  await page.getByLabel("예상 메모").fill("일요일을 선택했지만 토요일이 덮어쓸 것 같다");
  await page.getByRole("button", { name: "토요일 → 일요일 빠르게 선택" }).click();
  await page.clock.runFor(350);
  for (const strategy of ["naive", "latest", "cancel"]) await expect(page.getByTestId(`race-${strategy}`).getByTestId("race-result")).toContainText("일요일 · 34석 · 요청 #2");
  await page.clock.runFor(1300);
  await expect(page.getByTestId("race-naive").getByTestId("race-result")).toContainText("토요일 · 12석 · 요청 #1");
  await expect(page.getByTestId("race-naive").getByTestId("race-match")).toContainText("선택과 다른 날짜");
  await expect(page.getByTestId("race-latest")).toContainText("오래된 응답 무시");
  await expect(page.getByTestId("race-cancel")).toContainText("요청 취소");
  for (const strategy of ["latest", "cancel"]) await expect(page.getByTestId(`race-${strategy}`).getByTestId("race-result")).toContainText("일요일 · 34석 · 요청 #2");
  await expect(page.getByLabel("예상 메모")).toHaveValue("일요일을 선택했지만 토요일이 덮어쓸 것 같다");
  await page.getByRole("radio", { name: "화면의 응답 취소와 서버의 처리 보장은 별개다" }).check();
  await expect(page.getByRole("status").last()).toContainText("로컬 타이머의 취소만 확인");
  await page.screenshot({ path: "test-results/request-race-desktop.png", fullPage: true });
  await page.getByRole("button", { name: "전체 초기화" }).click();
  await expect(page.getByLabel("예상 메모")).toHaveValue("");
  await expect(page.getByRole("radio").last()).not.toBeChecked();
  await expect(page.locator(".race-timeline li")).toHaveCount(0);
});

test("지연 조건 변경·초기화·이탈 후 이전 요청 없이 재시도한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto("/practice/ticketing-requests");
  await page.getByRole("button", { name: "토요일 선택", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("토요일 응답 지연 시간").selectOption("300");
  await page.clock.runFor(1600);
  await expect(page.locator(".race-timeline li")).toHaveCount(0);
  await page.getByLabel("일요일 응답 지연 시간").selectOption("1500");
  await page.getByRole("button", { name: "토요일 → 일요일 빠르게 선택" }).click();
  await page.clock.runFor(1600);
  for (const strategy of ["naive", "latest", "cancel"]) await expect(page.getByTestId(`race-${strategy}`).getByTestId("race-result")).toContainText("일요일");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/request-race-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "토요일 선택", exact: true }).click();
  await page.getByRole("link", { name: "← 티켓팅 설계 판단으로" }).click();
  await page.getByRole("link", { name: "요청 경쟁 직접 실험", exact: false }).click();
  await page.clock.runFor(1600);
  await expect(page.locator(".race-timeline li")).toHaveCount(0);
  await expect(page.getByTestId("race-naive").getByTestId("race-result")).toContainText("아직 받은 응답이 없습니다");
});

for (const path of ["chatbot-stream", "booking-boundaries"]) {
  test(`${path}: 설계 판단 네 장면을 읽고 선택·재도전한다`, async ({ page }) => {
    await page.goto(`/scenarios/${path}`);
    for (let index = 0; index < 4; index++) {
      const options = page.locator(".scenario-options button");
      await options.last().click();
      await expect(page.getByTestId("scenario-feedback")).toBeVisible();
      await options.first().click();
      await expect(options.first()).toHaveAttribute("aria-pressed", "true");
      if (index < 3) await page.getByRole("button", { name: "다음 질문" }).click();
    }
    await expect(page.locator(".scenario-debrief")).toBeVisible();
    await page.getByRole("button", { name: "처음부터 다시 풀기" }).click();
    await expect(page.getByRole("button", { name: "다음 질문" })).toBeDisabled();
    await expect(page.locator(".scenario-debrief")).toHaveCount(0);
  });
}
