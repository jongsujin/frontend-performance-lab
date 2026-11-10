// Presentation only. Body text remains in the knowledge JSON authoring files.
export const readingGuides: Record<string, { prerequisite: string; headings: readonly string[]; basics: number }> = {
  "js-promises": { prerequisite: "JavaScript 함수와 함수 전달", headings: ["함수를 맡기는 콜백", "나중에 받을 결과를 연결하기", "await로 순서 읽기", "여러 작업과 실패 처리"], basics: 3 },
  "js-event-loop": { prerequisite: "위에서 아래로 실행되는 JavaScript 코드", headings: ["지금 실행 중인 일부터 끝내기", "B를 나중에 출력하도록 예약하기", "예약된 일을 처리하는 순서", "타이머와 큰 계산으로 확장하기"], basics: 2 },
  "react-state-snapshot": { prerequisite: "JavaScript 함수와 React useState", headings: ["세 줄이 모두 같은 숫자를 읽어요", "이전 결과에 계속 더하려면", "요청을 모아 처리하기", "객체와 배열 상태 바꾸기"], basics: 2 },
  "react-render-model": { prerequisite: "React 컴포넌트와 props·state", headings: ["다음 화면의 모습 계산하기", "계산과 DOM 반영 구분하기", "이름을 바꾸면 어떤 일이 생길까요?", "화면 계산에서 지켜야 할 것"], basics: 3 },
};
