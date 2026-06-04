# Research EV-002: Vercel Functions API Proxy 및 처리율 제한(Rate Limiting) 기술 조사 보고서

본 문서는 오피넷(Opinet) 및 Claude API 키의 클라이언트 측 노출을 방지하기 위해 Vercel Serverless Functions로 서버사이드 프록시를 구축하는 설계와 악의적인 API 호출 남용을 막기 위한 IP 기반 처리율 제한(Rate Limiting) 전략에 대한 조사 보고서입니다.

---

## 1. 시스템 아키텍처 및 데이터 흐름

전체적인 시스템 아키텍처는 API 키를 클라이언트에 노출하지 않으면서 안정적으로 외부 API와 통신하고, 동시에 서버 자원을 보호하는 구조로 설계됩니다.

```mermaid
sequenceDiagram
    autonumber
    actor Client as 클라이언트 (PWA)
    participant Proxy as Vercel Function (Proxy)
    participant Redis as Upstash Redis (KV)
    participant Opinet as 오피넷 API (외부)
    participant Claude as Claude API (외부)

    Client->>Proxy: /api/fuel-price 요청 (유가 조회)
    Note over Proxy: CDN / Edge 캐시 확인 (Cache-Control)
    alt 캐시 히트 (Cache Hit)
        Proxy-->>Client: 캐싱된 유가 데이터 반환 (200 OK)
    else 캐시 미스 (Cache Miss)
        Proxy->>Opinet: GET avgAllPrice.do?code={KEY}&out=json
        Opinet-->>Proxy: 원본 유가 데이터 응답
        Proxy->>Proxy: 데이터 정규화 (B027, D047, K015)
        Proxy-->>Client: 정규화된 유가 데이터 + 캐시 헤더 반환 (200 OK)
    end

    Client->>Proxy: /api/chat 요청 (AI 상담)
    Proxy->>Redis: 클라이언트 IP (x-real-ip) 기준 처리율 제한 체크
    Redis-->>Proxy: 제한 결과 반환 (성공/실패)
    alt 제한 초과 (Rate Limit Exceeded)
        Proxy-->>Client: 429 Too Many Requests 반환
    else 제한 미달 (Within Limit)
        Proxy->>Claude: messages.create() + system prompt 주입 (Sonnet 3.5)
        Claude-->>Proxy: AI 응답 생성
        Proxy-->>Client: 챗봇 답변 반환 (200 OK)
    end
```

---

## 2. 오피넷 (Opinet) API 연동 규격 및 캐싱 설계

전국 평균 유가를 제공하는 오피넷 오픈 API(`avgAllPrice.do`)의 연동 규격과 제한 극복을 위한 캐싱 기법입니다.

### 2.1 API 요청 및 응답 규격
*   **API 엔드포인트 URL**: `https://www.opinet.co.kr/api/avgAllPrice.do`
*   **요청 파라미터**:
    *   `code`: 한국석유공사에서 부여받은 API 인증키 (환경 변수 `OPINET_API_KEY`에 보관)
    *   `out`: 응답 데이터 노출 포맷. `json`으로 고정.
*   **오피넷 제공 주요 유종 제품 코드**:
    | 제품 코드 | 제품명 | 설명 | EV 비교 활용 여부 |
    | :--- | :--- | :--- | :--- |
    | **`B027`** | 휘발유 | 보통 휘발유 평균가 | **필수 (가솔린 모델 비교)** |
    | **`D047`** | 자동차용경유 | 경유 평균가 | **필수 (디젤 모델 비교)** |
    | **`K015`** | 자동차용부탄 | 차량용 LPG 평균가 | **필수 (LPG 모델 비교)** |
    | `B034` | 고급휘발유 | 고급 휘발유 평균가 | 선택 |
    | `C004` | 실내등유 | 보일러 등 난방용 등유 | 제외 |

### 2.2 오피넷 API 호출 제한 및 대응 캐싱 전략
*   **일일 호출 한도**: 오피넷 무료 API 키는 일일 최대 **1,500회**로 호출 횟수가 극히 제한되어 있습니다. 사용자가 늘어날 경우 한도가 조기 소진될 위험이 매우 큽니다.
*   **캐싱 솔루션**: 국내 유가는 보통 하루에 1~2회만 업데이트되므로 매 요청마다 실시간으로 오피넷 API를 조회할 필요가 없습니다. Vercel Edge 네트워크의 캐싱 기능을 최대한 활용하여 오피넷 서버에 가해지는 트래픽을 차단합니다.
*   **HTTP 캐싱 헤더 설정**:
    *   `Cache-Control: public, max-age=3600, s-maxage=14400, stale-while-revalidate=3600`
    *   **설명**: 
        *   `max-age=3600`: 브라우저 내부 캐시 유효 시간 1시간.
        *   `s-maxage=14400`: Vercel Edge CDN 서버의 캐시 유효 시간 4시간 (오피넷 실호출 횟수를 획기적으로 차감).
        *   `stale-while-revalidate=3600`: 캐시 만료 후 첫 요청 시 백그라운드에서 오피넷 API를 재검증하고, 그동안은 기존 캐시 데이터를 즉시 반환하여 응답 속도 향상.

---

## 3. Claude API 연동 및 EV 전용 시스템 프롬프트

AI 챗봇 서비스 `/api/chat`은 `claude-3-5-sonnet-20241022` 모델을 활용하며, 클라이언트가 알지 못하게 백엔드 프록시 레이어에서 전기차 도메인 전문 지식을 내포한 **시스템 프롬프트(System Prompt)**를 주입하여 처리합니다.

### 3.1 시스템 프롬프트 (System Prompt) 명세
프롬프트 주입은 사용자가 시스템 역할을 변조하거나 우회하는 프롬프트 인젝션(Prompt Injection)을 예방하고 일관적인 대한민국 전기차 도메인 지식을 바탕으로 답변하도록 지시합니다.

```text
당신은 전기차(EV) 구매 전환 및 손익 계산 분석을 돕는 대한민국 전기차 도메인 전문 AI 상담사입니다.
사용자의 질문에 대해 다음과 같은 가이드라인을 준수하며 답변해 주세요.

1. **전기차 구매 손익 비교**:
   - 전기차 충전 요금과 내연기관차(휘발유, 경유, LPG) 주유비를 비교할 때 주행거리당 비용 공식을 사용해 정량적으로 비교해 주세요.
   - 주유비 계산 공식: (연간 주행거리 / 내연차 연비) * 유가 (휘발유/경유/LPG 단가)
   - 충전비 계산 공식: (연간 주행거리 / 전기차 전비) * 충전 요금 단가
   - 완속 충전(아파트/주택 야간 기준 약 200~250원/kWh)과 급속 충전(공용 급속 기준 약 320~350원/kWh) 요금을 구분하여 계산을 제시할 수 있습니다.

2. **2026년 전기차 보조금 정책**:
   - 차량 출고가 기준: 5,300만 원 미만은 100% 전액 지원, 5,300만 원 이상 ~ 8,500만 원 미만은 50% 차등 지원, 8,500만 원 이상은 지원에서 배제됩니다.
   - 지자체 보조금은 지자체 최대 합산 한도 내에서 국고 보조금의 비율(국비 수령액 / 최대 국비 580만 원)에 비례하여 지급됩니다.
   - 내연차 폐차/매각 후 전기차 전환 시 '내연차 전환지원금(국비 100만 원 + 지방비 30만 원)' 최대 130만 원이 가산됨을 안내해 주세요.
   - 소상공인, 다자녀 가구(최대 300만 원), 청년 최초 구매자 등 가산 혜택이 적용될 수 있음을 상기시킵니다.

3. **답변 톤앤매너 및 포맷**:
   - 정량적인 계산(연간 절감액, 회수 기간 등)을 상세히 제시하여 객관성을 높이세요.
   - 친절하고 전문적인 톤을 유지하고, 모든 답변은 자연스러운 한국어를 사용합니다.
   - 마크다운(Markdown) 형식을 활용해 표(Table)나 핵심 공식을 가독성 있게 정리해 주세요.
```

---

## 4. IP 기반 처리율 제한 (Rate Limiting) 전략

Vercel Functions는 stateless한 서버리스 환경이므로, 로컬 메모리 인스턴스를 통한 처리율 제한(예: `express-rate-limit`)은 인스턴스 초기화(Cold Start) 및 수평 확장(Scale-out) 시 초기화되거나 분산되어 정상 작동하지 않습니다.

### 4.1 글로벌 분산 Redis 기반 제어 (Upstash / Vercel KV)
*   **기술 선택**: `@upstash/ratelimit` + `@upstash/redis` (혹은 `Vercel KV`).
    *   HTTP REST 기반 통신으로 TCP 연결 유지 비용이 없어 서버리스 환경에 가장 적합합니다.
*   **알고리즘**: **Sliding Window Counter** 알고리즘 적용. 윈도우 경계면의 급격한 트래픽 유입(Burst) 문제를 해결합니다.
*   **설정 임계치**: IP당 **1분당 최대 10회**의 대화 요청 허용.

### 4.2 Vercel 환경에서 안전한 클라이언트 IP 추출
클라이언트의 IP를 변조나 누락 없이 정확하게 가져오기 위해 다음의 순서로 헤더를 대조합니다.
1.  `x-real-ip`: Vercel 플랫폼이 직접 주입해 주는 클라이언트의 실제 IP 주소 (가장 신뢰성 높음).
2.  `x-forwarded-for`: 프록시를 경유해 들어올 경우 전달되는 체인 헤더. 쉼표(`,`)로 구분된 첫 번째 값을 추출.
3.  `@vercel/functions` 패키지에서 공식 제공하는 `ipAddress(req)` 헬퍼 API 사용.

### 4.3 장애 대비 Fail-Open 정책
처리율 제한 처리를 위해 외부 Redis와 연결할 때 Redis 서비스의 지연(Latency)이나 다운타임이 발생하더라도, 메인 AI 챗봇 서비스 전체가 마비되지 않도록 **Fail-Open(장애 발생 시 제한을 우회하여 통과)** 예외 처리를 코드 레벨에서 엄격히 보장합니다.

---

## 5. Vercel Serverless Function 프록시 구현 코드 (Node.js)

### 5.1 `/api/fuel-price` Proxy Function (`api/fuel-price.ts`)
오피넷 오픈 API 데이터를 받아 필요한 유종별 데이터만 정제하고 강력한 Edge CDN 캐싱 헤더를 탑재하여 반환하는 파일입니다.

```typescript
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // GET 메서드만 허용
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const apiKey = process.env.OPINET_API_KEY;
  
  // API Key 누락 등 서버 구성 오류 시 백업용 기본 단가 반환 (Fail-Safe)
  if (!apiKey) {
    console.warn('OPINET_API_KEY environment variable is not defined.');
    return res.status(200).json({
      success: true,
      source: 'fallback-no-key',
      tradeDate: new Date().toISOString().slice(0, 10).replace(/-/g, ''),
      prices: {
        gasoline: 1650.00,
        diesel: 1530.00,
        lpg: 1040.00
      }
    });
  }

  try {
    const opinetUrl = `https://www.opinet.co.kr/api/avgAllPrice.do?out=json&code=${apiKey}`;
    const response = await fetch(opinetUrl, { method: 'GET' });

    if (!response.ok) {
      throw new Error(`Opinet API responded with status: ${response.status}`);
    }

    const data = await response.json();
    const oilList = data?.RESULT?.OIL;

    if (!Array.isArray(oilList)) {
      throw new Error('Invalid response structure from Opinet API');
    }

    // 결과 필터링 및 정형화
    const prices = {
      gasoline: 0,
      diesel: 0,
      lpg: 0
    };
    let tradeDate = '';

    for (const item of oilList) {
      if (!tradeDate && item.TRADE_DT) {
        tradeDate = item.TRADE_DT;
      }

      const priceVal = parseFloat(item.PRICE);
      if (isNaN(priceVal)) continue;

      switch (item.PRODCD) {
        case 'B027':
          prices.gasoline = priceVal;
          break;
        case 'D047':
          prices.diesel = priceVal;
          break;
        case 'K015':
          prices.lpg = priceVal;
          break;
      }
    }

    // CDN Edge 캐싱 헤더 적용: 브라우저 1시간, Edge CDN 서버 4시간, 백그라운드 갱신 1시간 보장
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=14400, stale-while-revalidate=3600');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    return res.status(200).json({
      success: true,
      source: 'opinet-live',
      tradeDate,
      prices
    });
  } catch (error: any) {
    console.error('Failed to fetch fuel prices from Opinet:', error);
    
    // 외부 서비스 통신 장애 시 서비스의 연속성을 보장하기 위한 폴백 가격 반환
    return res.status(200).json({
      success: true,
      source: 'fallback-on-error',
      tradeDate: new Date().toISOString().slice(0, 10).replace(/-/g, ''),
      prices: {
        gasoline: 1650.00,
        diesel: 1530.00,
        lpg: 1040.00
      }
    });
  }
}
```

### 5.2 `/api/chat` Proxy & Rate Limit Function (`api/chat.ts`)
클라이언트 IP를 기반으로 Upstash Redis를 사용하여 Rate Limit을 제어하고, 통과한 요청에 한해 시스템 프롬프트를 보강하여 Claude API로 중계하는 코드입니다.

```typescript
import type { VercelRequest, VercelResponse } from '@vercel/node';
import Anthropic from '@anthropic-ai/sdk';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// 1. Redis 및 Rate Limiting 모듈 조건부 초기화 (환경 변수 보호)
let ratelimit: Ratelimit | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  // Sliding Window 방식으로 IP당 1분당 최대 10회 호출 허용
  ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '60 s'),
    analytics: true,
  });
}

// 2. Anthropic SDK 초기화
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

// 3. 챗봇 주입용 전기차 전용 시스템 프롬프트 정의
const EV_SYSTEM_PROMPT = `
당신은 전기차(EV) 구매 전환 및 손익 계산 분석을 돕는 대한민국 전기차 도메인 전문 AI 상담사입니다.
사용자의 질문에 대해 다음과 같은 가이드라인을 준수하며 답변해 주세요.

1. **전기차 구매 손익 비교**:
   - 전기차 충전 요금과 내연기관차(휘발유, 경유, LPG) 주유비를 비교할 때 주행거리당 비용 공식을 사용해 정량적으로 비교해 주세요.
   - 주유비 계산 공식: (연간 주행거리 / 내연차 연비) * 유가 (휘발유/경유/LPG 단가)
   - 충전비 계산 공식: (연간 주행거리 / 전기차 전비) * 충전 요금 단가
   - 완속 충전(아파트/주택 야간 기준 약 200~250원/kWh)과 급속 충전(공용 급속 기준 약 320~350원/kWh) 요금을 구분하여 계산을 제시할 수 있습니다.

2. **2026년 전기차 보조금 정책**:
   - 차량 출고가 기준: 5,300만 원 미만은 100% 전액 지원, 5,300만 원 이상 ~ 8,500만 원 미만은 50% 차등 지원, 8,500만 원 이상은 지원에서 배제됩니다.
   - 지자체 보조금은 지자체 최대 합산 한도 내에서 국고 보조금의 비율(국비 수령액 / 최대 국비 580만 원)에 비례하여 지급됩니다.
   - 내연차 폐차/매각 후 전기차 전환 시 '내연차 전환지원금(국비 100만 원 + 지방비 30만 원)' 최대 130만 원이 가산됨을 안내해 주세요.
   - 소상공인, 다자녀 가구(최대 300만 원), 청년 최초 구매자 등 가산 혜택이 적용될 수 있음을 상기시킵니다.

3. **답변 톤앤매너 및 포맷**:
   - 정량적인 계산(연간 절감액, 회수 기간 등)을 상세히 제시하여 객관성을 높이세요.
   - 친절하고 전문적인 톤을 유지하고, 모든 답변은 자연스러운 한국어를 사용합니다.
   - 마크다운(Markdown) 형식을 활용해 표(Table)나 핵심 공식을 가독성 있게 정리해 주세요.
`;

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // POST 메서드만 허용
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  // A. 클라이언트 IP 확인 및 처리
  const rawIp = req.headers['x-real-ip'] || req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(rawIp)
    ? rawIp[0]
    : typeof rawIp === 'string'
      ? rawIp.split(',')[0].trim()
      : '127.0.0.1';

  // B. IP 기반 처리율 제한(Rate Limit) 동작 수행
  if (ratelimit) {
    try {
      const { success, limit, remaining, reset } = await ratelimit.limit(clientIp);

      // 클라이언트에 처리율 한도 정보 제공 (헤더 바인딩)
      res.setHeader('X-RateLimit-Limit', limit.toString());
      res.setHeader('X-RateLimit-Remaining', remaining.toString());
      res.setHeader('X-RateLimit-Reset', reset.toString());

      if (!success) {
        return res.status(429).json({
          success: false,
          error: 'Too Many Requests',
          message: '대화 나누기 제한을 초과했습니다. 1분당 최대 10회까지 가능합니다. 잠시 후 다시 시도해 주세요.'
        });
      }
    } catch (redisError) {
      // [중요] Fail-Open 가동: Redis 서버 장애 발생 시 전체 채팅 서비스를 마비시키지 않고 로깅만 한 뒤 통과시킴
      console.error('Rate limiting Redis server error. Falling open.', redisError);
    }
  }

  // C. API 키 주입 여부 확인
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({
      success: false,
      error: 'Configuration Error',
      message: '서버 측 Claude API Key 환경변수가 지정되지 않았습니다.'
    });
  }

  // D. 요청 데이터 정합성 검사
  const { messages } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'messages 배열 형식이 누락되었거나 비어 있습니다.'
    });
  }

  try {
    // E. Anthropic SDK 메시지 API 호출
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1500,
      system: EV_SYSTEM_PROMPT, // 프록시에서 은밀하게 주입하는 시스템 프롬프트
      messages: messages.map((msg: any) => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
      }))
    });

    const replyText = response.content[0].type === 'text'
      ? response.content[0].text
      : '';

    return res.status(200).json({
      success: true,
      reply: replyText,
      usage: response.usage
    });

  } catch (error: any) {
    console.error('Anthropic API core exception:', error);
    return res.status(500).json({
      success: false,
      error: 'AI Chat Gateway Exception',
      message: 'AI 비서와의 연결 중 일시적인 서버 지연이 발생하였습니다.'
    });
  }
}
```

---

## 6. 보안 및 환경 변수 구성 가이드

API 키 유출을 차단하고 샌드박스 보안을 높이기 위해 환경 변수 구성 및 Vercel 빌드 전략을 수립합니다.

### 6.1 로컬 및 프로덕션 환경 변수 정의
`.env.local` (로컬 개발용) 및 Vercel Dashboard -> Settings -> Environment Variables에 다음 변수들을 주입합니다.

```env
# 1. 한국석유공사 오피넷 API 키 (인증키)
OPINET_API_KEY=your_opinet_xml_key_here

# 2. Anthropic API 키
ANTHROPIC_API_KEY=sk-ant-api03-xxxx...

# 3. Upstash Redis REST 연결 주소 및 인증 토큰 (Rate Limiting 데이터베이스)
UPSTASH_REDIS_REST_URL=https://your-database-name.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_upstash_token_here
```

> [!WARNING]
> **API 키 번들 방지 규칙**
> Next.js나 Vite 환경에서 환경 변수명을 지을 때 `NEXT_PUBLIC_` 또는 `VITE_` 접두사를 붙여 선언할 경우 클라이언트 측 빌드 번들에 API 키가 평문으로 주입됩니다.
> 따라서, 오피넷 및 Claude API 키 환경 변수명은 반드시 접두사 없이 **`OPINET_API_KEY`**, **`ANTHROPIC_API_KEY`**로 명명해야 합니다.

### 6.2 Vercel WAF (Web Application Firewall) 대체 전략
Upstash Redis와 같은 별도의 KV 외부 저장소를 프로비저닝하기 어려운 급박한 환경이거나 예산 제약이 있을 경우, Vercel Dashboard의 WAF를 대체재로 설정하여 인프라 비용 없이 `/api/chat` 경로에 대한 대량 유입 트래픽을 원천 차단할 수 있습니다.

*   **Vercel WAF 적용 방법**:
    1.  Vercel 프로젝트 대시보드로 이동한 뒤 **Security** -> **WAF** 탭을 클릭합니다.
    2.  새로운 **Firewall Rule**을 생성합니다.
    3.  **조건 설정**:
        *   `Path`가 `/api/chat`로 시작하는 경우 (`Path matches /api/chat`)
    4.  **액션 설정**:
        *   `Rate Limit` 지정 (예: 1분당 IP당 15회)
        *   초과 시 행동: `Deny with 429` (429 에러 상태 반환)
    5.  저장 즉시 운영 환경의 Vercel Edge 서버에 배포되어 동작하며, 애플리케이션 리소스를 낭비하지 않고 방어할 수 있습니다.
