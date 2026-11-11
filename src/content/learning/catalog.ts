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
    question: "무거운 계산이 돌아가는 동안 왜 입력이 늦어질까요?", goal: "하나의 긴 JavaScript 작업이 입력 처리와 화면 렌더링을 지연시키는 이유를 이해할 수 있습니다.",
    concepts: ["메인 스레드", "Run to completion", "Long Task"], targets: mainTargets,

    teaching: { title: "메인 스레드는 실행 중인 JavaScript를 끝낸 뒤에야 다음 일을 처리합니다", paragraphs: ["버튼 이벤트 핸들러, JavaScript 연산, 화면 렌더링 조율은 모두 같은 메인 스레드를 공유합니다. 한 번 시작된 JavaScript 태스크는 중간에 새로운 입력이 들어와도 자동으로 멈추지 않고 끝까지 실행되는데, 이를 Run to completion이라고 합니다.", "따라서 연산 하나가 길어지면 그 사이에 들어온 사용자 입력이나 화면 갱신 작업은 뒤로 밀리게 됩니다. 이때 Long Task는 메인 스레드를 50ms 이상 점유한 작업을 뜻하며, 사용자가 실제로 겪은 입력 지연 시간(INP 등) 자체와는 구분해야 합니다."], example: "검색 버튼을 누른 직후 대용량 목록을 한 번에 정렬하면, 정렬이 끝날 때까지 검색창에 입력한 글자가 화면에 바로 찍히지 않고 밀리는 현상이 나타납니다." },
    scenario: { situation: "이벤트 분석 대시보드에서 데이터를 정렬하는 동안에도 사용자가 검색어나 메모를 막힘없이 입력해야 하는 상황입니다.", change: "실행 방식: 동기 정렬 vs Promise 콜백 정렬 (둘 다 메인 스레드에서 실행)", fixed: "동일한 규모·seed의 이벤트 데이터와 정렬 기준, 워밍업 및 반복 측정 횟수", evidence: "실행 도중 입력창과 움직이는 화살표의 반응성을 관찰하고, 완료 후 계산 시간과 Long Task 관측 여부를 확인해 보세요. (1만 건에서는 작업이 짧아 멈춤이 체감되지 않을 수 있습니다.)" },
    transfer: { question: "데이터가 작을 때는 정렬 도중에도 입력이 매끄러웠습니다. 어떻게 해석하는 것이 타당할까요?", choices: [{ text: "작업 시간이 짧으면 메인 스레드에서 실행되더라도 멈춤이 체감되지 않을 수 있다", feedback: "맞습니다. 멈춤이 느껴지지 않았다고 해서 실행 모델 자체가 바뀐 것은 아닙니다. 데이터 규모를 10만 건 이상으로 늘려 같은 조건에서 다시 관찰해 보세요." }, { text: "입력이 매끄러웠다면 해당 계산은 자동으로 별도 스레드에서 실행된 것이다", feedback: "체감 반응성만으로 실행 스레드를 단정할 수 없습니다. 메인 스레드 작업도 충분히 짧으면 매끄럽게 느껴집니다. 실제 코드와 작업 길이를 함께 확인해야 합니다." }], answer: 0 },
    observe: "동기 정렬과 Promise 정렬이 돌아가는 동안 입력창과 화살표 움직임을 관찰해 보세요.",
    predictionQuestion: "긴 정렬 작업이 실행되는 도중, 같은 메인 스레드에서 사용자 입력 핸들러가 중간에 끼어들어 실행될 수 있을까요?",
    predictions: ["현재 계산이 끝나야 실행될 수 있다", "계산 중간에 자동으로 끼어든다"], answer: 0,
    explanation: "하나의 JavaScript 작업은 끝날 때까지 실행 흐름을 유지합니다. 메인 스레드에서 긴 연산을 수행하면 같은 스레드를 쓰는 입력 처리와 렌더링도 대기해야 합니다. Promise 콜백 역시 같은 메인 스레드에서 실행됩니다.",
    flow: ["입력 이벤트 발생", "긴 정렬 작업 수행", "다음 입력 처리·화면 갱신 기회"],
    takeaway: "전체 실행 시간뿐만 아니라 메인 스레드를 한 번에 길게 점유하는 구간이 있는지도 함께 살펴봐야 합니다.",
    nextQuestion: "그렇다면 정렬 코드를 Promise로 감싸면 이 대기 시간이 사라질까요?", nextLessonId: "microtasks",
    reference: { title: "MDN · JavaScript 실행 모델", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Execution_model#run-to-completion" },
  },
  {
    id: "microtasks", version: "1.0.0", categoryId: "javascript-runtime", title: "이벤트 루프와 Microtask",
    question: "Promise로 감싸면 화면 멈춤이 해결될까요?", goal: "비동기 예약(Microtask)과 별도 스레드 실행(Worker)의 차이를 구분할 수 있습니다.",
    concepts: ["이벤트 루프", "Promise", "Microtask"], targets: mainTargets,

    teaching: { title: "실행 시점을 뒤로 미뤄도 실행되는 스레드는 같습니다", paragraphs: ["앞선 출력 순서 퀴즈에서는 A와 C가 먼저 출력되고, Promise.then으로 예약한 B가 나중에 출력되었습니다. 그렇다면 B 자리에 무거운 정렬 연산을 넣으면 화면 멈춤이 사라질까요?", "Promise.then에 전달한 콜백 함수 역시 화면과 입력을 담당하는 메인 스레드에서 실행됩니다. 마이크로태스크(Microtask)로 실행 시점을 미루더라도, 무거운 연산이 시작되면 그 연산이 끝날 때까지 화면 렌더링과 입력 처리가 블로킹되는 것은 동일합니다."], example: "‘지금 당장 하지 않고 현재 코드가 끝난 직후에 내가 직접 정렬하기(Promise)’와 ‘다른 작업자에게 정렬을 맡기기(Web Worker)’의 차이와 같습니다." },
    scenario: { situation: "화면 멈춤을 해결하려고 무거운 sort 호출을 Promise.resolve().then(...) 안으로 옮긴 상황을 가정합니다.", change: "동기 함수에서 즉시 정렬하기 vs Promise.then 마이크로태스크에서 정렬하기", fixed: "동일한 이벤트 배열·정렬 함수·데이터 규모·seed·반복 횟수", evidence: "실행 중 입력 반응성을 직접 확인하고 두 방식의 계산 시간을 비교해 보세요." },
    transfer: { question: "팀원이 무거운 계산을 Promise.then 체인으로 여러 번 나누어 걸어 두면 중간마다 브라우저가 화면을 다시 그릴 수 있다고 합니다. 어떻게 설명할까요?", choices: [{ text: "then을 나눌 때마다 브라우저 렌더링이 보장된다", feedback: "마이크로태스크 큐는 비워질 때까지 연속해서 처리되므로, then을 이어 붙이는 것만으로는 브라우저에게 렌더링 기회를 넘겨주지 못합니다." }, { text: "마이크로태스크 큐를 모두 비운 뒤에야 다음 렌더링 기회를 얻을 수 있다", feedback: "맞습니다. 비동기 예약 방식과 실제 스레드 양보 여부를 구분해야 합니다. 무거운 CPU 작업이라면 Web Worker로 분리하거나 별도의 태스크 단위로 쪼개는 방법을 검토해야 합니다." }], answer: 1 },
    observe: "같은 정렬을 즉시 실행할 때와 Promise 콜백에서 실행할 때의 입력 반응성과 계산 시간을 비교해 보세요.",
    predictionQuestion: "이 페이지에서 Promise.then 콜백 안에 넣은 정렬 코드는 어디에서 실행될까요?",
    predictions: ["별도 스레드에서 실행된다", "메인 스레드에서 실행된다"], answer: 1,
    explanation: "Promise 콜백은 마이크로태스크 큐에 예약됩니다. 실행 시점이 현재 동기 코드 뒤로 미뤄질 뿐, 연산 자체가 별도 스레드(Worker)로 옮겨가지는 않습니다. 마이크로태스크가 실행되는 동안에는 메인 스레드가 점유되므로 화면 멈춤도 그대로 발생합니다.",
    flow: ["현재 동기 작업", "Microtask에서 정렬 수행", "렌더링 기회·다음 태스크"],
    takeaway: "함수를 비동기로 감쌌다는 이유만으로 CPU 연산이 병렬 처리되지는 않습니다. 코드가 어느 스레드에서 얼마나 길게 실행되는지 확인해야 합니다.",
    nextQuestion: "연산 자체를 별도 스레드로 옮기면 무엇이 달라질까요?", nextLessonId: "web-workers",
    reference: { title: "MDN · Microtask 가이드", url: "https://developer.mozilla.org/ko/docs/Web/API/HTML_DOM_API/Microtask_guide" },
  },
  {
    id: "web-workers", version: "1.0.0", categoryId: "parallelism", title: "Web Worker와 실행 위치",
    question: "계산을 다른 스레드로 옮기면 무엇이 달라질까요?", goal: "전체 완료 시간과 메인 스레드의 입력 반응성을 구분해 해석할 수 있습니다.",
    concepts: ["Web Worker", "메시지 전달", "응답성"], targets: workerTargets,

    teaching: { title: "작업이 끝나는 시간과 화면이 반응하는 능력은 별개입니다", paragraphs: ["Web Worker는 메인 스레드와 분리된 별도의 백그라운드 스레드에서 JavaScript 연산을 수행합니다. Worker는 DOM에 직접 접근할 수 없으므로 메인 스레드와 메시지로 데이터를 주고받습니다.", "무거운 정렬을 Worker로 옮기면 연산이 도는 동안 메인 스레드가 여유를 얻어 사용자 입력과 화면 렌더링을 계속 처리할 수 있습니다. 다만 데이터를 복사해 보내고 결과를 돌려받는 비용이 추가되므로, 전체 작업 완료 시간까지 항상 빨라지는 것은 아닙니다."], example: "대용량 목록을 정렬하는 동안 검색창에 글자를 매끄럽게 입력할 수 있게 되더라도, 최종 정렬 결과가 화면에 도착하기까지 걸리는 총 시간은 동기 실행보다 조금 더 걸릴 수 있습니다." },
    scenario: { situation: "정렬 결과를 기다리는 동안에도 사용자가 분석 메모를 끊김 없이 입력해야 하는 대시보드를 설계합니다.", change: "계산 실행 위치: 메인 스레드 vs Web Worker (새로 생성하는 cold와 미리 띄워 둔 warm 구분)", fixed: "동일한 이벤트 배열·정렬 함수·데이터 규모·seed·반복 횟수", evidence: "실행 중 입력창·화살표의 반응성을 비교하고, 완료 후 전체 완료 시간(ms)을 대조해 보세요." },
    transfer: { question: "Worker를 썼더니 전체 완료 시간은 조금 늘어났지만 실행 중 입력은 훨씬 매끄러웠습니다. 어떤 기준으로 판단해야 할까요?", choices: [{ text: "완료 시간과 화면 반응성을 나누어 보고 서비스 요구사항에 맞춰 선택한다", feedback: "맞습니다. 총 처리 시간 단축과 메인 스레드 반응성 유지는 서로 다른 목표입니다. 사용자 입력이 중요한 화면인지, 단순 일괄 처리인지에 따라 판단 기준이 달라집니다." }, { text: "전체 완료 시간이 더 길어졌다면 Worker는 쓸모가 없다", feedback: "완료 시간 하나만으로는 실행 중 메인 스레드가 멈추는지 여부를 알 수 없습니다. 작업 도중 UI가 반응해야 하는지 함께 고려해야 합니다." }], answer: 0 },
    observe: "동기 정렬과 Worker 정렬 중 입력창·화살표 움직임을 비교해 보세요. Worker cold는 생성 시점부터, warm은 메시지 전송 직전부터 완료 시간을 측정합니다.",
    predictionQuestion: "계산을 Web Worker로 옮기면 전체 완료 시간도 항상 더 짧아질까요?",
    predictions: ["아니다. 데이터 전달과 준비 비용이 추가된다", "그렇다. 항상 더 빨라진다"], answer: 0,
    explanation: "Worker는 별도 스레드에서 계산을 수행하고 결과를 메시지로 돌려줍니다. 메인 스레드 점유는 줄어들지만 메시지 직렬화·복사·수신 비용이 더해지므로 전체 완료 시간이 무조건 단축되지는 않습니다.",
    flow: ["메인 스레드에서 데이터 전송", "Worker 스레드에서 정렬", "메인 스레드에서 결과 수신"],
    takeaway: "Web Worker는 CPU 연산을 메인 스레드에서 분리하는 도구입니다. 총 완료 시간과 UI 반응성을 구분해서 판단하세요.",
    nextQuestion: "Worker 내부 계산 시간보다 전체 완료 시간이 더 긴 이유는 무엇일까요?", nextLessonId: "worker-transfer",
    reference: { title: "MDN · Web Worker 사용하기 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers" },
  },
  {
    id: "worker-transfer", version: "1.0.0", categoryId: "parallelism", title: "데이터 전달과 Worker 수명",
    question: "Worker 안의 계산은 빨리 끝났는데 왜 결과는 늦게 도착할까요?", goal: "Worker 내부 계산 시간과 전체 완료 시간의 측정 경계를 구분하고 cold/warm 차이를 해석할 수 있습니다.",
    concepts: ["Structured clone", "Cold / Warm", "완료 시간"], targets: workerTargets,

    teaching: { title: "어느 구간부터 시계를 재고 멈추는지 먼저 구분해야 합니다", paragraphs: ["Worker 내부 계산 시간은 Worker 스레드 안에서 정렬 함수만 실행한 시간입니다. 반면 전체 완료 시간은 메인 스레드에서 작업을 요청한 시점부터 결과 메시지를 돌려받을 때까지 걸린 총 시간입니다.", "cold 모드는 Worker 인스턴스를 새로 생성하는 순간부터 측정하고, warm 모드는 이미 준비된 Worker에 데이터를 postMessage로 보내는 순간부터 측정합니다. 객체 배열을 주고받을 때 발생하는 Structured clone(구조화된 복제) 비용과 메시지 큐 대기 시간 등이 내부 계산 시간 바깥에 포함됩니다."], example: "식당에서 ‘요리사가 조리한 시간(내부 계산)’과 ‘주문서를 넣고 음식을 식탁에서 받기까지 걸린 총 시간(전체 완료)’이 다른 것과 같습니다." },
    scenario: { situation: "정렬 알고리즘 자체는 빠른데 Worker를 거치면 결과 반영이 늦어진다는 리포트를 받아 원인을 분석하는 상황입니다.", change: "Worker 상태(생성 비용을 포함한 cold vs 재사용하는 warm) 및 비교 지표(내부 계산 시간 vs 전체 완료 시간)", fixed: "동일한 객체 배열·정렬 함수·데이터 규모·seed·반복 횟수 (Structured clone 사용)", evidence: "비교 지표를 전환해 보며 cold와 warm 각각의 내부 계산 시간 중앙값과 전체 완료 시간 중앙값을 비교해 보세요." },
    transfer: { question: "warm 모드의 전체 완료 시간 중앙값에서 내부 계산 시간 중앙값을 뺀 값을 무엇이라고 볼 수 있을까요?", choices: [{ text: "오직 Structured clone으로 데이터만 복사하는 데 걸린 정확한 시간이다", feedback: "두 구간 사이에는 데이터 복제 외에도 메시지 전달, 이벤트 루프 큐 대기, 콜백 스케줄링 등이 함께 섞여 있어 순수 복사 시간으로만 단정할 수 없습니다." }, { text: "데이터 전달과 큐 대기 등 여러 부가 비용이 합쳐진 구간이므로 순수 복사 시간으로 단정할 수 없다", feedback: "맞습니다. 측정 경계가 다른 두 지표를 비교할 때는 그 사이에 어떤 작업들이 포함되는지 먼저 파악해야 합니다." }], answer: 1 },
    observe: "차트에서 ‘내부 계산 시간’과 ‘전체 완료 시간’을 전환해 비교해 보세요. 객체 배열을 Structured clone으로 전달하고 정렬된 배열을 돌려받습니다.",
    predictionQuestion: "전체 완료 시간에서 Worker 내부 계산 시간을 빼면 순수 데이터 복사 시간만 남을까요?",
    predictions: ["그렇다. 차이는 전부 데이터 복사 시간이다", "아니다. 전달·대기 등 여러 부가 비용이 함께 섞여 있다"], answer: 1,
    explanation: "cold 완료 시간에는 Worker 스크립트 로드와 초기화 비용까지 포함되며, warm 완료 시간은 준비된 Worker에 메시지를 보내는 시점부터 측정합니다. 내부 계산 시간 바깥에는 직렬화·복사·메시지 큐 대기 등이 함께 존재하므로 두 값의 차이를 순수 복사 비용으로만 해석해서는 안 됩니다.",
    flow: ["Worker 생성·초기화 (cold)", "메시지 전달 → 내부 정렬", "결과 반환·수신"],
    takeaway: "성능 수치를 비교할 때는 측정 시작점과 종료점이 같은지부터 확인하세요. Worker 재사용(warm)으로 생성 비용을 줄여도 데이터 전달 비용은 남습니다.",
    nextQuestion: "실행 위치가 달라지면 화면 반응성은 어떻게 달라졌나요?", nextLessonId: "web-workers",
    reference: { title: "MDN · Worker 데이터 전달 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers#transferring_data_to_and_from_workers_further_details" },
  },
];
export const getCategory = (id: string) => learningCategories.find((category) => category.id === id);
export const getLesson = (id: string) => lessons.find((lesson) => lesson.id === id);
export const lessonPath = (id: string) => `/learn/${id}`;
