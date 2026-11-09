export const eventTypeLabels = { page_view: "페이지 방문", click: "클릭", purchase: "구매" } as const;

export function eventCountLabel(count: number): string {
  return count >= 10_000 && count % 10_000 === 0 ? `${count / 10_000}만 건` : `${count.toLocaleString("ko-KR")}건`;
}

export function ExperimentScenario({ primary = false }: { primary?: boolean }) {
  const Heading = primary ? "h1" : "h2";
  return <section className={`experiment-scenario${primary ? " scenario-primary" : ""}`} aria-labelledby="scenario-title">
    <p className="eyebrow">이번 실험의 상황</p>
    <Heading id="scenario-title">쇼핑몰의 활동 기록을 정렬해야 합니다</Heading>
    <p>방문·클릭·구매 기록이 쌓인 운영 대시보드입니다. 담당자는 기록을 정렬하는 동안에도 메모를 입력하고 싶습니다. 정렬 방식에 따라 기다리는 시간과 화면 반응이 어떻게 달라질까요?</p>
    <ol aria-label="데이터 실험 순서"><li><span>1</span> 기록 수 고르기</li><li><span>2</span> 정렬 비교하기</li><li><span>3</span> 입력 반응과 시간 살펴보기</li></ol>
    <p className="scenario-note">기록은 이 브라우저에서 만드는 가상 데이터입니다. 같은 데이터를 실행 방식만 바꿔 정렬합니다.</p>
  </section>;
}
