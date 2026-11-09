import type { ExecutionTarget } from "../../lib/runs/types";

export interface LearningCategory {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly symbol: string;
  readonly planned: readonly string[];
}
export interface Lesson {
  readonly id: string;
  readonly version: string;
  readonly categoryId: string;
  readonly title: string;
  readonly question: string;
  readonly goal: string;
  readonly concepts: readonly string[];
  readonly targets: readonly ExecutionTarget[];
  readonly observe: string;
  readonly predictionQuestion: string;
  readonly predictions: readonly string[];
  readonly answer: number;
  readonly explanation: string;
  readonly flow: readonly string[];
  readonly takeaway: string;
  readonly nextQuestion: string;
  readonly nextLessonId: string;
  readonly reference: { readonly title: string; readonly url: string };
}
const mainTargets: readonly ExecutionTarget[] = [{ strategy: "sync", workerMode: null }, { strategy: "microtask", workerMode: null }];
const workerTargets: readonly ExecutionTarget[] = [{ strategy: "sync", workerMode: null }, { strategy: "worker", workerMode: "cold" }, { strategy: "worker", workerMode: "warm" }];

export const learningCategories: readonly LearningCategory[] = [
  { id: "javascript-runtime", title: "JavaScript 실행 모델", description: "코드는 언제, 어디에서 실행될까요? 화면이 멈추는 이유부터 알아봅니다.", symbol: "JS", planned: [] },
  { id: "parallelism", title: "병렬 처리와 데이터 전달", description: "계산을 다른 스레드로 옮길 때 얻는 것과 필요한 비용을 비교합니다.", symbol: "↗", planned: [] },
  { id: "algorithms", title: "알고리즘과 자료구조", description: "데이터 규모와 접근 방식이 작업량을 어떻게 바꾸는지 탐구합니다.", symbol: "O(n)", planned: ["정렬과 시간 복잡도", "배열 탐색과 인덱스"] },
  { id: "rendering", title: "브라우저 렌더링", description: "DOM 변경이 Layout과 Paint를 거쳐 화면이 되는 과정을 알아봅니다.", symbol: "▤", planned: ["Layout과 Paint", "레이아웃 스래싱"] },
  { id: "memory", title: "메모리 관리", description: "객체의 수명과 참조를 따라가며 자원이 남는 이유를 살펴봅니다.", symbol: "{}", planned: ["참조와 가비지 컬렉션", "이벤트 리스너와 자원 해제"] },
];

export const lessons: readonly Lesson[] = [
  {
    id: "main-thread", version: "1.0.0", categoryId: "javascript-runtime", title: "메인 스레드와 긴 작업",
    question: "계산하는 동안 왜 입력이 늦어질까요?", goal: "하나의 긴 JavaScript 작업이 입력 처리와 화면 갱신에 영향을 주는 이유를 설명할 수 있습니다.",
    concepts: ["메인 스레드", "Run to completion", "Long Task"], targets: mainTargets,
    observe: "동기·Promise 정렬 중 입력창과 화살표를 관찰하세요. 데이터가 작으면 멈춤을 느끼기 어려울 수 있습니다.",
    predictionQuestion: "긴 정렬이 실행되는 도중, 같은 메인 스레드에서 입력 핸들러도 실행될까요?",
    predictions: ["계산이 끝나야 실행될 수 있다", "계산 중간에 자동으로 끼어든다"], answer: 0,
    explanation: "하나의 JavaScript 작업은 실행을 마칠 때까지 이어집니다. 메인 스레드에서 긴 계산을 수행하면 같은 스레드의 입력 처리와 화면 갱신이 기다릴 수 있습니다. Promise 반응 콜백도 이 페이지의 메인 스레드를 사용합니다.",
    flow: ["입력 이벤트", "긴 정렬 작업", "다음 입력·화면 갱신 기회"],
    takeaway: "총 실행 시간뿐 아니라 메인 스레드를 오래 점유하는 작업이 있는지도 살펴보세요. Long Task는 입력 지연 자체를 측정한 값은 아닙니다.",
    nextQuestion: "그렇다면 Promise로 감싸면 이 기다림이 사라질까요?", nextLessonId: "microtasks",
    reference: { title: "MDN · JavaScript 실행 모델", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model#run-to-completion" },
  },
  {
    id: "microtasks", version: "1.0.0", categoryId: "javascript-runtime", title: "이벤트 루프와 Microtask",
    question: "Promise로 감싸면 화면 멈춤이 해결될까요?", goal: "비동기 예약과 별도 스레드 실행의 차이를 구분할 수 있습니다.",
    concepts: ["이벤트 루프", "Promise", "Microtask"], targets: mainTargets,
    observe: "같은 정렬을 즉시 실행하거나 Promise 반응 콜백에서 실행합니다. 입력 반응과 계산 시간을 각각 살펴보세요.",
    predictionQuestion: "이 페이지의 Promise.then 콜백에 넣은 정렬은 어디서 실행될까요?",
    predictions: ["별도 스레드에서 실행된다", "메인 스레드에서 실행된다"], answer: 1,
    explanation: "Promise 반응 콜백은 Microtask로 예약됩니다. 실행 시점이 달라져도 이 콜백의 계산이 Worker로 이동하지는 않습니다. Microtask 처리를 마치기 전에는 다음 작업이나 렌더링 기회로 넘어가지 못할 수 있어, 긴 계산을 감싸는 것만으로 화면 반응이 보장되지 않습니다.",
    flow: ["현재 작업", "Microtask의 정렬", "렌더링 기회·다음 작업"],
    takeaway: "비동기라는 이름만으로 CPU 작업의 병렬 실행을 기대하지 마세요. 실제 실행 위치와 메인 스레드 점유 구간을 확인해야 합니다.",
    nextQuestion: "계산 자체를 별도 스레드로 옮기면 무엇이 달라질까요?", nextLessonId: "web-workers",
    reference: { title: "MDN · Microtask 가이드", url: "https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide" },
  },
  {
    id: "web-workers", version: "1.0.0", categoryId: "parallelism", title: "Web Worker와 실행 위치",
    question: "계산을 다른 스레드로 옮기면 무엇이 달라질까요?", goal: "계산을 끝내는 시간과 메인 스레드의 반응을 별개로 해석할 수 있습니다.",
    concepts: ["Web Worker", "메시지 전달", "응답성"], targets: workerTargets,
    observe: "동기 정렬과 Worker 정렬 중 입력창·화살표를 비교하세요. Worker cold는 생성부터, warm은 준비된 Worker에 전송하기 직전부터 완료 시간을 셉니다.",
    predictionQuestion: "Worker로 옮기면 전체 완료 시간도 반드시 짧아질까요?",
    predictions: ["아니다. 전달과 준비 비용도 필요하다", "그렇다. 항상 더 빨라진다"], answer: 0,
    explanation: "Worker는 페이지와 다른 실행 환경에서 계산합니다. 결과는 메시지로 돌려받으며 DOM 갱신은 메인 스레드가 담당합니다. 계산 위치를 분리해도 메시지 전송·수신 등 메인 스레드 작업이 남으므로, Worker 사용이 전체 완료 시간 단축이나 모든 멈춤 제거를 보장하지는 않습니다.",
    flow: ["메인 스레드에서 전송", "Worker에서 계산", "결과 수신"],
    takeaway: "Worker는 CPU 작업의 실행 위치를 바꾸는 도구입니다. 전체 완료 시간과 입력 체험을 함께 보고 선택하세요. 여기서는 입력 지연의 정량 개선율을 측정하지 않습니다.",
    nextQuestion: "Worker 내부 계산보다 전체 완료 시간이 긴 이유는 무엇일까요?", nextLessonId: "worker-transfer",
    reference: { title: "MDN · Web Worker 사용하기", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers" },
  },
  {
    id: "worker-transfer", version: "1.0.0", categoryId: "parallelism", title: "데이터 전달과 Worker 수명",
    question: "Worker 계산은 끝났는데 왜 결과는 더 늦게 올까요?", goal: "Worker 내부 계산과 전체 완료의 측정 경계를 구분하고 cold/warm 결과를 해석할 수 있습니다.",
    concepts: ["Structured clone", "Cold / Warm", "완료 시간"], targets: workerTargets,
    observe: "계산 시간과 전체 완료 시간을 전환해서 보세요. 같은 객체 배열을 structured clone으로 보내고 정렬 결과 배열을 돌려받습니다. Transferable이나 공유 메모리 비교는 하지 않습니다.",
    predictionQuestion: "전체 완료 시간에서 계산 시간을 빼면 순수 복사 시간일까요?",
    predictions: ["그렇다. 모두 데이터 복사 시간이다", "아니다. 여러 부가 비용이 섞인다"], answer: 1,
    explanation: "이 실험은 객체 배열을 메시지로 주고받습니다. cold 완료에는 Worker 생성·준비도 포함되며 warm 완료는 준비된 Worker에 전송하기 직전부터 셉니다. 내부 계산 밖에는 직렬화·전달·큐 대기·콜백 등 여러 비용이 있으므로 두 시간의 차이를 순수 복사 비용으로 볼 수 없습니다.",
    flow: ["생성·준비 (cold)", "입력 전달 → 계산", "결과 전달·수신"],
    takeaway: "같은 측정 경계끼리 비교하세요. warm도 메시지 전달 비용은 남고, 한 번의 실행에서 더 짧았다고 모든 환경에서 같은 결과를 보장하지 않습니다.",
    nextQuestion: "실행 위치가 달라지면 화면 반응은 어떻게 달라졌나요?", nextLessonId: "web-workers",
    reference: { title: "MDN · Worker 데이터 전달", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers#transferring_data_to_and_from_workers_further_details" },
  },
];
export const getCategory = (id: string) => learningCategories.find((category) => category.id === id);
export const getLesson = (id: string) => lessons.find((lesson) => lesson.id === id);
export const lessonPath = (id: string) => `/learn/${id}`;
