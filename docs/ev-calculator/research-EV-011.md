# EV-011: PWA 변환 및 Vercel 배포 자동화 연구 보고서

이 문서는 전기차 구매 손익 계산기 서비스(`ev-calculator`)를 Progressive Web App(PWA)으로 전환하고, GitHub 연동을 통해 Vercel로 자동 배포(CD)하며, 실시간 데이터 조회 및 챗봇을 위한 Vercel Serverless Functions 프록시를 구축하는 기술 사양 및 구현 가이드를 제공합니다.

---

## 1. PWA (Progressive Web App) 설정 및 가이드라인

Lighthouse의 PWA "Installable" 심사 기준을 완전히 충족하고 오프라인 상태에서도 동작하는 애플리케이션을 구현하기 위한 설정입니다.

### 1.1 Web App Manifest (`manifest.json`) 설정
PWA가 모바일 및 데스크톱 기기에 앱처럼 설치되기 위해 프로젝트 루트의 퍼블릭 폴더(예: `public/manifest.json`)에 아래와 같이 구성합니다.

```json
{
  "$schema": "https://json.schemastore.org/web-manifest-combined.json",
  "name": "전기차 구매 손익 계산기 (EV Calculator)",
  "short_name": "전기차 계산기",
  "description": "내연기관 차량 대비 전기차 구매 시의 TCO(총 소유 비용), 국고/지자체 보조금, 충전 요금 비교 및 AI 챗봇을 활용한 입문 가이드를 제공합니다.",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait-primary",
  "background_color": "#ffffff",
  "theme_color": "#0056b3",
  "categories": ["utilities", "finance"],
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/icons/icon-maskable-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "maskable"
    },
    {
      "src": "/icons/icon-maskable-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ]
}
```

> [!IMPORTANT]
> **Lighthouse PWA 설치 가이드라인 필수 요소**
> - **아이콘 규격**: 최소한 `192x192px` 및 `512x512px` 아이콘이 포함되어야 합니다.
> - **마스크 가능(Maskable) 아이콘**: 안드로이드 등 다양한 OS 기기에서 아이콘이 잘리지 않고 예쁘게 표시되기 위해 `purpose: "maskable"`로 지정된 아이콘이 필수적입니다.
> - **Display 모드**: 브라우저 주소창을 숨기고 네이티브 앱처럼 동작하게 하려면 `standalone` 또는 `fullscreen` 설정이 필요합니다.

---

### 1.2 서비스 워커 (`service-worker.js`) 구현
오프라인 기능을 제공하고 Lighthouse 설치 가능 판정을 받기 위한 서비스 워커 코드입니다. 정적 자원은 선캐싱(Pre-caching)하며, 기타 자원은 상황에 맞는 캐싱 전략을 적용합니다.

#### 1.2.1 서비스 워커 등록 스크립트 (`index.html` 또는 메인 JS)
```javascript
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then((registration) => {
        console.log('ServiceWorker registration successful with scope: ', registration.scope);
      })
      .catch((error) => {
        console.error('ServiceWorker registration failed: ', error);
      });
  });
}
```

#### 1.2.2 서비스 워커 파일 전문 (`service-worker.js`)
이 코드는 별도의 빌드 도구 없이 브라우저에서 직접 실행 가능한 바닐라 자바스크립트 기반 서비스 워커입니다.

```javascript
const CACHE_NAME = 'ev-calculator-v1';

// 초기 로딩 시 필수 정적 자산 선캐싱 목록
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/src/main.js',
  '/src/style.css',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-192x192.png',
  '/icons/icon-maskable-512x512.png'
];

// 1. 설치(Install) 이벤트: 필수 자산 캐싱
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Pre-caching static assets');
        return cache.addAll(PRECACHE_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// 2. 활성화(Activate) 이벤트: 구버전 캐시 정리
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. 패치(Fetch) 이벤트: 리소스 요청 가로채기 및 캐싱 전략 분기
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 규칙 A: Vercel Serverless Functions API 프록시 요청 (/api/*)
  // 실시간 유가 정보 및 AI 챗봇 응답은 서비스 워커 레벨에서 캐싱하지 않고 통과시킵니다.
  if (url.pathname.startsWith('/api/')) {
    return; // Network Only (서비스 워커 관여 배제)
  }

  // 규칙 B: 이미지 및 폰트 등 거의 정적인 미디어 파일 (Cache-First)
  if (
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
          return cachedResponse; // 캐시 반환
        }
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone()); // 캐시에 복사본 저장
          }
          return networkResponse;
        } catch (error) {
          console.error('[Service Worker] Fetch failed for image:', error);
          throw error;
        }
      })
    );
    return;
  }

  // 규칙 C: HTML, CSS, JS 파일 (Stale-While-Revalidate)
  // 빠른 로딩을 위해 기존 캐시를 즉시 서빙하고 백그라운드에서 신규 리소스를 fetch하여 캐시를 갱신합니다.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(request);
      
      const networkFetch = fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      }).catch((err) => {
        console.warn('[Service Worker] Network update failed, serving cached copy if exists:', err);
      });

      return cachedResponse || networkFetch;
    })
  );
});
```

---

### 1.3 Vite PWA 플러그인 설정 (Vite 빌드 사용 시 대안)
프로젝트가 Vite 기반일 경우, 수동으로 작성하는 대신 빌드 타임에 서비스 워커와 매니페스트를 자동 생성해주는 `vite-plugin-pwa`를 구성하는 방식입니다.

```javascript
// vite.config.js 예시
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: '전기차 구매 손익 계산기',
        short_name: '전기차 계산기',
        description: '전기차 구매 손익 분석 및 가이드',
        theme_color: '#0056b3',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /.*/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'general-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 24 * 60 * 60 // 1일
              }
            }
          }
        ]
      }
    })
  ]
});
```

---

### 1.4 HTML 마크업 및 Lighthouse 요구사항
`index.html` 파일의 `<head>` 영역에 아래 설정을 반드시 선언해야 모바일 디바이스 지원 및 PWA 심사를 통과합니다.

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <!-- 모바일 뷰포트 반응형 설정 -->
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  
  <!-- 주소창 테마 색상 설정 (PWA 헤더 영역 색상 일치) -->
  <meta name="theme-color" content="#0056b3">
  
  <!-- manifest.json 연결 -->
  <link rel="manifest" href="/manifest.json">
  
  <!-- Apple 기기 전용 웹앱 아이콘 추가 -->
  <link rel="apple-touch-icon" href="/icons/icon-192x192.png">
  
  <title>전기차 구매 손익 계산기</title>
</head>
<body>
  <div id="app"></div>
</body>
</html>
```

---

## 2. Vercel 자동 배포 (CD) 및 프로젝트 설정

Vercel은 프로젝트 소스 코드를 GitHub에 커밋 및 푸시하면 즉시 빌드와 클라우드 배포를 자동으로 수행하는 무중단 배포를 지원합니다.

### 2.1 Git 통합 및 브랜치별 배포 전략
- **Production 배포**: `main` 또는 `master` 브랜치에 코드가 푸시되거나 Pull Request가 병합되면 프로덕션 URL로 자동 빌드 및 배포가 수행됩니다.
- **Preview 배포**: 피처 브랜치(예: `feat/step1-calculator`)에 푸시가 발생하거나 신규 Pull Request가 오픈되면, 해당 변경사항만 독립적으로 반영된 Preview 배포 링크가 자동 생성되어 라이브 상태에서 기획서 명세 검증이 가능합니다.

### 2.2 환경 변수 (Environment Variables) 설정
데이터베이스 자격 증명 및 AI 챗봇 연결용 외부 서비스 인증 정보는 코드에 하드코딩해서는 안 되며, Vercel 환경 변수로 관리해야 합니다.

1. **Dashboard 설정**: Vercel 프로젝트 대시보드 -> **Settings** -> **Environment Variables**로 진입합니다.
2. **등록 환경 변수 목록**:
   - `SUPABASE_URL`: Supabase 프로젝트 주소
   - `SUPABASE_ANON_KEY`: Supabase 익명 API 클라이언트 키
   - `OPINET_API_KEY`: 한국석유공사 오피넷 API 키 (유가 데이터 획득용)
   - `ANTHROPIC_API_KEY`: Anthropic Claude API 인증 키 (챗봇 연결용)
3. **로컬 개발 동기화**: Vercel CLI가 설치된 경우, 터미널에서 다음 명령어를 실행하여 로컬 `.env` 파일을 원격 Vercel 서버의 설정 정보와 동기화할 수 있습니다.
   ```bash
   vercel env pull .env.local
   ```

---

### 2.3 `vercel.json` 구성 파일 명세
애플리케이션의 라우팅, API 프록시 매핑, 그리고 정적 빌드 결과물 경로를 지정하기 위한 설정 파일입니다. 프로젝트 루트 디렉토리에 배치합니다.

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "version": 2,
  "cleanUrls": true,
  "rewrites": [
    {
      "source": "/api/fuel-price",
      "destination": "/api/fuel-price.js"
    },
    {
      "source": "/api/chat",
      "destination": "/api/chat.js"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        }
      ]
    },
    {
      "source": "/icons/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

> [!NOTE]
> **Vercel 설정 세부 사항**
> - **`cleanUrls`**: `.html` 확장자를 제거하고 더 세련된 도메인 URL로 라우팅을 지원합니다.
> - **`rewrites`**: `/api/fuel-price`와 `/api/chat` 경로 호출을 각각 `/api/fuel-price.js`와 `/api/chat.js` 백엔드 서버리스 파일로 연결하고, 그 외 모든 웹 프론트엔드 라우팅은 싱글 페이지 애플리케이션(SPA) 특성을 살려 `/index.html`로 폴백 처리합니다.
> - **`headers`**: 보안 강화를 위한 기본 HTTP 보안 헤더 설정 및 PWA 아이콘용 캐싱 최적화 설정을 내장합니다.

---

## 3. Vercel Functions API 프록시 구현

보안 정책(CORS) 우회 및 클라이언트 측 API 키 유출 방지를 위해 Vercel Serverless Functions로 프록시를 생성합니다. 별도의 서버 프레임워크(Express 등)를 쓰지 않는 Zero-Config Node.js 런타임을 이용합니다.

### 3.1 유가 정보 조회 프록시 (`api/fuel-price.js`)
오피넷 오픈 API를 호출하여 시도별 평균 유가 정보를 획득하는 API 프록시입니다. 일일 API 요청 횟수 제한(1,500회)을 준수하고 오프라인 가용성을 높이기 위해 **Graceful Fallback** 및 **Edge 캐싱** 전략이 적용되었습니다.

```javascript
// api/fuel-price.js
/**
 * Vercel Serverless Function: 오피넷 유가 정보 조회 프록시
 */
export default async function handler(req, res) {
  // CORS 대응을 위한 기본 CORS 헤더 설정
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed (GET 만 허용됩니다)' });
    return;
  }

  // 1단계: 환경 변수 무결성 검증
  const OPINET_API_KEY = process.env.OPINET_API_KEY;
  if (!OPINET_API_KEY) {
    console.error('환경 변수 OPINET_API_KEY가 로드되지 않았습니다.');
    // API 키 누락 시 백업 데이터로 대체 반환 (시스템 동작 보장)
    return res.status(200).json(getFallbackFuelPrices('API_KEY_MISSING'));
  }

  try {
    // 2단계: 오피넷 전국 주유소 평균 가격 API 호출
    // out: json, code: 오피넷 인증키
    const targetUrl = `https://www.opinet.co.kr/api/avgAllPrice.do?out=json&code=${OPINET_API_KEY}`;
    
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Vercel Serverless Function)'
      }
    });

    if (!response.ok) {
      throw new Error(`오피넷 서버 응답 오류: Status ${response.status}`);
    }

    const data = await response.json();
    
    // 오피넷 정상 데이터가 아니거나 응답 구조 이상 시 예외 처리
    if (!data || !data.RESULT || !data.RESULT.OIL) {
      throw new Error('오피넷 반환 데이터가 비어있거나 무효합니다.');
    }

    // 3단계: 성공 시 브라우저 및 Vercel Edge 캐싱 설정 적용
    // 유가는 하루 단위로 변동하므로, 12시간 동안 CDN 캐싱 처리하여 호출 쿼터를 극적으로 아낍니다.
    res.setHeader('Cache-Control', 'public, max-age=43200, s-maxage=43200');
    return res.status(200).json({
      success: true,
      source: 'opinet_api',
      timestamp: new Date().toISOString(),
      prices: data.RESULT.OIL
    });

  } catch (error) {
    console.error('오피넷 가격 데이터 호출 실패:', error.message);
    // 4단계: 호출 한도 초과 또는 네트워크 오류 발생 시 Graceful Fallback 발동
    const fallbackData = getFallbackFuelPrices('NETWORK_OR_API_LIMIT_EXCEEDED');
    return res.status(200).json(fallbackData);
  }
}

/**
 * 오피넷 장애 대응용 고정 유가 데이터 팩토리
 * @param {string} reason 장애 코드
 */
function getFallbackFuelPrices(reason) {
  return {
    success: true,
    source: 'fallback_mock',
    reason: reason,
    timestamp: new Date().toISOString(),
    // 2026년 기준 대한민국 전국 평균 유가를 기본 템플릿으로 제공
    prices: [
      {
        PRODCD: 'B027',
        PRODNM: '휘발유',
        PRICE: 1650.00
      },
      {
        PRODCD: 'D047',
        PRODNM: '경유',
        PRICE: 1510.00
      },
      {
        PRODCD: 'K015',
        PRODNM: '부탄(LPG)',
        PRICE: 1040.00
      },
      {
        PRODCD: 'B034',
        PRODNM: '고급휘발유',
        PRICE: 1890.00
      }
    ]
  };
}
```

---

### 3.2 AI 챗봇 API 프록시 (`api/chat.js`)
사용자의 전기차 입문 관련 질문(충전타입, 충전요금 등)을 받아 Anthropic Claude API로 연결해주는 백엔드 API 프록시입니다. 클라이언트에 `ANTHROPIC_API_KEY`를 유출하지 않고 안전하게 동작합니다.

```javascript
// api/chat.js
/**
 * Vercel Serverless Function: Anthropic Claude API 연동 챗봇 프록시
 */
export default async function handler(req, res) {
  // CORS 대응을 위한 기본 CORS 헤더 설정
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed (POST 만 허용됩니다)' });
    return;
  }

  // 1단계: API 인증 키 로드 검증
  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  if (!ANTHROPIC_API_KEY) {
    console.error('환경 변수 ANTHROPIC_API_KEY가 지정되지 않았습니다.');
    res.status(500).json({ error: '서버 챗봇 설정 오류: AI 서비스 키가 정의되지 않았습니다.' });
    return;
  }

  // 2단계: 클라이언트 메시지 요청 추출
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: '요청 바디에 messages 배열이 포함되어야 합니다.' });
    return;
  }

  // 3단계: 입문 가이드에 특화된 시스템 지침 선언
  const SYSTEM_PROMPT = `
당신은 대한민국 대표 전기차 입문 가이드 서비스(EV Calculator)의 AI 도움말 어시스턴트입니다.
사용자는 전기차 구매에 관심이 많은 예비 오너 및 초보 오너들입니다.
아래의 원칙을 바탕으로 전문성 있고 명쾌하게 답변해주세요.

[핵심 답변 원칙]
1. 친절하고 신뢰감 높은 말투(존댓말)를 사용합니다.
2. 답변 범위는 전기차 충전 타입(급속/완속, 5핀, 7핀, DC콤보, CCS, 테슬라 NACS 등), 국내 충전 요금제, 보조금 신청 절차, 전기차 구매 혜택 등으로 한정합니다.
3. 내연차와 전기차의 유지비 차이를 묻는 경우, 본 사이트의 '손익 계산기(TCO 계산기)' 메뉴를 이용하면 상세한 연간 손익분기점을 추적할 수 있음을 자연스럽게 안내하세요.
4. 모호하거나 잘못된 충전 정보는 환경부(ev.or.kr) 고시 최신 규정을 참고할 수 있도록 유도합니다.
5. 마크다운 형식을 적극 활용하여 가독성을 높입니다.
`;

  try {
    // 4단계: Anthropic Messages API 호출
    const targetUrl = 'https://api.anthropic.com/v1/messages';
    
    const requestBody = {
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      system: SYSTEM_PROMPT.trim(),
      messages: messages.map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
      }))
    };

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorDetail = await response.text();
      throw new Error(`Claude API 호출 실패 (상태 코드: ${response.status}): ${errorDetail}`);
    }

    const result = await response.json();
    
    // 5단계: 응답 성공
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    return res.status(200).json({
      success: true,
      message: {
        role: 'assistant',
        content: result.content[0].text
      }
    });

  } catch (error) {
    console.error('Claude API 통신 에러:', error.message);
    return res.status(500).json({
      error: 'AI 챗봇 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      detail: error.message
    });
  }
}
```

---

## 4. 최종 통합 배포 및 기능 점검 체크리스트

모든 작업이 완료된 후, PWA 및 배포 기능이 원활히 동작하는지 확인하기 위한 절차입니다.

### 4.1 배포 후 테스트 명령어 및 절차
1. **POKit 상태 검사**:
   ```bash
   node scripts/pokit-doctor.mjs
   ```
   이상이 없어야 하며 이슈 상태가 정상 반영되는지 점검합니다.
2. **Lighthouse 감사**:
   - Vercel 공개 도메인 URL로 접속합니다.
   - 크롬 개발자 도구 -> `Lighthouse` 탭을 엽니다.
   - `Progressive Web App` 항목만 체크한 뒤 보고서를 생성합니다.
   - **설치 가능성(Installable)** 여부와 **네트워크 연결이 실패해도 200 반환(Offline support)** 항목에 초록색 통과 불빛이 켜지는지 검증합니다.

### 4.2 스모크 점검 항목
- [ ] 오프라인 모드(크롬 Network 탭에서 `Offline` 선택) 전환 시, 메인 홈 화면과 스타일시트, PWA 매니페스트 등이 깨지지 않고 정상 로드되는가?
- [ ] 홈 화면 추가(설치) 팝업 창이 정상적으로 노출되며 아이콘 해상도가 뭉개지지 않고 등록되는가?
- [ ] `/api/fuel-price` 요청이 Vercel 서버리스 캐시를 통해 즉각 응답을 보장하며 실패 시 Graceful Fallback 데이터가 올바르게 전송되는가?
- [ ] Claude API 챗봇이 전기차 입문 지식에 부합하는 적합한 대답을 도출하는가?
