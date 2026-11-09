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
    <h3>실행 중에도 입력해 보세요.</h3>
    <label htmlFor="response-input">응답 체험 입력창</label><input id="response-input" placeholder="이 입력은 실험 조건을 바꾸지 않습니다." autoComplete="off" />
    <div className="probe-motion" aria-hidden="true"><span ref={indicator} data-testid="probe-indicator">↗</span></div>
    <p className="muted" ref={note}>브라우저의 동작 축소 설정을 따릅니다.</p>
    <p className="muted">입력과 표시가 멈추는 순간을 관찰하는 체험입니다. 입력 지연 수치를 수집하거나 INP로 표시하지 않습니다. 이 화면 자체의 관측 부가 비용도 있습니다.</p>
  </aside>;
}
