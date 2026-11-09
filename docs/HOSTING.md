# 배포 기록

## 현재 배포

- URL: https://frontend-performance-lab-jongsujin.bubblytoad21.chatgpt.site
- 상태: **owner-only 비공개 production 배포**. 공개 데모가 아니며 공유 범위를 임의 변경하지 않았다.
- Sites project: `appgprj_6af14ddf84f081918caaae5641af32bf`
- 저장 버전: `appgprj_6af14ddf84f081918caaae5641af32bf~appgver_ab48967841188191afafeb1ac865acde`
- 배포 ID: `appgdep_6af168055f68819199e9930fc4476b19`
- 배포 원본 커밋: `6ac85b1862c6af5ac974f3bfed6f06ce83cd209a` (Sites 별도 저장소)
- 대응하는 canonical 코드: `6bcbd9361a4244f0a2102bea3cf6f93a46d7fa97` (이 GitHub 저장소)
- 작성자/커미터: 두 저장소 모두 `jongsujin`의 개인 noreply identity 확인

기존 GitHub 소스를 바꾸어 호스팅에 종속시키지 않았다. 별도 배포 소스의 수정은 `output: "export"`, static `out` hosting manifest, output ignore, 생성된 out의 TypeScript 검사 제외와 provenance 문서다. 학습 흐름 개정 후 새 실행 버전은 1.2.0이며 GitHub와 Sites의 src 파일은 동일하다. 별도 배포에서 만든 RunRecord는 Sites 원본 커밋을 기록하며, GitHub 로컬 기준 실행의 커밋과 구분한다. 기존 1.1.0 기준 결과는 원본 버전과 커밋 그대로 보존한다.

로컬 배포용 checkout은 gitignore된 `.sites-preview`이며 `.openai/hosting.json`의 project_id를 재사용해야 한다. 새 사이트를 중복 생성하지 않는다. 자격증명이나 접근용 토큰은 파일·Git에 보관하지 않는다. 이 문서의 project/version/deployment ID는 자격증명이 아니다.

## CS 주제별 학습 production 확인

2026-11-09T06:29:49.571Z, 소유자 접근으로 실제 production headless Chromium 검증:

- 홈 카테고리 → JavaScript 소주제 → Microtask 예상·실행·개념 해석
- Microtask 두 대상 12개 표본과 Worker 전달 세 대상 18개 표본의 실제 정렬 결과 일치
- 원본 계산 중앙값과 해석의 관측값 일치, 차트 지표 전환
- JSON·CSV의 소주제·해설 버전·예상 메타데이터 보존
- 같은 소주제의 10만 건 조건 링크와 데이터 준비 완료, 자동 실행 없음
- 새로고침 후 IndexedDB 이력에서 원래 예상과 해석 복원
- 모바일 390px 가로 넘침 없음, 준비 중 카테고리에는 실행 링크 없음
- GitHub와 배포 source의 src 파일 바이트 일치, 작성자·커미터 개인 identity 확인

이 30개 표본은 배포 smoke이며 공개 baseline에 포함하지 않는다. 이전 버전 기준 데이터와 trace는 그대로 보존한다.

## 이전 대시보드 production 확인

2026-11-09T06:07:25.721Z, 소유자 접근으로 headless Chromium 검증:

- 네 전략 전체 결과 일치와 워밍업 포함 24개 표본, 실제 static Worker 로딩
- 차트 4개 행 및 계산 지표 전환 후 원본 중앙값 일치
- 데이터 탐색과 실행 비교 전환 후 같은 runId와 결과 보존
- 모바일 390px 가로 넘침 없음 및 실제 배포 화면 확인
- IndexedDB 저장·새로고침, JSON·CSV 다운로드
- Sites source와 GitHub `src/` 파일의 바이트 일치 확인

기준 성능 결과나 trace를 새 결과로 재표기하지 않았다. 반복 배포에서 이전 static output이 TypeScript 입력으로 잡히는 문제는 배포 소스의 `exclude: ["node_modules", "out"]`로 해결했다. 이 설정도 hosting adaptation에 포함한다.

## 이전 production 확인

2026-11-09T04:54:43.425Z, 소유자 접근으로 headless Chromium 검증:

- 홈 → 실험 탐색
- 직접 `/runs` 진입과 새로고침
- static Worker asset 로딩 및 네 조건의 전체 정렬 결과 일치 (워밍업 포함 24개 표본)
- IndexedDB 저장과 새로고침 후 이력
- JSON·CSV 다운로드

이 실행은 배포 smoke이며 기준 성능 데이터에 합치지 않았다. 일반 기준 실행과 trace는 `results/main-thread/1.1.0/2026-11-09-mac17-2-chromium-personal`에 별도로 보존한다.

## 첫 공개에 남은 것

- 공개 접근 전환 여부 확인. 현재 owner-only 정책을 유지한다.
- 실제 Obsidian 원문 경로 확인 후 기존 `sync:obsidian` 흐름으로 글 작성·검증·별도 PR.
- 발행된 글의 실제 URL을 `articles`에 등록하고 양방향 링크를 배포에서 확인.
- 공개 전환 시 인증 없는 새 context에서 같은 핵심 흐름을 다시 확인.

`lab.fantajin.com` DNS/도메인을 설정했다고 주장하지 않는다. 도메인 연결은 아직 하지 않았다. GitHub Actions CI는 사용자 요청대로 제거 상태다.
