"use client";

import { Fragment, useState } from "react";

export function CodeWindow({ filename, source, language = "TypeScript", testId, highlightedLines }: {
  filename: string;
  source: string;
  language?: string;
  testId?: string;
  highlightedLines?: readonly number[];
}) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      setMessage("복사했습니다.");
    } catch {
      setMessage("복사할 수 없습니다. 코드 영역에서 직접 선택해 복사해 주세요.");
    }
  }
  return <section className="code-window" aria-label={`${filename} 코드`}>
    <div className="code-titlebar">
      <span className="window-controls" aria-hidden="true"><i /><i /><i /></span>
      <span className="code-filename">{filename}</span>
      <button type="button" onClick={copy} aria-label={`${filename} 복사`}>복사</button>
    </div>
    <pre data-testid={testId} tabIndex={0} aria-label={`${filename} 소스 코드`}><code>{highlightedLines ? source.split("\n").map((line, index, lines) => <Fragment key={index}><span className={highlightedLines.includes(index + 1) ? "code-highlight" : undefined} aria-current={highlightedLines.includes(index + 1) ? "step" : undefined}>{line}</span>{index < lines.length - 1 ? "\n" : ""}</Fragment>) : source}</code></pre>
    <div className="code-statusbar"><span>{language} · 읽기 전용</span><span role="status">{message || `${source.trimEnd().split("\n").length}줄`}</span></div>
  </section>;
}
