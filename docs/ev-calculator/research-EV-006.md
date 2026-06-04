# 전기차 지자체 보조금 연동 및 충전 설정 구현을 위한 기술 연구 보고서 (EV-006)

본 문서는 **EV-006 손익계산기 STEP3 지자체보조금 + 충전설정** 구현을 지원하기 위해, 한국의 2026년 전기차 보조금 정책(지방비 비례 배분 공식), 취득세 감면 세액 계산 공식, 충전 방식별 단가 연동 UX 및 월 총비용 계산 공식을 분석하고 구체적인 구현 가이드를 제공합니다.

---

## 1. 지자체 보조금 비례 산정 공식 및 데이터 연동

한국의 전기차 보조금 제도는 국비(국고보조금)와 지방비(지자체보조금)가 매칭되어 지급되는 구조입니다. 이때 지자체보조금은 고정액이 아니라 **해당 차량이 지원받는 국고보조금의 수준에 비례하여 차등 산정**됩니다.

### 1-1. 비례 산정 공식

$$지자체\ 보조금 = 지자체별\ 지방비\ 최대\ 한도 \times \left( \frac{해당\ 차량의\ 최종\ 국고보조금}{당해연도\ 국고보조금\ 최대\ 한도\ (5,800,000원)} \right)$$

*   **당해연도 국고보조금 최대 한도**: 2026년 전기승용차 기본 국비 최대 보조금은 **5,800,000원**입니다. (전환지원금 등 추가 가산금 제외)
*   **지자체별 지방비 최대 한도**: 각 지자체에서 고시한 최대 지방비 지원금입니다.
    *   예) 서울특별시: 174만 원 (합산 최대 754만 원 - 국비 최대 580만 원)
    *   예) 경기도 성남시: 359만 원 (합산 최대 939만 원 - 국비 최대 580만 원)
*   **해당 차량의 최종 국고보조금**: 차량의 고유 국비 보조금에 출고가(MSRP) 기준 지급 비율을 곱한 금액입니다.

### 1-2. 출고가(MSRP)별 국고보조금 지급 비율 (2026년 정책)

차량의 기본 출고가(MSRP)에 따라 국비 보조금의 지급 비율이 차등 적용되며, 이에 따라 비례 연동되는 지자체 보조금도 함께 줄어들게 됩니다.

| 차량 가격 (MSRP) 구간 | 지급 비율 | 적용 가이드 |
| :--- | :--- | :--- |
| **5,300만 원 미만** | **100%** | 모델별 국고보조금 전액 적용 |
| **5,300만 원 이상 ~ 8,500만 원 미만** | **50%** | 모델별 국고보조금의 50%만 적용 |
| **8,500만 원 이상** | **0%** | 보조금 대상에서 제외 (0원) |

### 1-3. 계산 예시 (아이오닉 5 vs 테슬라 모델 Y RWD)

*   **아이오닉 5 롱레인지 2WD (출고가 5,240만 원, 모델 국고보조금 567만 원)**
    *   **국비 지급 비율**: 100% (5,300만 원 미만) $\rightarrow$ 최종 국비 = 5,670,000원
    *   **서울 거주 시 (최대 지방비 174만 원)**:
        $$지자체\ 보조금 = 1,740,000 \times \left( \frac{5,670,000}{5,800,000} \right) \approx 1,701,000원$$
        *   최종 보조금 합산액: 5,670,000원 + 1,701,000원 = **7,371,000원**
    *   **성남 거주 시 (최대 지방비 359만 원)**:
        $$지자체\ 보조금 = 3,590,000 \times \left( \frac{5,670,000}{5,800,000} \right) \approx 3,509,431원\ (만원\ 단위\ 절사\ 시\ 3,500,000원)$$

*   **GV60 스탠다드 2WD (출고가 6,433만 원, 모델 국고보조금 325만 원)**
    *   **국비 지급 비율**: 50% (5,300만 원 이상 ~ 8,500만 원 미만) $\rightarrow$ 최종 국비 = 3,250,000원 $\times$ 0.5 = 1,625,000원
    *   **서울 거주 시 (최대 지방비 174만 원)**:
        $$지자체\ 보조금 = 1,740,000 \times \left( \frac{1,625,000}{5,800,000} \right) \approx 487,500원$$
        *   최종 보조금 합산액: 1,625,000원 + 487,500원 = **2,112,500원**

---

## 2. 취득세 및 취득세 감면 계산 공식

전기자동차 구매 시 세제 혜택 중 하나인 **취득세 감면** 제도를 정확히 반영해야 실구매가를 신뢰성 있게 도출할 수 있습니다.

### 2-1. 기본 공식

지방세법에 따라 비영업용 승용자동차의 취득세율은 **7%**입니다.

$$취득세 = 차량\ 가격\ (출고가) \times 7\%$$

> [!NOTE]
> 현업 세무 기준으로는 부가가치세를 제외한 '공급가액' 기준으로 7%를 부과하지만, 일반 사용자용 손익계산기에서는 사용자 경험을 위해 부가세 포함 **'출고가'의 7%**로 계산하는 것이 일반적입니다.

### 2-2. 취득세 감면 혜택 (지방세특례제한법 제66조)

*   **감면 한도**: 전기자동차 취득세 감면 한도는 **최대 1,400,000원**입니다. (2026년 12월 31일까지 적용 예정)
*   **감면 적용 방식**:
    *   산출된 취득세가 **140만 원 이하**인 경우: 취득세 **전액 면제** (납부할 취득세 0원)
    *   산출된 취득세가 **140만 원 초과**인 경우: 산출세액에서 **140만 원을 차감**한 금액만 납부

$$실제\ 납부\ 취득세 = (출고가 \times 0.07) - \min(출고가 \times 0.07,\ 1,400,000)$$

*   *임계점*: 출고가가 **2,000만 원** 이하일 때 취득세가 140만 원 이하가 되므로 취득세가 완전히 면제됩니다. ($20,000,000 \times 0.07 = 1,400,000$)

### 2-3. 실구매가 산정 방식 비교

실구매가(인수 가격)를 정의할 때 세금을 포함하는지 여부에 따라 다음 두 가지 공식이 존재하며, 개발 시 기획서 의도에 맞게 선택할 수 있도록 설계해야 합니다.

*   **공식 A (차량 가액 기준 - 기획서/이슈 명시 공식)**
    $$\text{실구매가} = \text{출고가} - \text{국고보조금} - \text{지자체보조금} - \text{전환지원금} - \text{취득세 감면액 (최대 140만 원)}$$
    *   *특징*: 세금을 포함하지 않고 차량 순수 가격에서 취득세 혜택분을 추가적인 가격 할인으로 간주하는 단순 계산 방식입니다.

*   **공식 B (실제 총 인수 비용 기준 - 권장 방식)**
    $$\text{실구매가} = \text{출고가} + \text{실제 납부 취득세} - \text{국고보조금} - \text{지자체보조금} - \text{전환지원금}$$
    *   이 식은 다음과 같습니다:
        $$\text{실구매가} = \text{출고가} + (\text{취득세} - \text{취득세 감면액}) - \text{국고보조금} - \text{지자체보조금} - \text{전환지원금}$$
    *   *특징*: 사용자가 실제로 차를 등록할 때 발생하는 세금(취득세)을 포함하여 최종 지출해야 하는 총비용을 도출합니다.

---

## 3. 충전 방식 설정 및 월 충전 비용 계산

전기차 유지비의 핵심인 **월 충전 비용**은 충전 방식의 비율(완속/급속/혼합)에 따라 충전 단가가 달라지며, 차종의 전비(Energy Efficiency)와 주행거리를 연계하여 산출됩니다.

### 3-1. 충전 요금 단가 기준 (2026년 공공 충전기 개편안 기반)

완속과 급속 충전기의 요금은 아래와 같은 데이터베이스 기본값(또는 사용자 입력값)으로 적용됩니다.

*   **완속 충전 (Slow Charging)**: 평균 **294.3원 / kWh**
*   **급속 충전 (Rapid Charging)**: 평균 **324.4원 / kWh** (50kW~100kW 기준)

### 3-2. 가중평균 충전 단가 계산 공식

사용자가 충전 비율 슬라이더를 통해 완속 비율 $P_{slow}\ (\%)$를 조절하면, 급속 비율은 $P_{rapid} = 100 - P_{slow}\ (\%)$로 자동 결정됩니다.

$$가중평균\ 단가\ (원/kWh) = \frac{(완속\ 단가 \times P_{slow}) + (급속\ 단가 \times P_{rapid})}{100}$$

### 3-3. 전비 단위 변환 및 월 충전비 산출

*   **전비 단위 변환**: `EV_MODELS` 테이블에는 전비가 **Wh/km** 단위(`efficiency_wh_per_km`)로 저장되어 있을 수 있습니다. 계산을 위해서는 이를 **km/kWh** 단위로 변환해야 합니다.
    $$전비\ (km/kWh) = \frac{1,000}{efficiency\_wh\_per\_km}$$
    *   예) 아이오닉 5 전비가 $170\ Wh/km$인 경우: $\frac{1,000}{170} \approx 5.88\ km/kWh$

*   **월간 전력 소모량 (kWh)**:
    $$월간\ 전력\ 소모량\ (kWh) = \frac{월\ 주행거리\ (km)}{전비\ (km/kWh)}$$

*   **EV 월 충전비 계산**:
    $$EV\ 월\ 충전비 = 월간\ 전력\ 소모량\ (kWh) \times 가중평균\ 단가\ (원/kWh)$$

---

## 4. EV 월 총비용 계산 공식

전기차의 월 유지 비용의 전체 합산식입니다.

$$EV\ 월\ 총비용 = EV\ 월\ 충전비 + 월\ 유지비 + 월\ 보험료 + \left( \frac{연간\ 자동차세}{12} \right)$$

*   **월 유지비**: 주차비, 통행료, 소모품 교환 비용 등 사용자 입력값.
*   **월 보험료**: 전기차 전용 자동차 보험료 사용자 입력값.
*   **연간 자동차세 (정액제)**:
    *   대한민국 지방세법상 전기승용차(비영업용)의 자동차세는 배기량이 없으므로 차량 가격이나 크기에 상관없이 **단일 정액 부과**됩니다.
    *   **자동차세(본세) 100,000원 + 지방교육세(30%) 30,000원 = 총 130,000원 / 년**
    *   따라서, 월 자동차세 환산금액은 고정값으로 **약 10,833원**입니다.

---

## 5. UI/UX 디자인 가이드 및 입력 필드 구성

전기차 실구매가 계산과 충전 요금 설정을 매끄럽게 처리하기 위한 화면 3의 주요 입력 장치 설계안입니다.

### 5-1. 구성 요소 배치도 (Mermaid Sequence/Flow)

```mermaid
graph TD
    A[STEP 2에서 넘어온 데이터: 차종, 출고가, 기본국고] --> B{거주 지역 선택}
    B -->|시/도 & 시/군/구| C[지방비 한도 조회 LOCAL_SUBSIDIES]
    C --> D[지자체 보조금 계산 및 실구매가 갱신]
    
    E[충전 방식 선택: 완속/급속/혼합] --> F{혼합 선택 여부}
    F -->|Yes| G[비율 조절 슬라이더 활성화 0% ~ 100%]
    F -->|No| H[100% 고정 및 슬라이더 비활성화]
    
    G & H --> I[가중평균 kWh 단가 산출]
    I --> J[월간 주행거리 연계 -> 월 충전비 계산]
    
    K[EV 월 보험료 입력] --> L[월 유지비 입력]
    L --> M[정액 자동차세 합산: 월 10,833원]
    
    J & M --> N[EV 월 총비용 계산 완료]
    D & N --> O[다음 단계: STEP 4 TCO 비교 화면으로 이동]
```

### 5-2. 충전 비율 슬라이더 UX 설계 가이드
1.  **세 가지 라디오 버튼 제공**: [완속 100%], [급속 100%], [직접 혼합]
2.  **슬라이더 연동**: 
    *   [직접 혼합] 선택 시에만 슬라이더 바가 활성화됩니다.
    *   슬라이더 조작 시, 좌측 텍스트에는 "완속 X%", 우측 텍스트에는 "급속 (100-X)%"가 실시간으로 매칭되어 변화합니다.
3.  **수치 직접 입력**: 슬라이더 옆에 수치 입력 필드를 제공하여 직접 키패드로 완속 비율을 입력할 수 있게 보완합니다.
4.  **단가 커스터마이징**: 아파트 홈 충전기(완속)를 사용하여 표준 요금(294원)보다 저렴하게 사용하는 사용자를 위해, 완속/급속의 기본 적용 단가를 사용자가 직접 수정할 수 있는 수치 입력 폼을 접이식(Accordion) 메뉴 등으로 제공합니다.

---

## 6. 프론트엔드/백엔드 비즈니스 로직 코드 샘플

아래 코드는 React나 Node.js 환경에서 보조금 및 월 유지비를 계산할 때 복사하여 사용할 수 있는 독립된 유틸리티 함수 스펙입니다.

```typescript
interface EVSubsidyInput {
  basePrice: number;            // 차량 출고가 (원)
  modelNationalSubsidy: number; // 차량 고유 국고보조금 상한 (원)
  localMaxSubsidy: number;      // 지역별 지방비 보조금 상한 (원)
  hasScrapIncentive: boolean;   // 내연기관 차량 폐차/처분 여부 (전환지원금 적용 대상)
}

interface EVSubsidyResult {
  msrpRatio: number;              // 출고가 기준 지급 비율 (0.0, 0.5, 1.0)
  actualNationalSubsidy: number;  // 실제 국고보조금액 (원)
  actualLocalSubsidy: number;     // 실제 지자체보조금액 (원)
  scrapIncentive: number;         // 전환지원금 (원)
  rawAcquisitionTax: number;      // 원래 취득세 (원)
  acquisitionTaxReduction: number;// 취득세 감면액 (원)
  netAcquisitionTax: number;      // 납부할 취득세 (원)
  purchasePriceMSRPBase: number;  // 실구매가 (차량가액 기준 단순 차감 공식)
  purchasePriceTotalBase: number; // 실구매가 (취득세 포함 실제 총 인수 비용 기준)
}

/**
 * 실구매가 및 보조금 계산 유틸리티
 */
export function calculateEVSubsidies(input: EVSubsidyInput): EVSubsidyResult {
  const { basePrice, modelNationalSubsidy, localMaxSubsidy, hasScrapIncentive } = input;
  
  // 1. 2026 국고보조금 가격대비 지급 비율 산정
  let msrpRatio = 0.0;
  if (basePrice < 53000000) {
    msrpRatio = 1.0;
  } else if (basePrice < 85000000) {
    msrpRatio = 0.5;
  } else {
    msrpRatio = 0.0;
  }

  // 2. 최종 국고보조금 계산
  const actualNationalSubsidy = Math.round(modelNationalSubsidy * msrpRatio);

  // 3. 지자체 보조금 비례 산정 (2026 기준 최대 한도 5,800,000원 기준 연동)
  const BASE_NATIONAL_LIMIT = 5800000;
  const actualLocalSubsidy = Math.round(
    localMaxSubsidy * (actualNationalSubsidy / BASE_NATIONAL_LIMIT)
  );

  // 4. 전환지원금 계산 (국비 100만 + 지방비 30만 = 130만 추가)
  const scrapIncentive = hasScrapIncentive ? 1300000 : 0;

  // 5. 취득세 및 140만 원 한도 감면액 계산
  const rawAcquisitionTax = Math.floor(basePrice * 0.07);
  const acquisitionTaxReduction = Math.min(rawAcquisitionTax, 1400000);
  const netAcquisitionTax = rawAcquisitionTax - acquisitionTaxReduction;

  // 6. 실구매가 도출
  // 공식 A: 기획서 AC 기준 단순 차감액
  const purchasePriceMSRPBase = basePrice - actualNationalSubsidy - actualLocalSubsidy - scrapIncentive - acquisitionTaxReduction;
  
  // 공식 B: 실제 총 인수 지출 비용
  const purchasePriceTotalBase = basePrice + netAcquisitionTax - actualNationalSubsidy - actualLocalSubsidy - scrapIncentive;

  return {
    msrpRatio,
    actualNationalSubsidy,
    actualLocalSubsidy,
    scrapIncentive,
    rawAcquisitionTax,
    acquisitionTaxReduction,
    netAcquisitionTax,
    purchasePriceMSRPBase: Math.max(0, purchasePriceMSRPBase),
    purchasePriceTotalBase: Math.max(0, purchasePriceTotalBase),
  };
}

interface EVMonthlyCostInput {
  monthlyMileage: number;       // 월 주행거리 (km)
  efficiencyWhPerKm: number;    // 차량 전비 (Wh/km)
  slowRatio: number;            // 완속 충전 비율 (0 ~ 100)
  slowRate: number;             // 완속 단가 (원/kWh)
  rapidRate: number;            // 급속 단가 (원/kWh)
  monthlyMaintenance: number;   // 월 기타 유지비 (원)
  monthlyInsurance: number;     // 월 보험료 (원)
}

interface EVMonthlyCostResult {
  efficiencyKmPerKwh: number;   // 변환된 전비 (km/kWh)
  weightedRatePerKwh: number;   // 가중평균 충전 단가 (원/kWh)
  monthlyEnergyKwh: number;     // 월간 소요 전력량 (kWh)
  monthlyChargingCost: number;  // 월 충전 요금 (원)
  monthlyVehicleTax: number;    // 월 환산 자동차세 (원)
  monthlyTotalCost: number;     // 월간 총 유지비용 (원)
}

/**
 * 월 충전 비용 및 월 총비용 계산 유틸리티
 */
export function calculateEVMonthlyCosts(input: EVMonthlyCostInput): EVMonthlyCostResult {
  const {
    monthlyMileage,
    efficiencyWhPerKm,
    slowRatio,
    slowRate,
    rapidRate,
    monthlyMaintenance,
    monthlyInsurance,
  } = input;

  // 1. Wh/km -> km/kWh 전비 변환
  const efficiencyKmPerKwh = 1000 / efficiencyWhPerKm;

  // 2. 완속/급속 가중평균 단가
  const rapidRatio = 100 - slowRatio;
  const weightedRatePerKwh = (slowRate * slowRatio + rapidRate * rapidRatio) / 100;

  // 3. 월간 소비 전력 (kWh)
  const monthlyEnergyKwh = monthlyMileage / efficiencyKmPerKwh;

  // 4. 월 충전 요금
  const monthlyChargingCost = Math.round(monthlyEnergyKwh * weightedRatePerKwh);

  // 5. 전기 승용 자동차세 정액 요금 월 할당 (연 130,000원)
  const monthlyVehicleTax = Math.round(130000 / 12); // 10,833원

  // 6. 월 총 비용 합산
  const monthlyTotalCost = monthlyChargingCost + monthlyMaintenance + monthlyInsurance + monthlyVehicleTax;

  return {
    efficiencyKmPerKwh,
    weightedRatePerKwh,
    monthlyEnergyKwh,
    monthlyChargingCost,
    monthlyVehicleTax,
    monthlyTotalCost,
  };
}
```

---

## 7. 요약 및 제언

1.  **지자체 비례 연동 로직 검증**:
    지자체 보조금은 지역별 상한액(`LOCAL_SUBSIDIES.max_subsidy_krw`)에 `(차량의 실제 국비보조금 / 5.8M)` 비율을 곱해 정확히 산정되도록 구현해야 하며, 경계점(출고가 5,300만 원 및 8,500만 원)에서의 국고보조금 감액이 지자체 보조금에도 비례하여 감액 전파되도록 비즈니스 로직 테스트 케이스를 구축해야 합니다.
2.  **취득세 감면 적용 한도 예외 처리**:
    취득세액이 140만 원보다 낮은 저가 차량의 경우 취득세가 음수(-)가 되지 않도록 `Math.max(0, 취득세 - 140만)` 또는 `Math.min(취득세, 140만)` 구문으로 상한 예외 처리를 확실하게 바인딩해야 합니다.
3.  **정액제 자동차세 고정 반영**:
    전기차 자동차세는 배기량이 아닌 일괄 13만 원(교육세 포함)이므로, 입력 항목으로 두지 않고 **"전기차 전용 자동차세 연 13만 원 일괄 적용"** 이라는 설명 툴팁과 함께 고정값으로 연산에 더해지도록 처리하는 것이 최상의 UX를 만듭니다.
