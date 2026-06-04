# Tailwind / Vanilla CSS 레이아웃 구조 연구 (EV-003)

이 문서는 전기차 손익 계산기 및 입문 가이드(EV-003) 구현을 위해, 반응형 대시보드 셸 구조, 모던 SPA 탭바 내비게이션, 모바일 iOS 안전 영역(Safe Area) 처리, Vanilla JS 라우팅 제어, 대시보드 그리드 및 바로가기 카드 UI 디자인을 설계하고 최적화한 기술 연구 자료입니다.

---

## 1. 개요 및 설계 목표

전기차 손익 계산기 서비스는 사용자가 모바일(스마트폰)과 데스크톱(PC) 환경 모두에서 막힘없이 접근할 수 있는 **반응형 웹앱(Responsive Web App)** 디자인을 지향합니다.
- **모바일 환경**: 한 손 조작이 용이하도록 화면 하단에 **고정형 글래스모피즘 탭바(Bottom Tab Bar)**를 제공합니다.
- **데스크톱 환경**: 좌측 영역에 **고정형 사이드바(Sidebar)**를 제공하여 가로 해상도를 효율적으로 활용합니다.
- **화면 구성**: 홈 화면, 손익 계산기(스텝퍼 UI), 입문 가이드의 3개 탭으로 구성되며, 브라우저 새로고침 없이 화면이 즉각적으로 전환되는 SPA(Single Page Application) 방식을 구현합니다.

---

## 2. 반응형 앱 셸(App Shell) 레이아웃 구조

모바일과 데스크톱의 레이아웃을 하나의 마크업 구조로 효율적으로 융합하기 위해 **모바일 퍼스트(Mobile-First)** 단위와 Tailwind CSS의 화면 크기별 제어 클래스를 사용합니다.

### 2.1 통합 레이아웃 구조 스켈레톤 (HTML)

```html
<!DOCTYPE html>
<html lang="ko" class="h-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
<head>
  <meta charset="UTF-8" />
  <!-- iOS safe area 지원을 위한 viewport-fit=cover 필수 추가 -->
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>EV 손익 계산기 & 가이드</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="h-full overflow-hidden font-sans antialiased">

  <!-- 전체 레이아웃 컨테이너 -->
  <div class="relative flex h-full w-full overflow-hidden">
    
    <!-- 1. 데스크톱용 고정 사이드바 (lg 해상도 이상 노출) -->
    <aside class="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-64 lg:border-r lg:border-slate-200 lg:bg-white lg:dark:border-slate-800 lg:dark:bg-slate-900">
      <div class="flex h-16 items-center px-6 border-b border-slate-100 dark:border-slate-800">
        <span class="text-lg font-bold tracking-tight text-emerald-600 dark:text-emerald-400">⚡ EV Calculator</span>
      </div>
      <!-- 데스크톱 네비게이션 링크 -->
      <nav class="flex-1 space-y-1 px-4 py-4 overflow-y-auto">
        <a href="#home" data-route class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all">
          <svg class="nav-icon h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
          <span class="nav-text">홈</span>
        </a>
        <a href="#calculator" data-route class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all">
          <svg class="nav-icon h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
          <span class="nav-text">손익 계산기</span>
        </a>
        <a href="#guide" data-route class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all">
          <svg class="nav-icon h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
          <span class="nav-text">입문 가이드</span>
        </a>
      </nav>
    </aside>

    <!-- 2. 메인 뷰포트 컨테이너 -->
    <div class="flex flex-1 flex-col overflow-hidden lg:pl-64">
      
      <!-- 상단 탑 헤더 (앱 타이틀 및 다크모드 대응 등) -->
      <header class="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 id="page-title" class="text-base font-bold text-slate-800 dark:text-slate-100">홈</h1>
        <div class="flex items-center gap-4">
          <span class="inline-flex items-center rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/35 dark:text-emerald-300">2026 보조금 반영</span>
        </div>
      </header>

      <!-- 실제 메인 콘텐츠가 변경/스크롤되는 스크롤 컨테이너 -->
      <!-- 모바일에서는 하단 탭바 높이(pb-20) 만큼 패딩을 주고, 데스크톱(lg:pb-6)에서는 리셋합니다 -->
      <main class="flex-1 overflow-y-auto px-4 py-6 md:px-8 pb-20 lg:pb-6">
        <div class="mx-auto max-w-4xl space-y-6">
          
          <!-- 홈 탭 화면 영역 -->
          <section id="home-view" class="tab-view opacity-100 transition-opacity duration-200">
            <!-- 홈 화면 내용 삽입 -->
          </section>

          <!-- 손익 계산기 탭 화면 영역 -->
          <section id="calc-view" class="tab-view hidden opacity-0 transition-opacity duration-200">
            <!-- 계산기 스텝퍼 내용 삽입 -->
          </section>

          <!-- 입문 가이드 탭 화면 영역 -->
          <section id="guide-view" class="tab-view hidden opacity-0 transition-opacity duration-200">
            <!-- 가이드 목록 내용 삽입 -->
          </section>

        </div>
      </main>
    </div>

    <!-- 3. 모바일 하단 탭바 (lg 미만 화면 노출) -->
    <!-- iOS 하단 safe area 높이를 고려한 패딩 및 연동 설계 -->
    <nav class="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around bg-white/70 border-t border-slate-200/50 backdrop-blur-lg px-2 pb-[env(safe-area-inset-bottom)] pt-2 dark:bg-slate-900/70 dark:border-slate-800/50 lg:hidden shadow-xl">
      <a href="#home" data-route class="flex flex-col items-center justify-center flex-1 py-1 group relative">
        <svg class="nav-icon h-6 w-6 transition-all duration-200 group-active:scale-95" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
        <span class="nav-text text-[10px] mt-1 transition-all duration-200">홈</span>
        <!-- 활성화 표시 하단 도트(Dot) 인디케이터 -->
        <span class="nav-indicator absolute bottom-0 h-1 w-4 rounded-full bg-emerald-500 scale-x-0 transition-transform duration-200"></span>
      </a>
      <a href="#calculator" data-route class="flex flex-col items-center justify-center flex-1 py-1 group relative">
        <svg class="nav-icon h-6 w-6 transition-all duration-200 group-active:scale-95" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
        <span class="nav-text text-[10px] mt-1 transition-all duration-200">계산기</span>
        <span class="nav-indicator absolute bottom-0 h-1 w-4 rounded-full bg-emerald-500 scale-x-0 transition-transform duration-200"></span>
      </a>
      <a href="#guide" data-route class="flex flex-col items-center justify-center flex-1 py-1 group relative">
        <svg class="nav-icon h-6 w-6 transition-all duration-200 group-active:scale-95" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
        <span class="nav-text text-[10px] mt-1 transition-all duration-200">가이드</span>
        <span class="nav-indicator absolute bottom-0 h-1 w-4 rounded-full bg-emerald-500 scale-x-0 transition-transform duration-200"></span>
      </a>
    </nav>
    
  </div>

</body>
</html>
```

### 2.2 반응형 레이아웃 셸 핵심 클래스 설명

- `overflow-hidden`: 브라우저 자체의 스크롤바를 숨겨 앱과 유사한 뷰포트 바운더리를 생성합니다.
- `lg:pl-64`: 데스크톱 화면(`width >= 1024px`)이 활성화되면 좌측 사이드바가 가로 64(16rem, 256px)를 차지하므로, 메인 영역의 내부 콘텐츠가 사이드바 뒤로 가려지지 않도록 메인 컨테이너에 `padding-left`를 부여합니다.
- `pb-20 lg:pb-6`: 모바일에서는 고정 하단 탭바 높이 및 세이프티 마진 때문에 본문 최하단 요소가 가려질 수 있어 충분한 아래쪽 여백(`pb-20`)을 제공하며, 데스크톱에서는 탭바가 사라지므로 일반적인 바닥 마진(`pb-6`)으로 리셋합니다.
- `bg-white/70 backdrop-blur-lg`: 글래스모피즘 룩을 구현하기 위해 반투명 백그라운드 색상과 블러 필터를 적용하여, 본문 요소가 스크롤될 때 탭바 너머로 은은하게 비치도록 연출합니다.

---

## 3. 모바일 하단 탭바 디자인 및 iOS 안전 영역 처리

최신 iOS 장치(아이폰 12~16 등)는 화면 하단에 홈바(Home Indicator) 물리 제스처 영역과 둥근 모서리를 가지고 있어, 일반적인 하단 고정(`fixed bottom-0`) 레이아웃 적용 시 홈바가 버튼과 겹쳐 터치가 제대로 되지 않는 치명적인 UX 문제가 발생합니다.

### 3.1 뷰포트 fit 및 safe-area-inset 핵심 사양

1. **HTML 메타태그 구성**:
   반드시 `viewport-fit=cover` 속성을 명시해 주어야 시스템 영역까지 뷰포트 범위가 최대로 확장되어 `safe-area-inset-*` 환경 변수가 올바르게 활성화됩니다.
   ```html
   <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
   ```

2. **Tailwind 안전 영역 제어 클래스**:
   - 하단 탭바 패딩: `pb-[env(safe-area-inset-bottom)]`
     (안전 영역이 없는 디바이스나 데스크톱에서는 `0`으로 계산되고, 아이폰이나 플래그십 안드로이드에서는 홈 바 두께 만큼의 마진이 하단 패딩으로 자동 적용됩니다.)
   - 최소 패딩 안전장치 설계: 모바일 웹 브라우저나 데스크톱에 따라 환경 변수가 무효화될 경우 아래와 같이 최소 하단 패딩을 `max` 수식으로 고정 적용하는 기법을 권장합니다.
     ```html
     <nav class="pb-[max(0.5rem,env(safe-area-inset-bottom))] ...">
     ```

### 3.2 탭바 활성화/비활성화 시각 상태 피드백 디자인

| 구분 | 활성화 상태 (Active) | 비활성화 상태 (Inactive) |
| :--- | :--- | :--- |
| **아이콘 색상** | `text-emerald-600 dark:text-emerald-400` | `text-slate-400 dark:text-slate-500` |
| **텍스트 스타일** | `text-emerald-600 font-semibold dark:text-emerald-400` | `text-slate-500 font-medium dark:text-slate-400` |
| **도트/라인 인디케이터** | 하단 둥근 바 `scale-x-100`으로 연출 | `scale-x-0`으로 완전히 수축하여 미노출 |
| **인터랙션 효과** | 탭 터치 시 `active:scale-95` 모션 적용 | 은은한 호버 피드백 적용 (`group-hover:text-slate-600`) |

---

## 4. Vanilla JS 기반 SPA 라우팅 및 탭 전환 제어

프레임워크 라이브러리를 추가로 사용하지 않고, 오직 표준 Vanilla JS API만으로 구동되는 라우터 시스템을 설계합니다. 이 코드는 URL 해시(`window.location.hash`) 상태를 활용하여 완벽한 모던 SPA 라우팅 및 애니메이션 효과를 구현합니다.

### 4.1 SPA 라우터 컨트롤러 스크립트

```javascript
/**
 * EV-003 SPA Router & Tab Switcher
 */
class EVAppRouter {
  constructor(routes) {
    this.routes = routes; // 예: { '#home': 'home-view', '#calculator': 'calc-view', '#guide': 'guide-view' }
    
    // 네비게이션 시 타이틀 변경 매핑
    this.titles = {
      '#home': '홈',
      '#calculator': '전기차 손익 계산기',
      '#guide': '전기차 입문 가이드'
    };

    // Tailwind 스타일 클래스 토글 구성원
    this.activeClasses = {
      text: ['text-emerald-600', 'dark:text-emerald-400', 'font-semibold'],
      icon: ['text-emerald-600', 'dark:text-emerald-400']
    };
    
    this.inactiveClasses = {
      text: ['text-slate-500', 'dark:text-slate-400', 'font-medium'],
      icon: ['text-slate-400', 'dark:text-slate-500']
    };

    this.init();
  }

  init() {
    // 1. 이벤트 리스너 등록
    window.addEventListener('hashchange', () => this.handleRouting());
    window.addEventListener('DOMContentLoaded', () => this.handleRouting());
  }

  handleRouting() {
    const currentHash = window.location.hash || '#home';
    const activeViewId = this.routes[currentHash];

    if (!activeViewId) {
      console.warn(`라우트를 찾을 수 없습니다: ${currentHash}`);
      return;
    }

    // 2. 화면 전환 애니메이션 적용 및 섹션 표시 제어
    Object.values(this.routes).forEach((viewId) => {
      const viewEl = document.getElementById(viewId);
      if (!viewEl) return;

      if (viewId === activeViewId) {
        // 숨김 해제 후 서서히 나타나는 효과 (페이드인)
        viewEl.classList.remove('hidden');
        // 브라우저 리플로우 유도
        void viewEl.offsetWidth; 
        viewEl.classList.add('opacity-100');
        viewEl.classList.remove('opacity-0');
      } else {
        // 투명화 및 숨김 처리
        viewEl.classList.add('hidden', 'opacity-0');
        viewEl.classList.remove('opacity-100');
      }
    });

    // 3. 타이틀 갱신
    const headerTitleEl = document.getElementById('page-title');
    if (headerTitleEl) {
      headerTitleEl.textContent = this.titles[currentHash] || 'EV Calculator';
    }

    // 4. 모바일 탭바 및 데스크톱 사이드바 활성 메뉴 스타일 갱신
    this.updateNavigationUI(currentHash);
  }

  updateNavigationUI(activeHash) {
    // data-route 속성을 지닌 모든 Anchor 태그를 탐색
    document.querySelectorAll('[data-route]').forEach((link) => {
      const href = link.getAttribute('href');
      const isActive = href === activeHash;
      
      const iconEl = link.querySelector('.nav-icon');
      const textEl = link.querySelector('.nav-text');
      const indicatorEl = link.querySelector('.nav-indicator');

      if (isActive) {
        // 활성화 스타일 입히기
        textEl?.classList.add(...this.activeClasses.text);
        textEl?.classList.remove(...this.inactiveClasses.text);
        
        iconEl?.classList.add(...this.activeClasses.icon);
        iconEl?.classList.remove(...this.inactiveClasses.icon);

        // 하단 도트/라인 가로 스케일 확장 효과
        if (indicatorEl) {
          indicatorEl.classList.remove('scale-x-0');
          indicatorEl.classList.add('scale-x-100');
        }
      } else {
        // 활성화 스타일 제거 및 비활성화 복원
        textEl?.classList.remove(...this.activeClasses.text);
        textEl?.classList.add(...this.inactiveClasses.text);

        iconEl?.classList.remove(...this.activeClasses.icon);
        iconEl?.classList.add(...this.inactiveClasses.icon);

        // 하단 인디케이터 수축 숨김
        if (indicatorEl) {
          indicatorEl.classList.remove('scale-x-100');
          indicatorEl.classList.add('scale-x-0');
        }
      }
    });
  }
}

// 라우터 모듈 인스턴스화 등록
const appRouter = new EVAppRouter({
  '#home': 'home-view',
  '#calculator': 'calc-view',
  '#guide': 'guide-view'
});
```

---

## 5. 홈 화면 레이아웃 및 바로가기 카드 UI

홈 화면(Home View)은 서비스 유입 경로에서 두 핵심 서비스인 **"손익 계산기"**와 **"입문 가이드"**로 진입을 원활히 지원할 수 있도록 고안되었습니다.

```html
<!-- 홈 화면 탭 마크업 -->
<div class="space-y-8 animate-fade-in">
  
  <!-- 서비스 웰컴 배너 -->
  <div class="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 p-6 text-white shadow-md md:p-8">
    <h2 class="text-xl font-bold md:text-2xl">전기차 시대를 위한 완벽한 동반자 ⚡</h2>
    <p class="mt-2 text-sm text-emerald-100 max-w-lg leading-relaxed">
      실제 전기차 구매 비용과 매월 나가는 연료비를 2026년 최신 보조금 정책을 반영하여 상세 분석하고 손익 분기점을 찾아드립니다.
    </p>
  </div>

  <!-- 메인 바로가기 카드 영역 (그리드 레이아웃) -->
  <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
    
    <!-- 1. 손익 계산기 바로가기 카드 -->
    <div class="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800">
      <div>
        <div class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
          <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
        </div>
        <h3 class="mt-4 text-lg font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">전기차 손익 계산기</h3>
        <p class="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          내 차량 모델과 주행 거리를 입력하고 2026년 지자체별 세밀한 전기차 보조금 혜택을 대입하여 내연차 대비 실구매 혜택 분석 및 유지비 회수 기간을 자동 산출합니다.
        </p>
        
        <div class="mt-4 flex flex-wrap gap-2">
          <span class="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">4단계 스텝퍼</span>
          <span class="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/35 dark:text-emerald-300">TCO 총소유비용 분석</span>
        </div>
      </div>
      <div class="mt-6">
        <a href="#calculator" class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-emerald-700 active:scale-98 shadow-sm">
          시작하기
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
        </a>
      </div>
    </div>

    <!-- 2. 전기차 입문 가이드 바로가기 카드 -->
    <div class="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-800">
      <div>
        <div class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400">
          <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
        </div>
        <h3 class="mt-4 text-lg font-bold text-slate-800 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">전기차 입문 가이드</h3>
        <p class="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          국내 충전 환경 필수 정보! 완속/급속 요금 요율표부터 AC완속·DC콤보 등 충전 어댑터 규격 매칭 가이드, 2026 친환경차 신설 혜택까지 전기차 시작 전 필독 지식을 알기 쉽게 안내합니다.
        </p>
        
        <div class="mt-4 flex flex-wrap gap-2">
          <span class="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">충전 요율 가이드</span>
          <span class="inline-flex items-center rounded-full bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-cyan-700 dark:bg-cyan-950/35 dark:text-cyan-300">커넥터 호환성</span>
        </div>
      </div>
      <div class="mt-6">
        <a href="#guide" class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 active:scale-98">
          가이드 읽기
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
        </a>
      </div>
    </div>

  </div>
</div>
```

### 5.1 카드 UI 디자인 상세 기법

1. **상호작용성**: 카드 외곽선 테두리에 은은한 호버 트랜지션(`transition-all hover:-translate-y-1 hover:shadow-lg hover:border-*`)을 탑재하여 입체적인 시각 자극과 조작 피드백을 전달합니다.
2. **테마 일관성**: 두 카드가 명확하게 시각적으로 식별되도록 손익 계산기 카드는 친환경 및 보조금을 상징하는 `emerald` 계열 테마를, 입문 가이드 카드는 정보 기술 및 라이트한 매뉴얼을 나타내기 위해 `cyan` 계열 테마 컬러를 적용하였습니다.
3. **태그 및 메타데이터**: 카드가 담고 있는 주된 기능적 포인트를 뱃지 태그로 명확하게 표현하였습니다.

---

## 6. 동적 EV 대시보드 그리드 구조 및 위젯 예시

앱 내부의 실제 핵심적인 대시보드 화면(계산 결과 리포트나 안내 가이드 대시보드)으로 전환되었을 때 유연한 시각 배치를 가능하게 하는 3열 그리드 시스템과 컴포넌트 마크업 예시입니다.

```html
<!-- 대시보드 반응형 그리드 컨테이너 -->
<div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
  
  <!-- WIDGET 1: 월별 유지비 비교 분석 리스트 -->
  <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div class="flex items-center justify-between">
      <h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200">월별 예상 고정비 비교</h4>
      <span class="text-[10px] text-emerald-500 font-bold bg-emerald-50 px-2 py-0.5 rounded dark:bg-emerald-950/30">유지비 64% 절감</span>
    </div>
    
    <div class="mt-4 space-y-3">
      <!-- 기존 내연차량 비용 바 -->
      <div>
        <div class="flex justify-between text-xs font-medium text-slate-500 mb-1">
          <span>기존 휘발유 내연차 (ICE)</span>
          <span class="font-bold text-slate-700 dark:text-slate-300">425,000 원</span>
        </div>
        <div class="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
          <div class="h-2 rounded-full bg-slate-400" style="width: 100%"></div>
        </div>
      </div>
      <!-- 신규 도입 전기차 비용 바 -->
      <div>
        <div class="flex justify-between text-xs font-medium text-slate-500 mb-1">
          <span>전환 예정 전기차 (EV)</span>
          <span class="font-bold text-emerald-600 dark:text-emerald-400">153,000 원</span>
        </div>
        <div class="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
          <div class="h-2 rounded-full bg-emerald-500" style="width: 36%"></div>
        </div>
      </div>
    </div>
    <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
      <span>연간 누적 절감액</span>
      <span class="font-bold text-slate-700 dark:text-slate-300">약 3,264,000 원 이득</span>
    </div>
  </div>

  <!-- WIDGET 2: 보조금 수령 현황 현황판 -->
  <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200">선택 지역 보조금 요약</h4>
    <p class="text-xs text-slate-400 mt-0.5">거주지: 서울특별시 (2026 보조금 기준)</p>
    
    <div class="mt-4 grid grid-cols-2 gap-3">
      <div class="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
        <span class="text-[10px] text-slate-400 block">최대 국고 보조금</span>
        <span class="text-sm font-bold text-slate-700 dark:text-slate-200">580 만원</span>
      </div>
      <div class="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
        <span class="text-[10px] text-slate-400 block">서울시 지방비 매칭</span>
        <span class="text-sm font-bold text-slate-700 dark:text-slate-200">174 만원</span>
      </div>
    </div>
    
    <div class="mt-3 rounded-xl bg-emerald-500/10 p-3 border border-emerald-500/20 text-center">
      <span class="text-[10px] text-emerald-600 dark:text-emerald-400 block font-semibold">최종 예상 보조금 합산</span>
      <span class="text-base font-extrabold text-emerald-700 dark:text-emerald-300">총 754 만원 지원</span>
    </div>
  </div>

  <!-- WIDGET 3: 충전 타입 매칭 현황판 -->
  <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:col-span-2 lg:col-span-1">
    <h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200">충전 호환 규격</h4>
    
    <div class="mt-3 space-y-2">
      <div class="flex items-center justify-between text-xs rounded-xl border border-slate-100 p-2 dark:border-slate-800">
        <span class="font-medium text-slate-600 dark:text-slate-400">DC 콤보 (급속)</span>
        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">기본 지원</span>
      </div>
      <div class="flex items-center justify-between text-xs rounded-xl border border-slate-100 p-2 dark:border-slate-800">
        <span class="font-medium text-slate-600 dark:text-slate-400">완속 AC 5핀</span>
        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">기본 지원</span>
      </div>
      <div class="flex items-center justify-between text-xs rounded-xl border border-slate-100 p-2 dark:border-slate-800">
        <span class="font-medium text-slate-600 dark:text-slate-400">차데모 / 테슬라 NACS</span>
        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">별도 전용 어댑터</span>
      </div>
    </div>
  </div>

</div>
```

---

## 7. Vanilla CSS 대안 명세 (Pure CSS Layout)

Tailwind CSS 빌드 파이프라인이 포함되지 않은 순수 Vanilla CSS 기반으로 페이지 마크업 및 애니메이션 트랜지션을 구축할 때 적용 가능한 동치 CSS 명세입니다.

### 7.1 Vanilla CSS 레이아웃 규칙

```css
/* 1. 기본 스타일 리셋 및 CSS 변수 */
:root {
  --primary-color: #059669; /* Emerald 600 */
  --primary-light: #34d399; /* Emerald 400 */
  --bg-dark-mode: #090d16;
  --bg-light-mode: #f8fafc;
  --border-light: #e2e8f0;
  --border-dark: #1e293b;
  --sidebar-width: 256px;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  height: 100vh;
  overflow: hidden;
  background-color: var(--bg-light-mode);
}

/* 2. 반응형 앱 셸 레이아웃 구조 */
.app-container {
  display: flex;
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

/* 데스크톱 사이드바 (기본 모바일에서는 미노출) */
.app-sidebar {
  display: none;
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--sidebar-width);
  background-color: #ffffff;
  border-right: 1px solid var(--border-light);
  flex-direction: column;
  z-index: 40;
}

/* 메인 뷰포트 영역 */
.app-viewport {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

/* 스크롤 가능한 본문 영역 */
.main-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 16px 80px 16px; /* 모바일 하단 공간 확보를 위해 pb: 80px */
}

/* 3. iOS 홈 바 제스처 대응 하단 고정 탭바 */
.bottom-tabbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-around;
  background-color: rgba(255, 255, 255, 0.7);
  border-top: 1px solid rgba(226, 232, 240, 0.5);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  padding-top: 8px;
  /* iOS 안전 영역 처리 */
  padding-bottom: env(safe-area-inset-bottom); 
  z-index: 50;
  box-shadow: 0 -4px 6px -1px rgba(0, 0, 0, 0.05);
}

.tabbar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-decoration: none;
  color: #94a3b8;
  font-size: 10px;
  flex: 1;
  padding: 4px 0;
  position: relative;
}

.tabbar-item.active {
  color: var(--primary-color);
  font-weight: 600;
}

/* 탭 전환 페이드인 애니메이션 */
.tab-view {
  display: none;
  opacity: 0;
  transition: opacity 0.2s ease-in-out;
}

.tab-view.active {
  display: block;
  opacity: 1;
}

/* 4. 데스크톱 해상도 대응을 위한 미디어 쿼리 */
@media (min-width: 1024px) {
  .app-sidebar {
    display: flex;
  }
  
  .app-viewport {
    padding-left: var(--sidebar-width); /* 사이드바 가림 방지 */
  }

  .bottom-tabbar {
    display: none; /* 하단 고정바 미노출 */
  }

  .main-content {
    padding-bottom: 24px; /* 바닥 리셋 */
  }
}
```

---

## 8. 요약 및 구현 권장사항

1. **메타태그 설정 점검**:
   모바일 최적화 및 홈 바 간섭 차단을 해결하려면 `<head>` 내에 `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />` 설정이 완벽하게 되어 있는지 검증해야 합니다.
2. **스크롤 버그 방지**:
   레이아웃의 전체 높이를 모바일 브라우저의 주소창 변화에 깨지지 않게 잡기 위해 `h-screen` 외에도, 동적 뷰포트 높이인 `h-[100dvh]`를 결합하는 것을 최적화 설계로 권장합니다.
3. **Vanilla JS SPA 라우팅의 강점**:
   기본 브라우저의 뒤로가기 역사 기록(History API)과 충돌을 막기 위해 `window.location.hash` 변경을 가로채서 컴포넌트 뷰의 `hidden` 및 `opacity` 클래스만 토글하므로, 가볍고 빠른 반응성이 보장됩니다.
