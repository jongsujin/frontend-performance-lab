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
  readonly teaching: { readonly title: string; readonly paragraphs: readonly string[]; readonly example: string };
  readonly scenario: { readonly situation: string; readonly change: string; readonly fixed: string; readonly evidence: string };
  readonly transfer: { readonly question: string; readonly choices: readonly { readonly text: string; readonly feedback: string }[]; readonly answer: number };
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
  { id: "react", title: "React 상태와 렌더링", description: "렌더마다 고정된 상태와 업데이트 대기열을 작은 동작 실습으로 이해합니다.", symbol: "R", planned: [] },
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

    teaching: { title: "메인 스레드는 하던 JavaScript를 끝낸 뒤 다음 일을 합니다", paragraphs: ["버튼의 이벤트 핸들러, 많은 JavaScript 계산, 화면 갱신을 조율하는 일은 메인 스레드를 공유합니다. 실행 중인 JavaScript는 다음 입력이 왔다고 자동으로 중간에 멈추지 않습니다. 이를 run to completion이라고 합니다.", "그래서 작업 하나가 길어지면 입력 이벤트가 도착해도 핸들러의 실행 기회가 늦어질 수 있습니다. Long Task는 메인 스레드에서 50ms를 넘긴 작업의 관측이며, 사용자가 기다린 입력 지연 시간 자체는 아닙니다."], example: "검색 버튼을 누른 뒤 큰 목록을 한 번에 정렬한다면, 그 사이 입력한 글자의 처리가 계산 뒤로 밀릴 수 있습니다." },
    scenario: { situation: "이벤트 분석 화면에서 정렬하는 동안에도 메모를 입력해야 한다고 가정해 보세요.", change: "실행 방식: 동기 정렬 ↔ Promise 콜백 정렬. 둘 다 메인 스레드에서 계산합니다.", fixed: "같은 규모·seed의 전체 이벤트와 정렬 기준, 워밍업·측정 횟수. 탐색 필터는 측정 입력을 줄이지 않습니다.", evidence: "실행 중 입력창·화살표를 관찰하고, 완료 후 계산 시간과 지원되는 Long Task 관측을 확인하세요. 1만 건에서는 작업이 짧아 멈춤이 눈에 띄지 않을 수 있습니다." },
    transfer: { question: "작은 데이터에서 입력이 매끄러웠습니다. 다음 설명 중 타당한 것은 무엇일까요?", choices: [{ text: "작업이 짧으면 기다림이 눈에 띄지 않을 수 있다", feedback: "맞습니다. 체감이 없었다는 사실은 메인 스레드의 실행 원리를 바꾸지 않습니다. 규모만 늘려 같은 조건에서 다시 관찰해 보세요." }, { text: "입력이 매끄러우면 계산은 별도 스레드에서 실행됐다", feedback: "체감만으로 실행 위치를 판단할 수 없습니다. 짧은 메인 스레드 작업도 매끄럽게 느껴질 수 있습니다. 실행 코드와 작업 길이를 함께 확인하세요." }], answer: 0 },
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

    teaching: { title: "비동기 예약은 실행 위치를 옮기는 일이 아닙니다", paragraphs: ["Promise.then은 콜백을 지금 호출하는 대신 Microtask로 예약합니다. 현재 작업이 끝나면 Microtask 대기열을 처리하며, 이 페이지의 콜백은 여전히 메인 스레드에서 실행됩니다.", "Microtask 대기열은 다음 작업이나 렌더링 기회로 넘어가기 전에 처리됩니다. 따라서 긴 정렬을 then 안에 넣어도 계산 중간에 화면을 그릴 기회를 자동으로 만드는 것은 아닙니다."], example: "‘잠시 뒤에 정렬하자’라고 예약하는 것과 ‘다른 직원에게 정렬을 맡기자’는 다릅니다. Promise는 전자이고 Worker가 후자에 해당합니다." },
    scenario: { situation: "검색 화면의 멈춤을 고치려고 sort 호출을 Promise.resolve().then 안으로 옮겼다고 가정해 보세요.", change: "호출 위치: 즉시 실행 ↔ Promise 반응 콜백. 별도 Worker는 이 비교에 없습니다.", fixed: "같은 이벤트 배열·정렬 함수·규모·seed·정렬 기준과 반복 횟수. 실행 위치 외의 알고리즘을 개선하지 않습니다.", evidence: "실행 중 입력 반응을 체험하고 두 계산 시간의 원본을 확인하세요. 시간의 우열로 Microtask의 스레드 위치를 증명할 수는 없습니다. 실제 코드와 실행 원리를 함께 봅니다." },
    transfer: { question: "팀원이 긴 계산을 Promise.then으로 여러 번 이어 붙이면 항상 화면을 그릴 틈이 생긴다고 합니다. 어떻게 설명할까요?", choices: [{ text: "then을 추가할 때마다 렌더링을 보장한다", feedback: "Microtask를 이어 예약해도 대기열 처리가 계속될 수 있습니다. then의 개수는 렌더링 기회의 보장이 아닙니다." }, { text: "Microtask를 처리한 뒤에야 렌더링 기회를 얻을 수 있다", feedback: "맞습니다. 예약 시점과 실행 위치를 구분해야 합니다. 긴 CPU 작업이라면 Worker나 작업 분할을 검토할 수 있지만, 작업 분할 자체는 이 실험에서 비교하지 않습니다." }], answer: 1 },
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

    teaching: { title: "작업을 끝내는 시간과 화면이 반응하는 능력은 다릅니다", paragraphs: ["Web Worker는 페이지와 별도의 실행 환경에서 JavaScript를 계산합니다. 메인 스레드는 메시지로 일을 보내고 결과를 받습니다. Worker가 DOM을 직접 바꾸지는 못합니다.", "정렬을 옮기면 메인 스레드가 계산을 수행하지 않는 동안 다른 일을 할 기회가 생깁니다. 하지만 전송·결과 수신 같은 작업은 남습니다. 반응을 유지하는 선택이 전체 완료 시간을 줄이는 선택과 항상 같지는 않습니다."], example: "큰 목록이 정렬되는 동안 검색어를 계속 입력할 수 있어도, 정렬 결과가 도착하는 시각은 동기 처리보다 늦을 수 있습니다." },
    scenario: { situation: "정렬 결과를 기다리면서도 분석 메모를 계속 입력해야 하는 대시보드를 만든다고 가정해 보세요.", change: "계산 위치: 메인 스레드 ↔ Worker. Worker는 새로 생성한 cold와 준비된 warm을 구분합니다.", fixed: "같은 이벤트·정렬 함수·규모·seed·정렬 기준과 반복 횟수. Worker에는 객체 배열을 전달합니다.", evidence: "동기와 Worker 실행 중 입력창·화살표를 관찰하고 전체 완료 시간(ms)을 따로 비교하세요. 입력 체험은 정성 관찰이며, 이 실험은 입력 지연 개선율을 측정하지 않습니다." },
    transfer: { question: "Worker의 완료 시간이 더 길었지만 입력은 편했다고 느꼈습니다. 무엇을 근거로 선택할까요?", choices: [{ text: "완료 시간과 입력 체험을 나눠 보고 요구사항에 맞춰 판단한다", feedback: "맞습니다. 결과 도착 속도와 반응성은 서로 다른 목표입니다. 입력 체험은 이번 사용자의 관찰로 남기고, 정량 개선율이나 모든 환경의 우위로 일반화하지 마세요." }, { text: "완료 시간이 길면 Worker는 언제나 쓸모없다", feedback: "완료 시간 하나는 입력 반응을 설명하지 못합니다. 입력을 계속 받아야 하는지와 결과를 얼마나 빨리 받아야 하는지를 함께 판단해야 합니다." }], answer: 0 },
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

    teaching: { title: "어디서 시계를 시작하고 멈추는지 먼저 정합니다", paragraphs: ["Worker 내부 계산 시간은 Worker 안의 정렬 전후 차이입니다. 전체 완료 시간은 메인 스레드에서 시작해 결과를 수신할 때까지입니다. 서로 다른 시계의 절대 시각을 직접 빼는 대신 각 구간의 경과 시간을 사용합니다.", "cold는 Worker 생성 직전부터, warm은 준비된 Worker에 입력을 보내기 직전부터 완료를 셉니다. 이 실험의 객체 배열은 structured clone으로 주고받습니다. 두 시간의 차이에는 전달 외에 준비·큐 대기·콜백 등도 섞일 수 있습니다."], example: "택배의 포장 작업 시간과 주문부터 수령까지 걸린 시간은 다릅니다. 두 시간의 차이를 운전 시간 하나로 단정할 수 없는 것과 같습니다." },
    scenario: { situation: "정렬 함수는 빠른데 Worker 결과가 늦게 도착한다는 보고를 받았다고 가정해 보세요.", change: "Worker 수명: 생성부터 세는 cold ↔ 준비된 상태에서 세는 warm. 지표도 내부 계산 ↔ 전체 완료로 전환합니다.", fixed: "같은 객체 배열·정렬 함수·규모·seed·정렬 기준과 반복 횟수. Transferable과 공유 메모리는 비교하지 않습니다.", evidence: "결과에서 비교 지표를 전환하고 cold/warm 각각의 계산·완료 중앙값과 표본 수를 확인하세요. 중앙값의 차이를 순수 복사 비용으로 이름 붙이지 마세요." },
    transfer: { question: "warm 완료 중앙값에서 계산 중앙값을 빼면 무엇을 알 수 있을까요?", choices: [{ text: "structured clone만의 정확한 복사 시간이다", feedback: "두 구간은 복사만 다르지 않습니다. 전달·큐 대기·콜백 등이 섞이며, 중앙값끼리의 차이는 개별 표본 차이의 중앙값과도 다를 수 있습니다." }, { text: "여러 부가 비용이 포함될 수 있어 복사 시간으로 단정할 수 없다", feedback: "맞습니다. 경계가 다른 요약값을 해석할 때는 포함된 작업부터 확인합니다. 복사만 분리하려면 별도의 통제된 실험이 필요하며 여기서는 제공하지 않습니다." }], answer: 1 },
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
