# Roadmap — EV 손익 계산기 & 입문 가이드

> 출처: `프로젝트계획서.md` (이동원 65261010, study-mju/software_dev)
> 진척 상태의 단일 소스는 `.ai-os/issue-index.md`. 이 문서는 큰 그림(일정·산출물·의존)만 담는다.
> updated_at: 2026-06-04

## 한 줄 목표

Vercel 공개 URL에서 동작하는 PWA — EV 손익계산기(4스텝 TCO 분석) + 입문가이드(충전타입·요금·AI 챗봇).

## 2파트 구성

1. **EV 구매 손익 계산기** — 현재 내연차 월비용 vs 전기차 TCO 비교 → 손익분기점 + Chart.js 누적비용 차트
2. **EV 입문 가이드** — 충전 타입 안내 · 환경부 요금 · Claude 챗봇

## 마일스톤 (주차 ↔ 이슈 ↔ 산출물)

| 주차 | 기간 | 이슈 | 산출물 |
| --- | --- | --- | --- |
| 1~2주 | 4/26~5/9 | EV-001 | Supabase 7개 테이블 + 시드 데이터 + read-only RLS |
| 2주 | 5/3~5/9 | EV-002 | Vercel Functions `/api/fuel-price`(오피넷), `/api/chat`(Claude, rate limit) |
| 3주 | 5/10~5/16 | EV-003 | 탭바 + 홈 화면 바로가기 카드 2개 (Tailwind 반응형) |
| 3~4주 | 5/10~5/23 | EV-004 | STEP1 현재차량 입력 + ICE 월 총비용 계산 |
| 4주 | 5/17~5/23 | EV-005 | STEP2 EV 선택 + 국고보조금 자동계산(구간별) |
| 4주 | 5/17~5/23 | EV-006 | STEP3 지자체보조금→실구매가 실시간 + EV 월 총비용 |
| 4주 | 5/17~5/23 | EV-007 | STEP4 TCO 비교 + 손익분기점(N년N개월) + Chart.js 차트 |
| 5주 | 5/24~5/30 | EV-008 | 입문가이드 충전타입 4종 + 호환충전기 필터 |
| 5주 | 5/24~5/30 | EV-009 | 입문가이드 환경부 완속·급속 요금 안내 |
| 5주 | 5/24~5/30 | EV-010 | AI 챗봇(Claude) + 세션 대화 히스토리 |
| 6주 | 5/31~6/5 | EV-011 | PWA(manifest+SW) + Vercel 자동배포 + 전 기능 동작 공개 URL |
| 추가 | 6/4~ | EV-012 | 회원 인증(아이디·이메일 분리, Supabase Auth) + 계산결과 저장 + 아이디찾기. DB 적용 완료(profiles·saved_calculations), UI는 EV-003/007 후 |
| 추가 | 6/5~ | EV-013 | 관리자 백오피스 연동 — ai-native-backoffice(webn77)를 Supabase에 연결, 동적 CRUD + AI 자연어 편집. 자체 구축 대신 기존 도구 활용. 의존 EV-001 |
| 추가 | 배포 전 | EV-014 | 입력 폼 UX 폴리시 — placeholder·숫자전용·필드별 필수안내. 공용 NumberField + 셀렉트 통일. 계산기 완성 후 일괄. 의존 EV-007 |

## 산출물 의존 흐름

```
EV-001 (DB) ──┬──> EV-004~007 (손익계산기 STEP1~4) ──┐
              │                                        │
EV-002 (API) ─┼──> EV-010 (챗봇)                       ├──> EV-011
              │                                        │   (PWA+배포)
EV-003 (셸) ──┴──> EV-008~009 (입문가이드)  ───────────┘   = 공개 URL
```

- **토대**: EV-001(DB) · EV-002(API 프록시) · EV-003(앱 셸) — `depends_on: []`
- **손익계산기**: EV-004→005→006→007 (STEP 체인, 각 STEP은 직전 STEP + DB에 의존)
- **입문가이드**: EV-008 · EV-009(DB·셸 의존) · EV-010(API·셸 의존)
- **통합·배포**: EV-011 (EV-007·008·009·010 후행)

### 이슈별 depends_on (이슈 frontmatter 기준)

| 이슈 | depends_on |
| --- | --- |
| EV-001 / 002 / 003 | `[]` |
| EV-004 | EV-001, EV-003 |
| EV-005 | EV-001, EV-004 |
| EV-006 | EV-001, EV-005 |
| EV-007 | EV-006 |
| EV-008 | EV-001, EV-003 |
| EV-009 | EV-001, EV-003 |
| EV-010 | EV-002, EV-003 |
| EV-011 | EV-007, EV-008, EV-009, EV-010 |

> 실행 순서: EV-001 → EV-002 → EV-003 → 손익계산기(004→005→006→007)/가이드(008·009·010) → EV-011 권장.

## 기술 스택

Cursor/Claude Code · Supabase(PostgreSQL) · Tailwind CSS · Chart.js · Claude API · PWA · GitHub · Vercel(Functions)
