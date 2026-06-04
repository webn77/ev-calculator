# Handoff

## Active Snapshot

- active_project: ev-calculator
- active_issue: EV-011
- gate_state: pending (배포 준비 완료 = verification_ready, 실배포는 사용자 수행 후 full gate)
- active_sprint: v0.1.0-starter

Next action: 이동원님이 DEPLOY.md 절차로 Vercel 실배포 → 스모크 점검 후 EV-011 full gate. 또는 남은 이슈(EV-010 챗봇·EV-002 연료프록시·EV-012·013) 진행.

## Session Notes

- Starter state views are generated from `.ai-os/current.md` and `.ai-os/projects.yaml`. (issue-use CLI가 handoff 재생성 → 상세는 이슈 파일에)

## 진행 상태 (2026-06-05)

- 통과: EV-001(DB)·003(셸)·004(STEP1)·005(STEP2)·006(STEP3)·007(STEP4)·**008(충전타입)·009(충전요금)·014(입력폼폴리시)**.
- **EV-011(배포)=준비완료(verification_ready)** — 코드/설정 검증 끝, 실배포·설치성·자동배포는 사용자 수행 후 확인(DEPLOY.md).
- 데이터: ev_models 153(승용72·화물46·승합35) / local_subsidies 25 / charging_types 4 / electricity_rates 2(완속294.3·급속347.2). ev_compatible_chargers 0행(규칙기반 대체).

## 이번 세션 산출

- STEP4(EV-007): model.ts 손익분기점 함수 + Step4Result.tsx(Chart.js 누적비용 차트·교차점) + React.lazy 코드분할. 의존성 chart.js·react-chartjs-2.
- 입문가이드(008·009): src/features/guide/(model·useGuideData·ChargingTypesGuide·ChargingRatesGuide). 충전타입 호환은 출시시기 규칙기반.
- 입력폼폴리시(014): NumberField required(*)·키차단(onKeyDown)·붙여넣기정규화(onPaste)·인라인에러(error/onBlur). Step1·2·3 호출부 보강.
- 탭바 고정: TabBar.tsx absolute→fixed(스크롤해도 하단 고정). EV-003 후속 폴리시.
- 배포준비(011): public/(manifest.webmanifest·sw.js·icon-192/512·apple-touch-icon·icon.svg) + vercel.json(SPA fallback+캐시) + index.html 링크 + main.tsx SW등록(PROD) + DEPLOY.md.
- EV-015(결과 공유하기) 백로그 등록(A 링크인코딩+B Web Share API, 이미지공유 제외).

## 🔴 미결 / 후속

- **GitHub push 완료(2026-06-05)**: github.com/webn77/ev-calculator (PUBLIC, main, commit 34b2c79). origin이 POKit2 starter → 이 repo로 변경됨. gh 계정 webn77로 push(자격증명 헬퍼 `gh auth git-credential`).
- **EV-011 실배포(남음)**: Vercel 연결만 하면 됨. vercel.com 로그인 → webn77/ev-calculator import → 환경변수(VITE_SUPABASE_URL·VITE_SUPABASE_ANON_KEY, 로컬 .env에 있음) → Deploy. DEPLOY.md 참고. 계정·배포클릭은 사용자 직접.
- **외제차 데이터**: 수입 전기승용 누락(국산+테슬라만). 별도 세션에서 수집 중(사용자).
- **완속 단가**: electricity_rates 완속 294.3원=공공충전 요금, 집충전(한전~150원)과 불일치 — 미결.
- EV-010(챗봇)·EV-002(연료프록시)·EV-012(인증·저장)·EV-013(백오피스): 미착수.

## 코드 구조

- 계산기: src/features/calculator/(model.ts·Step1~4·useEvModels·useStep3Data). CalculatorPage가 step1~3·evModel 보유.
- 가이드: src/features/guide/. GuidePage가 ChargingTypes+ChargingRates 섹션.
- 공용: src/components/NumberField.tsx(숫자전용·필수·인라인에러), TabBar.tsx(fixed).

## 환경

- stack: React+Vite+TS+Tailwind v4 + Chart.js. 앱 repo 루트. npm install 샌드박스 해제 필요.
- .env: VITE_SUPABASE_URL·ANON_KEY(공개키, gitignore). SW는 PROD 빌드에서만 등록.
- dev 서버 5173(Claude Preview serverId 1b04b0f0). 프로덕션 프리뷰는 npm run preview.
