# 배포 가이드 (EV-011)

앱은 **푸시만 하면 배포되는 상태**까지 준비됐습니다. 아래는 이동원님이 직접 수행하는 단계입니다.
(계정 생성·공개 게시·환경변수 입력은 안전상 직접 하셔야 합니다.)

## 0. 사전 확인 (이미 준비됨)
- `vercel.json` — SPA fallback(`/(.*) → /index.html`) + 캐시 헤더
- `public/manifest.webmanifest` + `public/sw.js` + 아이콘(192·512·apple-touch) — PWA
- `index.html` — manifest·아이콘 링크, apple-web-app 메타
- `src/main.tsx` — Service Worker 등록(프로덕션 빌드에서만)
- 빌드 확인: `npm run build` → `dist/` 생성(검증 완료)

## 1. GitHub 저장소 푸시
```bash
cd ~/projects/study/ev-calculator
git add -A
git commit -m "feat: EV 손익계산기 + 입문가이드 + PWA 배포준비"
git push origin main      # 또는 작업 브랜치
```
> 비공개 정보 점검: `.env`는 `.gitignore`에 있어 커밋되지 않음(anon 키는 공개키라 빌드에 인라인돼도 무방).

## 2. Vercel 프로젝트 연결
1. https://vercel.com 로그인(GitHub 계정 연동)
2. **Add New → Project** → 이 저장소(webn77/ev-calculator) Import
3. Framework Preset: **Vite** 자동 감지(빌드 `npm run build`, 출력 `dist`)

## 3. 환경변수 설정 (Vercel 대시보드)
Project → Settings → Environment Variables 에 추가:
| Key | Value | 비고 |
|---|---|---|
| `VITE_SUPABASE_URL` | (Supabase 프로젝트 URL) | 로컬 `.env`와 동일 |
| `VITE_SUPABASE_ANON_KEY` | (anon 공개키) | 로컬 `.env`와 동일 |
> 두 값은 로컬 `.env`에 있음. service_role 키·DB 비밀번호는 **절대 넣지 말 것**.

## 4. 배포 실행
- **Deploy** 클릭 → 빌드·배포 → 공개 URL 발급
- 이후 `git push` 시 자동 재배포

## 5. 배포 후 스모크 점검 (공개 URL에서)
- [ ] 홈/계산기/입문가이드 탭 이동
- [ ] STEP1~4 손익 계산 + 손익분기점·차트
- [ ] `/calculator`·`/guide` **직접 접속·새로고침 404 없음**(SPA fallback)
- [ ] 입문가이드 충전타입·요금 표시
- [ ] 모바일에서 "홈 화면에 추가"(PWA 설치) 동작
- [ ] (선택) Lighthouse → PWA installable 통과

## 남은 후속(이번 범위 아님)
- AI 챗봇(EV-010) — Claude API 프록시(EV-002) 필요
- 결과 공유(EV-015) — 배포 후 실제 링크 공유 동작
