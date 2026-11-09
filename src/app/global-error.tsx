"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="ko"><body><main><h1>앱을 불러오지 못했습니다.</h1><button onClick={reset}>다시 시도</button></main></body></html>;
}
