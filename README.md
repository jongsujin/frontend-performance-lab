# Fanta Lab

브라우저와 React의 동작을 작은 실습으로 이해하고, 같은 입력에 서로 다른 실행 전략을 적용해 성능을 비교하는 프론트엔드 학습 공간입니다.

개념 읽기 → 예상하기 → 실행·관찰 → 결과 해석 → 조건 변경의 흐름으로 학습합니다. Next.js App Router, React, TypeScript, Web Worker, IndexedDB를 사용합니다.

## 둘러보기

| 경로 | 내용 |
| --- | --- |
| `/` | 기술별 학습 주제와 단계별 커리큘럼 |
| `/notes` | 197개 질문과 92개 개념 노트 검색 |
| `/scenarios` | 여러 개념을 연결하는 설계 판단 연습 |
| `/learn/microtasks` | 출력 순서 예상과 Microtask 실행·해설 |
| `/practice/react-state` | React 상태 스냅샷과 업데이트 대기열 실습 |
| `/practice/ticketing-requests` | 모의 요청의 응답 순서·취소 실습 |
| `/experiments/main-thread` | 대용량 데이터 탐색과 sync·Promise·Worker 비교 |
| `/runs` | 브라우저에 저장된 측정 기록과 비교·내보내기 |

분석 글은 [Fanta Jin 블로그](https://www.fantajin.com)에서 별도로 관리합니다. 저장소 공개와 웹사이트 배포는 별개이며, 이 README는 과거 비공개 배포를 공개 데모로 안내하지 않습니다.

## 로컬 실행

Node **24.14.0**(`.nvmrc`), npm **11.9.0**을 기준으로 합니다.

```sh
npm ci
npm run dev
```

`http://localhost:3000`에서 확인합니다. 별도 API 키나 외부 데이터베이스는 필요하지 않습니다. 질문·개념·상황 콘텐츠는 `src/content/`의 JSON으로 관리하고, SQLite 스냅샷을 `public/data/`에 제공합니다. Python 3는 콘텐츠 스냅샷 생성·검증에 사용합니다.

production 실행:

```sh
npm run build
npm run start
```

## 검증

```sh
npm run typecheck
npm run lint
npm run test -- --run
npm run content:check
npm run test:content
npm run build
npx playwright install chromium
npm run test:e2e
```

`typecheck`는 Next.js 경로 타입을 먼저 생성합니다. E2E는 빌드된 앱을 포트 3100에서 자동 시작하므로 해당 포트를 비워 두세요. Linux의 브라우저 설치에는 `npx playwright install --with-deps chromium`을 사용할 수 있습니다.

단위 테스트는 데이터 결정성, 전략 결과 일치, 통계, 취소·Worker 수명주기, 저장·내보내기 등을 검증합니다. E2E는 학습 흐름과 실제 브라우저 실행을 확인하며, 성능 절대 시간을 통과 기준으로 삼지 않습니다. 실패 trace와 스크린샷은 Git에서 제외한 `test-results/`에 생성됩니다. 100만 건 trace 테스트에는 시간과 메모리가 필요합니다.

GitHub Actions 워크플로는 비활성 상태이며 과거 실행 기록은 삭제했습니다. PR에는 실제로 실행한 검증 명령과 결과를 기록합니다.

## 성능 실험 읽는 법

- 같은 seed와 데이터 규모로 입력을 재현합니다. 기본값은 1만 건·seed 42이며, 100만 건 준비에는 추가 확인이 필요합니다.
- 데이터 생성·준비, 계산, 완료, 결과 검증의 경계를 나눕니다. 처리 시간과 체감 응답성을 별도로 해석합니다.
- sync·Promise Microtask·Worker cold/warm을 비교합니다. Promise 콜백의 CPU 계산도 메인 스레드에서 실행됩니다. Worker cold는 새 Worker 생성 비용을 포함하며 빈 HTTP 캐시를 뜻하지 않습니다.
- Long Task 관측을 TBT나 INP로 부르지 않습니다. 미지원·미수집 값은 `null`과 사유로 표시하고, 워밍업·실패·중단·오염 표본은 유효 통계에서 제외합니다.
- 현재 실험은 `main-thread@1.2.0`입니다. 보관된 `1.1.0` 기준 실행과 같은 버전의 결과로 합치지 않습니다.

[기준 실행 원본](results/main-thread/1.1.0/2026-11-09-mac17-2-chromium-personal)은 단일 기기의 headless Chromium에서 수집한 JSON·CSV와 환경·검산 기록입니다. 일반 유효 표본 120개와 별도 trace 실행 표본 40개를 구분합니다. 다른 기기의 성능 순위나 실제 입력 지연 개선율로 해석하지 마세요. Chrome trace Release 첨부파일은 삭제했으며 현재 공개 다운로드를 제공하지 않습니다. JSON·CSV 원본은 유지합니다.

[재현 절차](docs/EXPERIMENT_PROTOCOL.md)와 [계측 계약](docs/MEASUREMENT_BOUNDARIES.md)을 참고하세요. 작성자 정보 정리에 따른 과거 커밋 해시 대응은 [이력 재작성 안내](docs/HISTORY_REWRITE.md)에 있습니다. 측정 파일의 당시 `buildCommit`은 원본 그대로 보존합니다.

## 저장과 외부 서비스

실험 기록은 현재 브라우저·origin의 IndexedDB에 저장됩니다. 새로고침 후 조회·삭제·비교하거나 JSON·CSV로 내보낼 수 있습니다. 기록의 자동 서버 업로드나 기기 동기화는 없으며, 브라우저 데이터 삭제로 기록이 사라질 수 있습니다.

사이트에는 Vercel Web Analytics 구성요소와 선택적으로 여는 Google Forms 피드백 링크가 포함되어 있습니다. 실험 기록 저장과 방문 분석은 별개입니다. 피드백 링크는 검색 파라미터와 해시를 제외한 페이지 경로를 전달합니다. 자세한 설정은 [피드백 안내](docs/FEEDBACK.md)를 참고하세요.

## 문서와 기여

- [제품 요구사항](docs/PRD.md)
- [구현 체크리스트와 검증 기록](docs/IMPLEMENTATION_TODOS.md)
- [CS 지식 라이브러리](docs/CS_KNOWLEDGE_LIBRARY.md)
- [학습 모델](docs/LEARNING_MODEL.md)
- [에이전트 작업 규칙](AGENTS.md)
- [과거 배포 기록](docs/HOSTING.md)

설계 문서의 계획·미완료 체크박스와 과거 배포·검증 기록은 현재 동작이나 공개 배포를 보장하지 않습니다. 변경 제안은 PR로 보내 주세요. 병합은 저장소 소유자 `jongsujin`이 검토해 수행합니다.

## 라이선스

이 프로젝트의 자체 작성 코드와 콘텐츠는 [MIT License](LICENSE)로 재사용·수정·배포할 수 있습니다. 라이선스의 저작권·허가 문구를 유지해 주세요. 외부 문서·원본 질문·제3자 자료에는 해당 권리자의 조건이 적용되며, 이 라이선스로 그 권리를 대신 허가하지 않습니다. 질문 출처와 정제 정책은 [콘텐츠 출처](src/content/knowledge/source.json)에 기록되어 있습니다.
