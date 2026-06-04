# EV 손익 계산기 · 입문 가이드

전기차 구매 시 **내연차 대비 손익(TCO)과 손익분기점**을 계산하고, 전기차가 처음인 사람을 위한 **충전 타입·요금 입문 가이드**를 제공하는 모바일 우선 웹앱입니다. (명지대 소프트웨어개발 프로젝트)

## 주요 기능

### 🧮 손익 계산기 (4단계)
1. **현재 차량** — 연료종류·공인연비·연료단가·월주행거리·유지비 입력 → 내연차 월 비용
2. **전기차 선택** — 차종(승용·화물·승합) → 브랜드 → 모델. 국고보조금 자동 표시
3. **지자체 보조금 + 충전 환경** — 거주 지역별 지자체 보조금으로 실구매가 실시간 계산 + 완속/급속 충전 비율로 월 충전비 산출
4. **결과** — 내연차 vs 전기차 월비용 비교, **손익분기점(N년 N개월)**, Chart.js 누적비용 차트(교차점 강조)

### 📘 입문 가이드
- **충전 타입** — AC완속·DC급속·DC콤보·차데모 설명 + 출시 시기별 호환 충전기 안내
- **충전 요금** — 환경부 기준 완속·급속 단가 + 완충 비용 예시

### 📱 PWA
- 홈 화면 추가 · 기본 오프라인 캐싱 지원

## 기술 스택

| 영역 | 사용 |
|---|---|
| 프론트엔드 | React 18 · Vite 5 · TypeScript · Tailwind CSS v4 |
| 라우팅 | react-router-dom v6 (BrowserRouter) |
| 차트 | Chart.js · react-chartjs-2 |
| 데이터 | Supabase (PostgreSQL, anon 읽기 전용 RLS) |
| 배포 | Vercel (SPA fallback) |

## 로컬 실행

```bash
npm install
cp .env.example .env   # VITE_SUPABASE_URL · VITE_SUPABASE_ANON_KEY 채우기
npm run dev            # http://localhost:5173
```

## 환경변수

| 키 | 설명 |
|---|---|
| `VITE_SUPABASE_URL` | Supabase 프로젝트 URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon 공개키 (읽기 전용) |

> ⚠️ service_role 키·DB 비밀번호는 클라이언트·repo에 절대 두지 않습니다.

## 데이터

- `docs/ev-calculator/raw-data/_ev-models.json` — EV 모델 마스터(승용·화물·승합 + 수입차)
- `docs/ev-calculator/raw-data/<지역>.json` — 지역별 지자체 보조금
- `docs/ev-calculator/raw-data/build-seed.mjs` — JSON → `supabase/migrations/0002_seed.sql` 생성(만원→원)

```bash
node docs/ev-calculator/raw-data/build-seed.mjs   # 시드 SQL 재생성
```

## 배포

`DEPLOY.md` 참고 — GitHub 푸시 → Vercel 연결 → 환경변수 → Deploy.

## 빌드

```bash
npm run build     # tsc + vite build → dist/
npm run preview   # 프로덕션 미리보기
```

---

> 이 프로젝트는 [POKit2](https://github.com/dongwonlee222/POKit2) AI 작업 하네스로 이슈 기반 개발되었습니다. 관리 파일은 `.ai-os/`·`projects/ev-calculator/issues/`에 있습니다.
