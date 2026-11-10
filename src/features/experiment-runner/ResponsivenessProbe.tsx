"use client";
import { useEffect, useRef } from "react";

export function ResponsivenessProbe() {
  const indicator = useRef<HTMLSpanElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, count = 0;
    const animate = (time: number) => {
      if (indicator.current) { indicator.current.style.transform = `rotate(${time / 8 % 360}deg)`; indicator.current.dataset.tick = String(++count); }
      frame = requestAnimationFrame(animate);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (indicator.current) { indicator.current.dataset.motion = motion.matches ? "reduced" : "active"; indicator.current.style.transform = "rotate(0deg)"; }
      if (note.current) note.current.textContent = motion.matches ? "동작 축소 설정에 따라 표시를 정지했습니다." : "표시는 메인 스레드의 animation frame 콜백으로 움직입니다.";
      if (!motion.matches) frame = requestAnimationFrame(animate);
    };
    update(); motion.addEventListener("change", update);
    return () => { cancelAnimationFrame(frame); motion.removeEventListener("change", update); };
  }, []);
  return <aside className="responsiveness-probe" aria-label="입력 응답 체험">
    <p className="eyebrow">정렬 중 메모 남기기</p><h3>정렬 중에도 입력할 수 있을까요?</h3><p className="muted">비교 버튼을 누른 뒤 글자를 입력해 보세요. 글자가 늦게 나타나거나 화살표가 멈추는지 살펴보세요.</p>
    <label htmlFor="response-input">정렬 중 입력해 보기</label><input id="response-input" placeholder="예: 주문 내역을 찾고 있어요" autoComplete="off" />
    <div className="probe-motion" aria-hidden="true"><span ref={indicator} data-testid="probe-indicator">↗</span></div>
    <p className="muted" ref={note}>브라우저의 동작 축소 설정을 따릅니다.</p>
    <p className="probe-disclaimer">입력 지연 수치를 수집하지 않는 체험입니다. INP 측정이 아니며 체험 UI 자체의 부가 비용이 있습니다.</p>
  </aside>;
}
