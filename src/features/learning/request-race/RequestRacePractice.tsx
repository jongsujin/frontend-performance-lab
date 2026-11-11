"use client";

import { useEffect, useRef, useState } from "react";
import { dateNames, defaultDelays, initialRaceState, RequestRace, strategies, type Delays, type ShowDate, type Strategy } from "./model";

const labels: Record<Strategy, string> = { naive: "도착하는 순서대로 반영", latest: "마지막 요청만 반영", cancel: "이전 요청 취소 + 마지막 요청 확인" };
const explanations: Record<Strategy, string> = {
  naive: "응답이 도착할 때마다 현재 선택한 날짜인지 확인하지 않고 화면에 바로 저장합니다. 늦게 도착한 이전 응답이 최신 화면을 덮어쓸 수 있습니다.",
  latest: "요청 번호와 현재 선택한 날짜가 일치할 때만 저장합니다. 이전 요청도 끝까지 실행되지만 결과는 무시합니다.",
  cancel: "새 요청을 보낼 때 AbortController로 진행 중인 이전 요청을 취소합니다. 응답을 반영하기 전에 마지막 요청인지도 함께 확인합니다.",
};
const statuses = { pending: "대기 중", applied: "화면에 반영", ignored: "오래된 응답 무시", cancelled: "요청 취소" };

export function RequestRacePractice() {
  const model = useRef<RequestRace | null>(null);
  const [state, setState] = useState(initialRaceState);
  const [delays, setDelays] = useState<Delays>(defaultDelays);
  const [prediction, setPrediction] = useState("");
  const [check, setCheck] = useState<boolean | null>(null);
  useEffect(() => {
    const race = new RequestRace();
    model.current = race;
    const unsubscribe = race.subscribe(setState);
    return () => { unsubscribe(); race.dispose(); model.current = null; };
  }, []);
  const reset = () => { model.current?.reset(); setPrediction(""); setCheck(null); };
  const select = (date: ShowDate) => { model.current?.select(date, delays); setCheck(null); };
  return <>
    <section className="study-section"><p className="eyebrow">01 · 먼저 이해하기</p><h2>선택한 순서와 응답이 도착하는 순서는 다를 수 있습니다</h2><p>토요일 좌석을 조회한 직후 일요일을 선택했다고 가정해 보세요. 일요일 응답이 먼저 도착해 화면에 표시되었더라도, 뒤늦게 도착한 토요일 응답을 그대로 반영하면 화면이 다시 토요일 좌석으로 뒤집힙니다.</p><p>아래에서 날짜를 선택하면 세 가지 구현에 동시에 같은 요청이 전달됩니다. 잔여 좌석은 토요일 12석, 일요일 34석으로 설정되어 있습니다.</p></section>
    <section className="study-section" aria-labelledby="race-controls"><p className="eyebrow">02 · 조건과 예상</p><h2 id="race-controls">어느 응답이 먼저 도착하게 할까요?</h2><div className="race-delay-controls">{(["saturday", "sunday"] as ShowDate[]).map((date) => <label key={date}>{dateNames[date]} 응답 지연 시간<select value={delays[date]} onChange={(event) => { reset(); setDelays((current) => ({ ...current, [date]: Number(event.target.value) })); }}><option value={300}>300 ms</option><option value={800}>800 ms</option><option value={1500}>1500 ms</option></select></label>)}</div><p className="muted">요청 경쟁을 재현하기 위한 응답 지연 설정이며, 설정을 바꾸면 진행 중인 요청이 초기화됩니다.</p><label className="race-prediction">예상 메모 (선택)<input value={prediction} onChange={(event) => setPrediction(event.target.value)} placeholder="마지막 화면에는 어떤 날짜의 좌석이 남을까요?" /></label></section>
    <section className="study-section" aria-labelledby="race-run"><p className="eyebrow">03 · 직접 실행</p><h2 id="race-run">날짜를 빠르게 바꿔 보세요</h2><div className="race-actions"><button onClick={() => { model.current?.reset(); setCheck(null); model.current?.select("saturday", delays); model.current?.select("sunday", delays); }}>토요일 → 일요일 빠르게 선택</button><button onClick={() => select("saturday")}>토요일 선택</button><button onClick={() => select("sunday")}>일요일 선택</button><button onClick={reset}>전체 초기화</button></div><p className="race-selected" role="status">현재 선택: <strong>{state.selected ? dateNames[state.selected] : "선택 전"}</strong></p><p className="muted">빠른 선택 버튼은 토요일과 일요일 조회를 연속으로 요청합니다. 개별 버튼을 눌러 직접 선택하거나 같은 날짜를 다시 요청해 볼 수도 있습니다.</p>
      <div className="race-panels">{strategies.map((strategy) => {
        const panel = state.panels[strategy];
        const stale = panel.result && panel.result.date !== state.selected;
        const pending = panel.requests.filter((request) => request.status === "pending").length;
        return <section className="race-panel" key={strategy} data-testid={`race-${strategy}`} aria-labelledby={`race-title-${strategy}`}><h3 id={`race-title-${strategy}`}>{labels[strategy]}</h3><p>{explanations[strategy]}</p><div className="race-result" aria-live="polite"><p data-testid="race-result">{panel.result ? `${dateNames[panel.result.date]} · ${panel.result.seats}석 · 요청 #${panel.result.requestId}` : "아직 받은 응답이 없습니다"}</p><p data-testid="race-match">{stale ? "선택과 다른 날짜가 표시되고 있습니다" : panel.result ? "현재 선택한 날짜와 일치합니다" : "날짜를 선택해 시작하세요"}</p><p className="muted">대기 중인 요청 {pending}개</p></div><h4>요청 타임라인</h4><ol className="race-timeline">{panel.requests.map((request) => <li key={request.id}><span>#{request.id} {dateNames[request.date]} · 지연 {request.delay} ms</span><strong>{statuses[request.status]}</strong></li>)}</ol>{!panel.requests.length && <p className="muted">요청 시작부터 응답 반영·무시·취소까지의 흐름을 표시합니다.</p>}</section>;
      })}</div>
    </section>
    <section className="study-section"><p className="eyebrow">04 · 해석과 재도전</p><h2>왜 날짜뿐만 아니라 요청 번호까지 확인해야 할까요?</h2><p>요청 번호는 사용자가 클릭한 순서를 뜻합니다. 지연 시간을 반대로 바꾸거나 같은 날짜를 연속으로 두 번 요청해 보세요. 날짜만 비교하면 같은 날짜의 이전 요청과 새 요청을 구분할 수 없으므로 요청 번호(식별자)까지 함께 확인해야 안전합니다.</p><fieldset className="race-check"><legend>이전 요청을 취소했으니 서버에서 처리하던 좌석 예약도 자동으로 취소되었다고 볼 수 있을까요?</legend><label><input type="radio" name="race-check" checked={check === false} onChange={() => setCheck(false)} />취소 신호를 보내면 서버의 처리도 반드시 되돌아간다</label><label><input type="radio" name="race-check" checked={check === true} onChange={() => setCheck(true)} />화면의 응답 취소와 서버의 처리 보장은 별개다</label></fieldset>{check !== null && <p role="status">{check ? "맞습니다. 이 실습은 로컬 타이머의 취소만 확인합니다. 실제 서버의 처리·예약 확정·롤백 여부는 서버 API 계약으로 보장해야 합니다." : "AbortSignal은 브라우저가 응답 대기를 중단하겠다는 의사만 전달할 뿐, 서버의 예약 처리나 롤백을 자동으로 보장하지는 않습니다."}</p>}</section>
  </>;
}
