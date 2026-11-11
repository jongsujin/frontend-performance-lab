import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("홈에서 React 실습: 실제 독립 업데이트, 반복, 선택 예상과 초기화", async ({ page }) => {
  await page.goto("/");
  await page.locator('a[href="/topics/react"]').click();
  await expect(page).toHaveURL("/topics/react");
  await expect(page.getByText("준비 중", { exact: true })).toHaveCount(0);
  await page.locator('a[href="/practice/react-state"]').click();
  await expect(page).toHaveURL(/\/practice\/react-state$/);
  await expect(page.getByTestId("explanation")).toHaveCount(0);
  const replace = page.getByTestId("counter-replace");
  const updater = page.getByTestId("counter-updater");
  const actualSource = readFileSync("src/features/learning/state-practice/updates.ts", "utf8");
  for (const [panel, name] of [[replace, "replaceThree"], [updater, "updateThree"]] as const) {
    const body = actualSource.split(`export function ${name}`)[1].split("{\n")[1].split("\n}")[0];
    await expect(panel.getByTestId("panel-source")).toHaveText(body.trim().split("\n").map((line) => line.trim()).join("\n"));
  }
  // No prediction is required; the other counter must stay unchanged.
  await replace.getByRole("button").click();
  await expect(replace.getByTestId("count")).toHaveText("1");
  await expect(updater.getByTestId("count")).toHaveText("0");
  await expect(replace.getByRole("status")).toContainText("선택하지 않음");
  await expect(updater.getByTestId("explanation")).toHaveCount(0);
  await updater.getByRole("button").click();
  await expect(updater.getByTestId("count")).toHaveText("3");
  await expect(replace.getByTestId("observation")).toContainText("이전 0개 → 이후 1개");
  await expect(updater.getByTestId("observation")).toContainText("이전 0개 → 이후 3개");
  await expect(replace.getByTestId("substitution")).toHaveText(Array(3).fill("setCount(0 + 1); // 1로 바꾸기").join("\n"));
  await expect(updater.getByTestId("substitution")).toHaveText("0 + 1 → 1\n1 + 1 → 2\n2 + 1 → 3");
  await replace.getByRole("spinbutton").fill("4");
  await updater.getByRole("spinbutton").fill("6");
  await replace.getByRole("button").click();
  await updater.getByRole("button").click();
  await expect(replace.getByTestId("count")).toHaveText("2");
  await expect(updater.getByTestId("count")).toHaveText("6");
  await expect(replace.getByTestId("observation")).toContainText("2회 실행 · 이전 1개 → 이후 2개");
  await expect(updater.getByTestId("observation")).toContainText("2회 실행 · 이전 3개 → 이후 6개");
  await expect(replace.getByRole("status")).toContainText("예상한 수량과 다릅니다");
  await expect(updater.getByRole("status")).toContainText("예상한 수량과 일치합니다");
  await expect(replace.getByTestId("substitution")).toHaveText(Array(3).fill("setCount(1 + 1); // 2로 바꾸기").join("\n"));
  await expect(updater.getByTestId("substitution")).toHaveText("3 + 1 → 4\n4 + 1 → 5\n5 + 1 → 6");
  // Editing a future prediction must not rewrite the observed attempt.
  await updater.getByRole("spinbutton").fill("99");
  await expect(updater.getByRole("status")).toContainText("실행 당시 예상: 6개");
  await page.getByRole("radio").first().check();
  await expect(page.getByRole("status").filter({ hasText: "두 값 모두" })).toBeVisible();
  await page.getByRole("radio").last().check();
  await expect(page.getByRole("status").filter({ hasText: "원리와 연결했어요" })).toBeVisible();
  await page.getByRole("button", { name: "적용 질문 다시 풀기" }).click();
  await expect(page.getByRole("radio").last()).not.toBeChecked();
  await page.getByRole("radio").last().check();
  await page.getByRole("button", { name: "모두 0으로 초기화" }).click();
  for (const panel of [replace, updater]) {
    await expect(panel.getByTestId("count")).toHaveText("0");
    await expect(panel.getByRole("spinbutton")).toHaveValue("");
    await expect(panel.getByTestId("observation")).toHaveCount(0);
  }
  await expect(page.getByTestId("explanation")).toHaveCount(0);
  await expect(page.getByRole("radio")).toHaveCount(0);
  await replace.getByRole("button").click();
  await updater.getByRole("button").click();
  await expect(replace.getByTestId("count")).toHaveText("1");
  await expect(updater.getByTestId("count")).toHaveText("3");
  await page.getByText("실제로 실행하는 코드 보기", { exact: true }).click();
  await expect(page.getByTestId("state-practice-source")).toHaveText(readFileSync("src/features/learning/state-practice/updates.ts", "utf8"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/react-state-desktop.png", fullPage: true });
  await page.reload();
  await expect(replace.getByTestId("count")).toHaveText("0");
  await expect(updater.getByTestId("count")).toHaveText("0");
});

test("390px 직접 진입: 키보드 단계 이동·실행·초기화와 넘침 없는 코드", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/practice/react-state");
  await page.getByRole("link", { name: "장바구니 상황에 적용하기" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#state-scenario")).toBeFocused();
  await page.getByRole("link", { name: "실제 버튼으로 확인하기" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#state-execution")).toBeFocused();
  const replace = page.getByTestId("counter-replace");
  const updater = page.getByTestId("counter-updater");
  await replace.getByRole("spinbutton").focus();
  await page.keyboard.press("Tab");
  await expect(replace.getByRole("button")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(replace.getByTestId("count")).toHaveText("1");
  await updater.getByRole("button").focus();
  await page.keyboard.press("Space");
  await expect(updater.getByTestId("count")).toHaveText("3");
  await page.getByText("실제로 실행하는 코드 보기", { exact: true }).click();
  await expect(page.getByTestId("state-practice-source")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/react-state-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "모두 0으로 초기화" }).focus();
  await page.keyboard.press("Enter");
  await expect(replace.getByTestId("count")).toHaveText("0");
  await expect(updater.getByTestId("count")).toHaveText("0");
});


test("상태 개념 노트의 읽기 예제에서 실제 동작 실습으로 이동한다", async ({ page }) => {
  await page.goto("/notes/react-state-snapshot");
  await expect(page.getByText("동작을 설명하는 읽기 전용 예제입니다.", { exact: true })).toBeVisible();
  await page.getByRole("region", { name: "직접 실행해 보기" }).getByRole("link", { name: "상태 스냅샷과 업데이트 대기열 · 동작 실습" }).click();
  await expect(page).toHaveURL("/practice/react-state");
  const replace = page.getByTestId("counter-replace");
  const updater = page.getByTestId("counter-updater");
  await replace.getByRole("button").click();
  await updater.getByRole("button").click();
  await expect(replace.getByTestId("count")).toHaveText("1");
  await expect(updater.getByTestId("count")).toHaveText("3");
});
