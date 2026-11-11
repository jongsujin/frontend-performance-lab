// Behavior practices are independent of measured lessons and RunRecord.
export const practices = [{
  id: "react-state", categoryId: "react", title: "상태 스냅샷과 업데이트 대기열",
  question: "+3 버튼을 눌렀는데 왜 수량은 1만 늘어날까요?",
  goal: "상태에 값을 직접 전달할 때와 업데이터 함수를 전달할 때의 결과 차이를 비교해 볼 수 있습니다.",
  path: "/practice/react-state",
  relatedConceptIds: ["react-state-snapshot", "react-render-model"],
}, {
  id: "ticketing-requests", categoryId: "javascript-runtime", title: "티켓팅 요청 경쟁과 취소",
  question: "일요일을 골랐는데 왜 토요일 좌석이 보일까요?",
  goal: "응답 도착 순서를 바꿔 보며 오래된 응답 덮어쓰기, 최신 요청 확인, 요청 취소를 비교해 볼 수 있습니다.",
  path: "/practice/ticketing-requests",
  relatedConceptIds: ["js-network", "react-effects"],
}] as const;
