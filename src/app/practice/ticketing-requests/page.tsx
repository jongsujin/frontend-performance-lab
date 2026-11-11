import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { LearningHeader } from "../../../features/learning/LearningHeader";
import { RequestRacePractice } from "../../../features/learning/request-race/RequestRacePractice";
import { CodeWindow } from "../../../features/code/CodeWindow";

export const metadata = { title: "티켓팅 요청 경쟁 | Frontend Performance Lab" };
const source = readFileSync(join(process.cwd(), "src/features/learning/request-race/model.ts"), "utf8");
export default function TicketingRequestsPage() {
  return <main id="main"><LearningHeader /><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/#categories-title">주제별 학습</Link><span>/</span><Link href="/topics/javascript">JavaScript</Link><span>/</span><span aria-current="page">티켓팅 요청 경쟁</span></nav>
    <section className="lesson-introduction"><p className="eyebrow">동작 실습 · JAVASCRIPT 비동기</p><h1>일요일을 골랐는데 왜 토요일 좌석이 보일까요?</h1><p className="lead">응답 지연 시간을 바꿔 세 가지 구현 방식을 비교해 보세요. 뒤늦게 도착한 이전 응답이 최신 화면을 덮어쓰는 문제와 해결 방법을 직접 확인할 수 있습니다.</p></section><p className="learning-prerequisite">미리 알면 좋아요 · Promise와 비동기 네트워크 요청의 기본 흐름</p><p className="catalog-notice">브라우저 타이머로 비동기 응답 지연을 재현하는 실습입니다. 실제 서버 통신이나 좌석 예약은 발생하지 않으며, 새로고침하면 초기화됩니다.</p>
    <RequestRacePractice />
    <details className="experiment-source"><summary>실제로 실행하는 코드 보기</summary><p>위 실습에서 동작하는 실제 코드입니다. 타이머로 응답 지연을 재현하는 mockSeats 함수와 요청 상태·취소를 관리하는 RequestRace 클래스를 확인할 수 있습니다.</p><CodeWindow filename="request-race/model.ts" source={source} testId="request-race-source" /></details>
    <aside className="practice-references"><h2>공식 문서로 더 알아보기</h2><p>비동기 요청 정리와 취소에 관한 공식 문서입니다.</p><a href="https://ko.react.dev/reference/react/useEffect">React · useEffect의 데이터 가져오기 ↗</a><a href="https://developer.mozilla.org/ko/docs/Web/API/AbortSignal">MDN · AbortSignal 기본 개념 ↗</a><a href="https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal">MDN · AbortSignal과 취소 가능한 API (영문) ↗</a></aside>
    <footer><Link href="/scenarios/ticketing-requests">← 티켓팅 설계 판단으로</Link><Link href="/topics/javascript">JavaScript 주제로 돌아가기 →</Link></footer>
  </main>;
}
