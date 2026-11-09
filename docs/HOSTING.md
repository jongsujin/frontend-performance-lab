# 배포 기록

## 현재 배포

- URL: https://frontend-performance-lab-jongsujin.bubblytoad21.chatgpt.site
- 상태: **owner-only 비공개 production 배포**. 공개 데모가 아니며 공유 범위를 임의 변경하지 않았다.
- Sites project: `appgprj_6af14ddf84f081918caaae5641af32bf`
- 저장 버전: `appgprj_6af14ddf84f081918caaae5641af32bf~appgver_a4cb047ee64c819195b222267f1506a7`
- 배포 ID: `appgdep_6af1516657ac8191b56f5915f5e71ee1`
- 배포 원본 커밋: `f41c457b70439f8890d8a2eef93edfd4c70f26ca` (Sites 별도 저장소)
- 대응하는 canonical 코드: `779dcc48e4b2c77378940ac6970e49b6a2e66433` (이 GitHub 저장소)
- 작성자/커미터: 두 저장소 모두 `jongsujin`의 개인 noreply identity 확인

기존 GitHub 소스를 바꾸어 호스팅에 종속시키지 않았다. 별도 배포 소스의 수정은 `output: "export"`, static `out` hosting manifest, output ignore와 provenance 문서다. 실행 코드는 같은 실험 버전을 유지한다. 별도 배포에서 만든 RunRecord는 Sites 원본 커밋을 기록하며, GitHub 로컬 기준 실행의 커밋과 구분한다.

로컬 배포용 checkout은 gitignore된 `.sites-preview`이며 `.openai/hosting.json`의 project_id를 재사용해야 한다. 새 사이트를 중복 생성하지 않는다. 자격증명이나 접근용 토큰은 파일·Git에 보관하지 않는다. 이 문서의 project/version/deployment ID는 자격증명이 아니다.

## 실제 production 확인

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
