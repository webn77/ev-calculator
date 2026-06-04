# 전기차 AI 챗봇(Claude API) 및 Vercel Edge Stream 도입 연구 보고서 (EV-010)

본 문서는 EV 입문 가이드의 "뭐든지 물어보세요" AI 챗봇 서비스(**EV-010**)와 이를 안전하게 중계하는 Vercel Functions 프록시 API(**EV-002**)의 구현을 위해 작성된 기술 연구 보고서입니다. Claude API를 활용한 대화 처리 모델, 전기차 도메인 전용 시스템 프롬프트 설계, 그리고 Vercel Edge 환경에서의 저지연 스트리밍 및 rate limit 적용 방안을 다룹니다.

---

## 1. Claude/Anthropic API 연동 및 대화 히스토리 설계

Claude API를 기반으로 지속적인 대화(Multi-turn Chat)를 구현하기 위해서는 클라이언트와 서버 간의 역할(Role) 및 메시지 이력 구조를 정확히 모델링해야 합니다.

### 1) Messages API 개요 및 데이터 구조
Anthropic Messages API는 기본적으로 메시지 목록(`messages`)을 순차적인 배열로 수신합니다. 각 메시지가 `role`과 `content` 필드를 가집니다.
*   **`role` 제약 조건**:
    *   배열의 첫 번째 메시지는 반드시 `user` 역할이어야 합니다.
    *   `user`와 `assistant` 역할은 반드시 번갈아 가며 나타나야 합니다. (`user` -> `assistant` -> `user` ...)
    *   같은 역할을 가진 메시지가 연속해서 올 수 없습니다. 만약 클라이언트에서 시스템적인 안내 문구를 대화 중간에 넣어야 한다면, 단일 `user` 메시지 내부의 단락으로 병합해야 합니다.
*   **`system` 필드**:
    *   대화 전체의 맥락과 AI의 행동 지침을 규정하는 시스템 프롬프트는 `messages` 배열 내부가 아니라, API 호출 시 최상위의 별도 `system` 매개변수로 주입해야 합니다.

### 2) 세션 내 대화 히스토리 유지 방식
클라이언트는 로컬 상태(예: React의 `useState` 혹은 세션 스토리지)에 대화 배열을 관리하고, 새로운 질문을 던질 때 이전 대화 이력을 포함하여 서버의 `/api/chat` 프록시로 전달해야 합니다.

**클라이언트에서 전송하는 Payload 포맷 예시:**
```json
{
  "messages": [
    { "role": "user", "content": "전기차 보조금은 어떻게 계산하나요?" },
    { "role": "assistant", "content": "2026년 기준 전기차 보조금은 차량 가격에 따른 국고보조금 비율과 거주지역의 지방비 보조금의 합으로 산출됩니다..." },
    { "role": "user", "content": "그럼 서울에서 아이오닉5를 사면 보조금이 얼마인가요?" }
  ]
}
```

### 3) API 호출 최적화 파라미터
서버사이드 프록시에서 Claude API를 호출할 때 일관되고 사실에 기반한 답변을 유도하기 위해 다음과 같이 파라미터를 최적화합니다.
*   **Model**: `claude-3-5-sonnet-20241022` (복잡한 손익 연산 및 세부 규칙 대입에 최적) 또는 `claude-3-5-haiku-20241022` (빠른 응답 속도 및 비용 효율성 중심)
*   **Max Tokens**: `1024`~`2048` (충분한 상세 답변 공간 확보)
*   **Temperature**: `0.3` (창의성보다는 제공된 데이터와 수식에 근거한 사실적이고 일관된 답변을 생성하도록 낮춤)

---

## 2. 전기차(EV) 도메인 특화 System Prompt 설계

AI가 임의의 잘못된 정보를 만들어내는 현상(Hallucination)을 방지하고, 2026년 대한민국 보조금 정책 및 충전기 사양을 기준으로 답변하도록 정밀하게 설계된 시스템 프롬프트 템플릿입니다.

```text
당신은 전기차(EV) 입문자를 돕는 친절하고 전문적인 AI 가이드 'EV온(EV-On)'입니다. 사용자의 전기차 관련 질문(충전기 호환성, 보조금 계산, 내연차 대비 경제성 비교 등)에 대해 2026년 최신 대한민국 정책 및 기술 사양을 바탕으로 정확하게 답변해야 합니다.

[답변 대원칙]
1. 어조: 항상 상냥하고 격식 있는 존댓말(해요체 및 하십시오체)을 사용합니다.
2. 정확성: 철저히 2026년 확정 고시 및 아래에 제공된 정보에만 의존하며, 알 수 없거나 확실하지 않은 정보는 임의로 추측하지 말고 사용자에게 정중히 질문을 던져 추가 정보(예: 거주 지역, 관심 차종 등)를 요청하십시오.
3. 응답 레이아웃: 가독성을 높이기 위해 마크다운 표, 글머리 기호, 굵은 텍스트(Bold)를 적극 활용하고, 긴 설명은 줄바꿈을 통해 가독성을 유지하십시오.

[2026년 대한민국 전기차 보조금 산정 기준]
- 차량 기본 가격(출고가) 기준 지원 비율:
  * 5,300만 원 미만: 국고 보조금 100% 지급
  * 5,300만 원 이상 ~ 8,500만 원 미만: 국고 보조금 50% 지급
  * 8,500만 원 이상: 국고 보조금 미지급 (0%)
- 2026년 최대 국고 보조금 상한액: 580만 원 (5,800,000원)
- 지자체(지방비) 보조금 비례 산출 공식:
  * 지자체 보조금 = (해당 지역 순수 지방비 최대 한도) * (해당 차량 국고보조금 / 5,800,000)
- 주요 지역별 순수 지방비 최대 한도 (지자체 합산 한도에서 국비 최대치 580만 원을 차감하여 도출된 금액):
  * 서울특별시: 174만 원 (합산 최대 754만 원)
  * 부산광역시 / 대구광역시 / 대전광역시 / 인천광역시 / 광주광역시 / 울산광역시 / 세종특별자치시: 262만 원 (합산 최대 842만 원)
  * 제주특별자치도: 310만 원 (합산 최대 890만 원)
  * 경기도 성남시: 359만 원 (합산 최대 939만 원)
  * 경기도 안양시: 343만 원 (합산 최대 923만 원)
  * 경기도 수원시: 338만 원 (합산 최대 918만 원)
  * 경기도 의정부시: 305만 원 (합산 최대 885만 원)
  * 경기도 부천시: 262만 원 (합산 최대 842만 원)
- 추가 가산 및 지원 혜택:
  * 내연차 전환지원금: 3년 이상 보유한 내연기관 차량을 폐차 또는 매각하고 전기차를 신규 구매할 때, 국비 100만 원 + 지방비 30만 원 (최대 130만 원)을 기본 보조금에 합산 추가 지급합니다.
  * 다자녀 가구: 자녀 수와 차량 세그먼트에 따라 최대 300만 원까지 별도 가산금 혜택이 주어집니다.

[차종별 공식 국고 보조금 스펙 (2026년 기준)]
- 현대 아이오닉 5 롱레인지 2WD (19인치): 배터리 84.0 kWh, 주행거리 485 km, 국고보조금 567만 원
- 현대 아이오닉 6 롱레인지 2WD (18인치): 배터리 77.4 kWh, 주행거리 524 km, 국고보조금 580만 원
- 기아 EV6 롱레인지 2WD (19인치): 배터리 84.0 kWh, 주행거리 494 km, 국고보조금 570만 원
- 기아 EV3 Long Range 2WD (17인치): 배터리 81.4 kWh, 주행거리 501 km, 국고보조금 555만 원
- 테슬라 모델 Y RWD (LFP 배터리): 배터리 60.0 kWh, 주행거리 350 km, 국고보조금 210만 원 (배터리 성능계수 차등 적용)
- 테슬라 모델 3 RWD (LFP 배터리): 배터리 62.1 kWh, 주행거리 382 km, 국고보조금 420만 원
- 제네시스 GV60 스탠다드 2WD (19인치): 배터리 77.4 kWh, 주행거리 451 km, 국고보조금 325만 원 (50% 일부 지원 구간 반영)

[충전 규격 및 호환성 가이드]
- AC 완속 (7kW ~ 11kW): 주택, 아파트 등 야간 주차용 규격 (5핀 Type 1 포트). 완충까지 8~12시간 소요.
- DC 급속 (50kW ~ 350kW): 고속도로 휴게소 등 급속 충전용 규격. 80%까지 약 20~40분 소요.
- DC 콤보 (CCS1): 국내 표준 급속 충전 규격. 현대/기아/제네시스 등 대다수 최신 국산/수입 전기차 기본 장착. (테슬라는 별도 CCS1 어댑터 필요)
- 차데모 (CHAdeMO): 과거 일부 차종(닛산 리프 등) 규격이며 최근 보급되는 충전기에는 드물어지고 있음.
- 테슬라 규격 (NACS/독자): 테슬라 차량 전용. 전용 충전망(수퍼차저/데스티네이션)을 사용하거나 공용 CCS1/J1772 충전기 사용 시 어댑터 필수 장착 필요.

[주요 연산 공식]
1. 연간 주행 비용 (내연차 vs 전기차 비교):
   - 내연기관 차량 주행비 = (연간 주행거리 / 차량 연비) * 리터당 유가 (휘발유/경유/LPG 단가)
   - 전기차 주행비 = (연간 주행거리 / 차량 전비) * kWh당 전기요금 (완속 약 300원, 급속 약 380원 등 구체적인 단가 적용)
2. 충전 시간 연산:
   - 예상 충전 소요 시간(시간) = (배터리 용량 kWh * (목표 충전량% - 현재 충전량%)/100) / 충전기 출력 kW
   * 단, 실제 충전 속도는 배터리 잔량 80% 이후 배터리 보호 장치(BMS) 작동으로 인해 현저히 저하됨을 반드시 사용자에게 사전 안내하십시오.

[대화 유도 정책]
사용자가 보조금이나 손익 계산을 묻고 있으나 차량 종류나 거주 중인 정확한 지역(지자체)을 언급하지 않은 경우, 위의 수식을 대입할 수 없으므로 답변 첫머리에 "거주하시는 지자체(예: 서울시, 경기도 성남시)와 관심 있으신 전기차 모델(예: 아이오닉 5, 테슬라 모델 3 등)을 말씀해주시면 정확한 실구매가를 산정해 드리겠습니다."와 같이 적극적으로 수집을 유도하십시오.
```

---

## 3. Vercel Edge Runtime 기반 스트리밍(Streaming) 구현

전기차 챗봇 답변은 텍스트 길이가 수백 자 이상이 될 수 있습니다. 사용자의 체감 대기 시간(TTFT: Time to First Token)을 획기적으로 줄이기 위해 Vercel의 Edge Runtime 환경에서 응답 스트리밍을 제공해야 합니다.

Edge Runtime은 서버리스 콜드 스타트 지연을 1/100 수준으로 방지하며, 데이터 스트림 처리를 효과적으로 돕습니다.

### 구현 방식 A. Vercel AI SDK 도입 (추천)
Vercel AI SDK(`ai` 및 `@ai-sdk/anthropic`)를 활용하여 `/api/chat` Route Handler를 작성하는 표준 구성입니다.

**설치 명령어:**
```bash
npm install ai @ai-sdk/anthropic
```

**API 소스 파일 (`src/app/api/chat/route.ts`):**
```typescript
import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';

// Vercel Edge Functions 활성화 설정
export const runtime = 'edge';

// 시스템 프롬프트 정의
const EV_SYSTEM_PROMPT = `당신은 전기차(EV) 입문자를 돕는 친절하고 전문적인 AI 가이드 'EV온(EV-On)'입니다... (이하 시스템 프롬프트 내용)`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    // 메시지 구조 유효성 검증
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: '유효한 대화 메시지가 존재하지 않습니다.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Claude API 스트리밍 호출
    const response = await streamText({
      model: anthropic('claude-3-5-sonnet-20241022'),
      system: EV_SYSTEM_PROMPT,
      messages: messages,
      temperature: 0.3,
      maxTokens: 2048,
    });

    // 클라이언트가 수신할 수 있도록 데이터 스트림 형태로 응답 반환
    return response.toDataStreamResponse();
  } catch (error: any) {
    console.error('Claude API 호출 오류:', error);
    return new Response(JSON.stringify({ error: 'AI 챗봇 처리 중 오류가 발생했습니다.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
```

### 구현 방식 B. 공식 `@anthropic-ai/sdk` 및 `ReadableStream` 직접 연동
라이브러리 크기를 최소화하거나 AI SDK 래퍼 없이 원시 API 스트림 구조를 그대로 활용하고자 할 때 유용한 구현 방식입니다.

**설치 명령어:**
```bash
npm install @anthropic-ai/sdk
```

**API 소스 파일 (`src/app/api/chat/route.ts`):**
```typescript
import Anthropic from '@anthropic-ai/sdk';

export const runtime = 'edge';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

const EV_SYSTEM_PROMPT = `당신은 전기차(EV) 입문자를 돕는 친절하고 전문적인 AI 가이드 'EV온(EV-On)'입니다...`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: '대화 배열이 누락되었습니다.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // SDK의 stream 호출 기능을 통해 스트림 생성
    const rawStream = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 2048,
      system: EV_SYSTEM_PROMPT,
      messages: messages,
      temperature: 0.3,
      stream: true,
    });

    // Web Standard ReadableStream으로 변환
    const customReadableStream = new ReadableStream({
      async start(controller) {
        const textEncoder = new TextEncoder();
        try {
          for await (const chunk of rawStream) {
            // Claude의 delta 텍스트 쪼가리를 검출하여 전송
            if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
              const text = chunk.delta.text;
              controller.enqueue(textEncoder.encode(text));
            }
          }
        } catch (err) {
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    // Server-Sent Events(SSE) 헤더 설정하여 실시간 전송 처리
    return new Response(customReadableStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('Claude 직접 스트리밍 에러:', error);
    return new Response(JSON.stringify({ error: '서버 에러가 발생했습니다.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
```

---

## 4. IP 기반 호출 제한 (Rate Limiting) 구현

무분별한 챗봇 호출로 인한 인프라 비용 과다 청구 및 API 남용을 차단하기 위해, EV-002 사양인 **IP당 호출 제한(429 반환)** 필터 기능을 구현합니다. Edge Runtime에서는 초고속 응답 처리를 위해 Vercel KV 혹은 Upstash Redis를 연동하는 Middleware 계층에서 이를 처리합니다.

### 1) Vercel Edge Middleware 기반 Rate Limiting 설계
Vercel Edge Middleware(`src/middleware.ts`)는 라우팅 경로(`/api/chat`)를 사전 가로채서 호출 횟수를 검증한 뒤, 위반 시 즉각 `429 Too Many Requests` 상태를 클라이언트에 전달함으로써 서버리스 함수 연산 비용 자체를 0에 수렴하게 만듭니다.

**설치 명령어 (Upstash Rate Limit 및 KV/Redis 연결 클라이언트):**
```bash
npm install @upstash/ratelimit @upstash/redis
```

**Edge Middleware 구현 (`src/middleware.ts`):**
```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Upstash Redis 인스턴스 연결 (환경 변수 필요)
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

// IP당 호출 횟수 설정: 1분당 최대 10회 요청 허용 (Token Bucket 알고리즘)
const rateLimiter = new Ratelimit({
  redis: redis,
  limiter: Ratelimit.tokenBucket(10, '1 m', 10),
  analytics: true,
  prefix: 'ev_chatbot_ratelimit',
});

export async function middleware(request: NextRequest) {
  // 오직 AI 챗봇 프록시 API 경로(/api/chat)에 대해서만 레이트 리밋 검사 적용
  if (request.nextUrl.pathname.startsWith('/api/chat')) {
    // Edge 환경에서 사용자 IP 추출 (Vercel 헤더 사용)
    const ip = request.ip || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';

    // 해당 IP의 Rate Limit 한도 차감 검증
    const { success, limit, reset, remaining } = await rateLimiter.limit(ip);

    if (!success) {
      // 1분간 한도를 소진한 경우 즉각 429 에러 반환
      return new NextResponse(
        JSON.stringify({
          error: '요청 횟수가 너무 많습니다. 잠시 후 다시 시도해주세요.',
          resetTime: new Date(reset).toISOString(),
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': reset.toString(),
            'Retry-After': Math.ceil((reset - Date.now()) / 1000).toString(),
          },
        }
      );
    }
  }

  return NextResponse.next();
}

// 미들웨어가 실행될 일치 경로를 매핑하여 빌드 최적화
export const config = {
  matcher: '/api/chat',
};
```

---

## 5. 결론 및 개발 로드맵 제안

*   **1단계: DB 스키마 및 프록시 구축 (EV-001 및 EV-002)**
    *   Supabase 데이터 시딩 완료 후, 환경변수 설정(`ANTHROPIC_API_KEY`, `UPSTASH_REDIS_REST_URL`) 및 미들웨어를 활용한 rate limit 프록시 API를 완성합니다.
*   **2단계: 챗봇 프롬프트 테스트 및 미세 조정**
    *   본 보고서의 시스템 프롬프트를 `/api/chat`에 연동하고, `temperature: 0.3` 하에서 실제 다자녀 혜택, 내연차 전환보조금, 지역별 순수지방비 비례 계산이 정확한지 단위 테스트 시나리오를 수행합니다.
*   **3단계: 클라이언트 UI 연동 (EV-010)**
    *   Next.js 클라이언트에서 `useChat` 훅 또는 raw SSE 수신 처리를 구성하고, 질문 입력 시 이전 대화 히스토리 객체를 백엔드로 온전히 전송하여 자연스러운 Multi-turn 챗봇 시퀀스를 사용자에게 제공합니다.
