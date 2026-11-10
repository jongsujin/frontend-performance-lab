// Behavior practices are independent of measured lessons and RunRecord.
export const practices = [{
  id: "react-state", categoryId: "react", title: "상태 스냅샷과 업데이트 대기열",
  question: "장바구니 +3 버튼이 왜 하나만 더할까요?",
  goal: "숫자를 직접 주는 방법과 이전 결과에 더하는 방법을 실제 버튼으로 비교합니다.",
  path: "/practice/react-state",
  relatedConceptIds: ["react-state-snapshot", "react-render-model"],
}] as const;
