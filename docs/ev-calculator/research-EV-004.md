# EV-004: 내연기관(ICE) 차량 정보 입력 및 월 비용 계산 연구 보고서

본 보고서는 손익 계산기 STEP1(현재 차량 입력 및 ICE 월비용 산정) 구현을 위해 필요한 국내 내연기관 차량 관련 세금 공식, 유가 데이터 연동(오피넷 API), 유지비 및 보험료 통계치, 그리고 모바일/PWA 환경에 적합한 입력 폼 UI/UX 및 코드 아키텍처 연구 결과를 기술합니다.

---

## 1. 내연차(ICE) 월 총비용 산정 공식

손익 계산기에서 산출하는 ICE 월 총비용은 다음과 같이 구성됩니다.

$$\text{ICE 월 총비용} = \text{월 연료비} + \text{월 유지비} + \frac{\text{연간 보험료}}{12} + \frac{\text{연간 자동차세}}{12}$$

### ① 월 연료비 계산 공식
연료비는 주행거리와 연비, 연료 단가를 조합하여 계산합니다.

$$\text{월 연료비 (원)} = \left( \frac{\text{월 주행거리 (km)}}{\text{공인연비 (km/L)}} \right) \times \text{연료 단가 (원/L)}$$

*   **하이브리드(HEV) 차량 예외 처리**: 하이브리드 차량은 전기 모터와 내연기관을 혼용하지만, 유가 기준은 주 연료(보통 휘발유 또는 경유) 단가를 사용하고 공인연비 수치(상대적으로 높음)를 반영하여 동일한 공식으로 계산합니다.

### ② 대한민국 자동차세(Automobile Tax) 계산법
대한민국 지방세법 기준 비영업용 승용자동차의 연간 자동차세는 **배기량(cc)**을 기준으로 기본 세액이 산정되며, 여기에 **지방교육세(30%)**가 가산됩니다. 또한, 최초 등록 후 3년 차부터 매년 5%씩 **차령 경감(최대 50%)**이 적용됩니다.

#### 1) 배기량별 cc당 세액 기준
| 배기량 구간 | cc당 세액 (원) |
| :--- | :--- |
| **1,000 cc 이하** | 80원 |
| **1,600 cc 이하** | 140원 |
| **1,600 cc 초과** | 200원 |

#### 2) 차령 경감율 (Age Discount)
신차 등록 후 3년 차부터 매년 5%씩 감면을 시작하여, **12년 차 이상부터 최대 50%**의 할인율을 유지합니다.
*   **차령 계산**: 과세연도 기준 최초 등록일의 경과 기간을 의미합니다. (실제 프로그램에서는 편리함을 위해 `과세 연도 - 최초 등록 연도 + 1` 또는 간소화된 보유 년수를 사용자에게 선택하게 하거나 입력받아 처리할 수 있습니다.)
*   **경감율 계산 수식**:
    $$\text{경감율 (Discount Rate)} = \begin{cases} 0 & (\text{차령} < 3) \\ \min(0.50, (\text{차령} - 2) \times 0.05) & (\text{차령} \ge 3) \end{cases}$$

#### 3) 자동차세 합산 공식
$$\text{기본 자동차세} = \text{배기량 (cc)} \times \text{cc당 세액}$$
$$\text{차령 경감 적용 자동차세} = \text{기본 자동차세} \times (1 - \text{경감율})$$
$$\text{지방교육세} = \text{차령 경감 적용 자동차세} \times 0.30$$
$$\text{연간 자동차세 총액} = \text{차령 경감 적용 자동차세} + \text{지방교육세} = \text{차령 경감 적용 자동차세} \times 1.30$$

> [!NOTE]
> 전기자동차는 배기량이 없기 때문에 지방세법상 '기타 승용자동차'로 분류되어 차령 경감 없이 **연간 10만 원 단일 세액**(+지방교육세 3만 원 = 총 13만 원)이 부과됩니다.

### ③ 연간 보험료 (Insurance Premium)
*   **전국 평균치**: 2024~2026년 기준 대한민국 개인용 승용차의 연간 평균 자동차 보험료는 **약 70만 원 ~ 72만 원** 선입니다. (월 환산 시 약 60,000원)
*   **기본값 가이드**: 사용자가 직접 보험료를 모르는 경우 기본값으로 **연 70만 원**을 제공하고, 슬라이더 또는 숫자 입력을 통해 개별 수정을 가능하게 합니다.

### ④ 월 정비 및 소모품 유지비 (Maintenance Costs)
*   **평균 비용**: 엔진오일, 브레이크 패드, 와이퍼, 필터 류, 타이어 등 소모품 정기 교체 비용은 통계적으로 **연간 약 50만 원 ~ 60만 원** 수준입니다. (월 환산 시 약 40,000원 ~ 50,000원)
*   **기본값 가이드**: 월 유지비 항목의 기본 추천 값으로 **5만 원**을 제시합니다.

### ⑤ 내연차 전환지원금 플래그
*   **정책 정의**: 2026년 환경부 정책에 따라 3년 이상 소유한 내연기관 차량을 폐차/매각 후 전기차로 전환 구매하는 경우 **국비 100만 원 + 지방비 30만 원 (최대 130만 원)**의 전환지원금이 지원됩니다.
*   **동작 사양**: 사용자가 "현재 타는 차량 처분 예정" 체크박스를 선택하면, 시스템 내부적으로 `transition_subsidy_flag = true`를 활성화하고, 최종 손익 분기 계산 시 전기차 보조금에 **100만 원 (또는 지자체 매핑에 따라 최대 130만 원)**을 가산하여 계산을 보정하도록 인계합니다.

---

## 2. 외부 데이터 소스 및 API 연동 설계

### ① 한국석유공사 오피넷(Opinet) 유가 API
전국 평균 유가를 매일 실시간으로 조회하여 연료 단가의 기본값으로 반영할 수 있도록 API를 설계합니다.

*   **API 요청 엔드포인트**: `https://www.opinet.co.kr/api/avgAllPrice.do`
*   **전송 방식**: GET
*   **요청 파라미터**:
    *   `code`: 발급받은 오피넷 API 인증키 (문자열)
    *   `out`: 응답 출력 포맷 (`json` 또는 `xml`, 기본적으로 `json` 권장)
*   **핵심 유종 코드 (prodcd)**:
    *   `B027`: 보통휘발유 (Gasoline)
    *   `D047`: 자동차용경유 (Diesel)
    *   `K015`: 자동차용부탄 (LPG)
    *   `B034`: 고급휘발유 (Premium Gasoline)

#### JSON 응답 예시 (성공 시)
```json
{
  "RESULT": {
    "OIL": [
      {
        "TRADE_DT": "20260604",
        "PRODCD": "B027",
        "PRODNM": "휘발유",
        "PRICE": 2010.32,
        "DIFF": 1.25
      },
      {
        "TRADE_DT": "20260604",
        "PRODCD": "D047",
        "PRODNM": "경유",
        "PRICE": 2004.98,
        "DIFF": -0.85
      },
      {
        "TRADE_DT": "20260604",
        "PRODCD": "K015",
        "PRODNM": "부탄",
        "PRICE": 1106.84,
        "DIFF": 0.00
      }
    ]
  }
}
```

#### API 호출 제약 및 Fallback 전략
*   오피넷 API는 무료 제공 시 일 호출 횟수(예: 1,500회) 한도가 존재하므로, 클라이언트가 직접 매번 백엔드나 오피넷을 직접 호출하게 하면 API 한도가 쉽게 초과됩니다.
*   **해결책 (Caching)**: 백엔드 서버에서 일 1회(새벽 시간대) 스케줄러를 가동해 오피넷 API에서 전국 평균 유가를 수집하고 DB의 `FUEL_PRICES` 테이블에 캐싱하여 저장합니다. 클라이언트(PWA App)는 캐싱된 DB 테이블을 API로 조회하여 사용합니다.
*   **디폴트 Fallback 값 (2026년 상반기 기준)**:
    *   휘발유: 2,010원
    *   경유: 2,005원
    *   LPG: 1,100원

---

## 3. 데이터베이스 스키마 설계 (`ICE_MODELS`)

EV-001에서 구축하는 데이터베이스 중, 사용자가 내연차를 선택했을 때 연비와 배기량 정보를 자동완성하기 위한 `ICE_MODELS` 테이블의 권장 스키마 구조는 다음과 같습니다.

```sql
CREATE TABLE ice_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand VARCHAR(50) NOT NULL,                 -- 제조사 (예: 현대, 기아, 제네시스 등)
    model_name VARCHAR(100) NOT NULL,           -- 모델명 (예: 아반떼 1.6 가솔린, 쏘렌토 2.2 디젤 등)
    displacement_cc INT NOT NULL,              -- 배기량 (예: 1598, 2199 등)
    fuel_type VARCHAR(20) NOT NULL,             -- 연료 종류 ('gasoline', 'diesel', 'lpg', 'hybrid')
    efficiency_km_per_l NUMERIC(4, 2) NOT NULL, -- 공인 연비 (예: 15.40, 12.00)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS (Row Level Security) 설정
ALTER TABLE ice_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to ice_models" ON ice_models FOR SELECT USING (true);
```

---

## 4. TypeScript 구현 코드 예제

계산 정밀도 보장 및 예외 처리가 반영된 계산 유틸리티 모듈 소스 코드 예시입니다.

```typescript
/**
 * 연료 종류 정의
 */
export type FuelType = 'gasoline' | 'diesel' | 'lpg' | 'hybrid';

/**
 * 자동차세 계산 입력 인터페이스
 */
export interface CarTaxInput {
  displacementCc: number; // 배기량 (cc)
  firstRegistrationYear: number; // 최초 등록 연도 (예: 2020)
  targetYear?: number; // 계산 기준 연도 (기본값: 현재 연도)
}

/**
 * ICE 월 총비용 계산 입력 인터페이스
 */
export interface IceMonthlyCostInput {
  monthlyMileageKm: number;    // 월 주행거리 (km)
  fuelEfficiencyKmPerL: number; // 공인 연비 (km/L)
  fuelPricePerLiter: number;   // 리터당 연료 단가 (원)
  monthlyMaintenanceCost: number; // 월 평균 유지/정비비 (원)
  annualInsurancePremium: number; // 연간 자동차 보험료 (원)
  annualCarTax: number;           // 연간 자동차세 (원)
}

/**
 * 1. 자동차세 계산기 함수 (대한민국 지방세법 기준)
 */
export function calculateAnnualCarTax(input: CarTaxInput): {
  baseTax: number;        // 할인 전 자동차세 본세
  discountRate: number;   // 차령 경감율 (0.0 ~ 0.5)
  discountedTax: number;  // 할인 후 자동차세 본세
  educationTax: number;   // 지방교육세 (30%)
  totalTax: number;       // 합산 연간 세액
} {
  const { displacementCc, firstRegistrationYear, targetYear = new Date().getFullYear() } = input;

  // 배기량 구간별 cc당 세액 계산
  let pricePerCc = 0;
  if (displacementCc <= 1000) {
    pricePerCc = 80;
  } else if (displacementCc <= 1600) {
    pricePerCc = 140;
  } else {
    pricePerCc = 200;
  }

  // 1. 기본 자동차세 본세 산출
  const baseTax = displacementCc * pricePerCc;

  // 2. 차령(보유 연식) 계산 및 경감율 산정
  // 차령 = 기준연도 - 등록연도 + 1 (예: 2020년 등록차량의 2026년 차령은 7년차)
  const carAge = targetYear - firstRegistrationYear + 1;
  let discountRate = 0;

  if (carAge >= 3) {
    // 3년차 5%, 4년차 10%, ..., 12년차 이상 최대 50%
    discountRate = Math.min(0.50, (carAge - 2) * 0.05);
  }

  // 3. 차령 경감율 적용한 본세 계산
  const discountedTax = Math.floor(baseTax * (1 - discountRate));

  // 4. 지방교육세 (본세의 30%)
  const educationTax = Math.floor(discountedTax * 0.30);

  // 5. 총합 (본세 + 교육세)
  const totalTax = discountedTax + educationTax;

  return {
    baseTax,
    discountRate,
    discountedTax,
    educationTax,
    totalTax,
  };
}

/**
 * 2. ICE 월 총비용 계산 함수
 */
export function calculateIceMonthlyCost(input: IceMonthlyCostInput): {
  monthlyFuelCost: number;        // 월 연료비
  monthlyMaintenanceCost: number; // 월 유지비
  monthlyInsuranceCost: number;   // 월 보험료
  monthlyCarTaxCost: number;     // 월 자동차세
  monthlyTotalCost: number;       // 합산 월 총비용
} {
  const {
    monthlyMileageKm,
    fuelEfficiencyKmPerL,
    fuelPricePerLiter,
    monthlyMaintenanceCost,
    annualInsurancePremium,
    annualCarTax
  } = input;

  // 안전성 검사: 연비가 0 이하인 경우 연료비 0 처리
  const monthlyFuelCost = fuelEfficiencyKmPerL > 0 
    ? Math.round((monthlyMileageKm / fuelEfficiencyKmPerL) * fuelPricePerLiter)
    : 0;

  const monthlyInsuranceCost = Math.round(annualInsurancePremium / 12);
  const monthlyCarTaxCost = Math.round(annualCarTax / 12);

  const monthlyTotalCost = monthlyFuelCost + monthlyMaintenanceCost + monthlyInsuranceCost + monthlyCarTaxCost;

  return {
    monthlyFuelCost,
    monthlyMaintenanceCost,
    monthlyInsuranceCost,
    monthlyCarTaxCost,
    monthlyTotalCost
  };
}
```

---

## 5. 모바일/PWA 스텝퍼 UI/UX 설계 권장사항

손익 계산기는 총 4단계의 입력 과정이 포함되므로 모바일 이탈율을 줄이기 위한 다단계 폼(Stepper)의 UI/UX 설계가 매우 중요합니다.

```mermaid
graph TD
    A[STEP 1: 현재 차량 정보 입력] -->|다음| B[STEP 2: 구매 예정 EV 선택]
    B -->|다음| C[STEP 3: 충전 환경 및 요금 설정]
    C -->|다음| D[STEP 4: 비교 리포트 & 시각화]
    style A fill:#4CAF50,stroke:#388E3C,color:#fff
```

### ① 단계 진행 표시기 (Step Indicator)
*   **요구사항**: `●○○○` 형태의 간결하고 시각적인 인디케이터 표시.
*   **모바일 최적화**: 모바일 화면에서는 숫자가 포함된 크고 무거운 스텝 바보다는 상단에 배치되는 얇고 세련된 프로그레스 바 또는 미니 점(Dot)형 표시기가 시인성이 좋습니다. 현재 위치는 브랜드 메인 색상(예: 전기차를 상징하는 청록색 또는 Green)으로 강조합니다.

### ② 직접 입력 vs 차종 자동 완성
*   DB 조회를 통해 사용자가 제조사/모델을 입력하면 연비와 배기량이 자동으로 입력되는 편의를 보장해야 합니다.
*   **수동 모드 활성화 (Manual Override)**: 단, 튜닝카, 연식 변경, 혹은 DB에 없는 올드카 사용자를 대비하여 **"직접 입력" 토글 스위치**를 항상 배치하여 사용자가 직접 연비(km/L)와 배기량(cc)을 직접 키패드로 작성할 수 있게 합니다.

### ③ 접근성 및 성능 최적화
*   **키패드 유형 설정 (Input Modes)**: 모바일 사파리 및 안드로이드 크롬 브라우저에서 숫자를 입력할 때 바로 숫자 패드가 열리도록 모든 수치형 `input` 태그에 `inputmode="decimal"` 또는 `pattern="[0-9]*"`을 정의합니다.
*   **포커스 상태 확보**: 각 입력 폼 간 탭 이동이 용이하도록 논리적 순서로 마크업하고, 라벨 클릭 시 해당하는 `input` 요소에 포커스가 도달하도록 `id`와 `htmlFor` 속성을 명확히 바인딩합니다.
*   **상태 보존 (Persisted State)**: PWA의 특성상 화면 회전이나 일시적인 백그라운드 전환으로 앱이 리프레시되는 상황을 막기 위해, 단계별 입력값은 Context API 또는 LocalStorage에 임시 저장하여 이탈 방지 처리를 수행합니다.
