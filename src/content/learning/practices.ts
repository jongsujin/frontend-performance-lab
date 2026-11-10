// Behavior practices are independent of measured lessons and RunRecord.
export const practices = [{
  id: "react-state", categoryId: "react", title: "상태 스냅샷과 업데이트 대기열",
  question: "장바구니 +3 버튼이 왜 하나만 더할까요?",
  goal: "같은 상태를 읽는 업데이트와 이전 대기열 값에서 계산하는 업데이트를 직접 비교합니다.",
  path: "/practice/react-state",
  relatedConceptIds: ["react-state-snapshot"],
}] as const;
