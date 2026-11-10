export const expectedOutput = ["A", "C", "B"] as const;

export const quizChoices = [
  { label: "A → B → C", reason: "위에서 아래로 읽은 순서와 예약된 콜백이 실행되는 시점을 구분해 보세요. then 안의 B는 예약되고, 현재 코드의 C가 먼저 실행됩니다." },
  { label: "A → C → B", reason: "예상과 같아요. A를 출력하고 B를 예약한 뒤 C를 출력합니다. 현재 코드가 끝나면 예약된 Promise 콜백이 B를 출력합니다." },
  { label: "B → A → C", reason: "Promise 콜백이 현재 실행 중인 코드를 앞질러 실행되지는 않습니다. A와 C가 먼저 실행되고, 현재 코드가 끝난 뒤 B가 실행됩니다." },
] as const;

export interface QuizStep {
  title: string;
  description: string;
  lines: readonly number[];
  current: string;
  queued: readonly string[];
  outputCount: number;
}

// Teaching states, not observed browser internals. Real output is collected
// separately by microtaskExample, and this model does not represent durations.
export const quizSteps: readonly QuizStep[] = [
  { title: "코드 실행 전", description: "log는 출력값을 화면의 콘솔에 모으는 함수입니다. 이제 예제 함수를 호출합니다.", lines: [1], current: "예제 함수 호출", queued: [], outputCount: 0 },
  { title: "A를 먼저 출력", description: "현재 코드에서 log(\"A\")를 바로 실행합니다.", lines: [2], current: "A 출력", queued: [], outputCount: 1 },
  { title: "B는 지금 실행하지 않고 예약", description: "이미 이행된 Promise의 then에 등록한 콜백은 Microtask로 예약됩니다. 콜백을 다른 스레드로 옮긴 것은 아닙니다.", lines: [3], current: "then 콜백 예약", queued: ["B 출력 콜백"], outputCount: 1 },
  { title: "현재 코드의 C를 출력", description: "예약된 콜백을 기다리지 않고 다음 줄로 갑니다. B보다 C가 먼저 출력됩니다.", lines: [6], current: "C 출력", queued: ["B 출력 콜백"], outputCount: 2 },
  { title: "현재 코드가 끝나고 B를 출력", description: "현재 실행이 끝난 뒤 Microtask를 처리합니다. 같은 메인 스레드에서 예약된 콜백을 실행합니다.", lines: [4], current: "B 출력 콜백 실행", queued: [], outputCount: 3 },
  { title: "최종 출력 A → C → B", description: "예약은 실행 시점을 바꿉니다. 이 순서만으로 화면이 그려지는 시점이나 입력 지연을 측정한 것은 아닙니다.", lines: [], current: "예제 처리 완료", queued: [], outputCount: 3 },
];
