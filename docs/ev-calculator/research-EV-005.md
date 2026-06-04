# [Research] EV-005: 희망 EV 선택 및 2026년 국고보조금 자동계산 기능 구현 설계

본 문서는 전기차(EV) 구매 손익 계산기 서비스의 두 번째 단계인 **희망 EV 차종 선택 및 출고가 기준 국고보조금 자동 계산 기능(EV-005)**을 구현하기 위한 UI/UX 디자인 가이드, 데이터베이스 연동 사양, 그리고 2026년 정부 정책 기반 국고보조금 계산 로직을 다룹니다.

---

## 1. 2026년 전기승용차 국고보조금 기준 및 계산 로직

2026년 환경부 및 지자체 전기승용차 보조금 개편안에 따른 차량 가격 기준 및 지원 비율은 다음과 같습니다.

### 1.1 차량 기본가격(출고가) 기준 국고보조금 지급 비율
*   **전액 지원 (100%)**: 차량 가격 **5,300만 원 미만**
*   **일부 지원 (50%)**: 차량 가격 **5,300만 원 이상 ~ 8,500만 원 미만**
*   **지원 제외 (0%)**: 차량 가격 **8,500만 원 이상**

> [!IMPORTANT]
> **국고보조금 계산 시 주의사항**
> *   여기서 기준이 되는 가격은 옵션을 제외한 **차량 기본 가격(기본 출고가)**입니다. 다만, 사용자가 옵션이나 트림 변경을 통해 실제 출고가를 조정할 수 있으므로, 계산기는 사용자 입력 가격을 기준으로 국고보조금 비율을 실시간으로 다시 계산하여 반영해야 합니다.
> *   최종 국고보조금 계산 공식:
>     $$\text{실지급 국고보조금} = \text{차종별 기준 국고보조금} \times \text{지급 비율}$$

### 1.2 경계값 테스트 케이스 (Boundary Test Cases)
계산 로직 검증을 위해 아래 경계값들을 테스트 케이스로 활용합니다.

| 테스트 ID | 차량 가격 (원) | 차량 가격 (표기) | 예상 지급 비율 | 계산 예시 (기준 국비 5,800,000원 가정) | 비고 |
| :--- | :--- | :--- | :---: | :---: | :--- |
| TC-01 | $52,990,000$ | 5,299만 원 | $100\%$ | $5,800,000$ 원 | 전액 지원 (경계값 미만) |
| TC-02 | $53,000,000$ | 5,300만 원 | $50\%$ | $2,900,000$ 원 | 50% 감액 시작점 (이상) |
| TC-03 | $84,990,000$ | 8,499만 원 | $50\%$ | $2,900,000$ 원 | 50% 감액 마지막점 (미만) |
| TC-04 | $85,000,000$ | 8,500만 원 | $0\%$ | $0$ 원 | 지원 제외 시작점 (이상) |

---

## 2. 데이터베이스 사양 및 데이터 연동 흐름

### 2.1 `EV_MODELS` 테이블 스펙
보조금 계산 및 스펙 표시를 위해 아래와 같은 데이터베이스 테이블 구조와 사전에 정의된 데이터(seed data)를 연동합니다.

```sql
CREATE TABLE ev_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    manufacturer VARCHAR(50) NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    battery_capacity_kwh NUMERIC(5, 2) NOT NULL,
    fuel_efficiency NUMERIC(3, 1) NOT NULL, -- 복합전비 (km/kWh)
    base_price_krw BIGINT NOT NULL,          -- 기본 출고가 (원)
    base_subsidy_krw BIGINT NOT NULL,         -- 2026 기준 국고보조금 (원)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
```

### 2.2 Seed Data 예시
`docs/ev-calculator/subsidy-data.md` 자료에 수록된 2026년 기준 주요 차종 세부 정보입니다.

```json
[
  {
    "manufacturer": "현대",
    "model_name": "아이오닉 5 롱레인지 2WD (19인치)",
    "battery_capacity_kwh": 84.0,
    "fuel_efficiency": 4.7,
    "base_price_krw": 52400000,
    "base_subsidy_krw": 5670000
  },
  {
    "manufacturer": "테슬라",
    "model_name": "모델 Y RWD (중국산 LFP)",
    "battery_capacity_kwh": 60.0,
    "fuel_efficiency": 4.2,
    "base_price_krw": 52990000,
    "base_subsidy_krw": 2100000
  },
  {
    "manufacturer": "제네시스",
    "model_name": "GV60 스탠다드 2WD (19인치)",
    "battery_capacity_kwh": 77.4,
    "fuel_efficiency": 4.1,
    "base_price_krw": 64330000,
    "base_subsidy_krw": 3250000
  }
]
```

---

## 3. UI/UX 디자인 명세 (손익계산기 STEP2)

STEP2 화면은 사용자가 자신의 구매 예산과 차량 등급을 한눈에 보며 비교하고 설정할 수 있도록 설계되어야 합니다.

### 3.1 화면 레이아웃 구성
```
+---------------------------------------------------------+
|  [손익계산기] STEP 2 / 4                                  |
|  ● ● ○ ○  (스텝 인디케이터)                              |
+---------------------------------------------------------+
|                                                         |
|  1. 희망 EV 차종 선택                                    |
|  [ 현대 아이오닉 5 롱레인지 2WD v ]                     |
|                                                         |
|  +---------------------------------------------------+  |
|  | [차량 주요 제원]                                  |  |
|  | - 배터리 용량: 84.0 kWh                            |  |
|  | - 복합 전비: 4.7 km/kWh                            |  |
|  | - 기본 출고가: 5,240만 원                          |  |
|  +---------------------------------------------------+  |
|                                                         |
|  2. 내 출고가 설정 (기본값: 선택 차종의 기본 가격)        |
|  [ 52,400,000 ] 원  <-- 입력 창 또는 슬라이더 조절       |
|                                                         |
|  +---------------------------------------------------+  |
|  | [국고보조금 자동 계산 결과]                        |  |
|  | 보조금 지급 구간: [ 전액 지원 (100%) ] <-- 녹색 배지  |  |
|  | 계산된 국고보조금: 5,670,000 원                    |  |
|  +---------------------------------------------------+  |
|                                                         |
+---------------------------------------------------------+
|  [ 이전 (STEP 1) ]                 [ 다음 (STEP 3) ]    |
+---------------------------------------------------------+
```

### 3.2 주요 인터랙션 요구사항
*   **스텝 네비게이션**: 상단의 스텝 인디케이터(`●●○○`)는 현재 STEP2가 활성화되어 있음을 시각화합니다. 아래 `[이전]`, `[다음]` 버튼을 클릭하면 세션 상태가 보존된 채로 화면이 전환됩니다.
*   **출고가 입력창**: 숫자가 수정될 때마다 실시간으로 보조금 구간이 판별되어 배지 색상과 최종 금액이 업데이트되어야 합니다.
*   **보조금 구간 배지 스타일링 (Tailwind CSS 기준)**:
    *   **전액 지원 (100% 지급)**: `bg-green-100 text-green-800 border-green-200`
    *   **50% 지원 (50% 지급)**: `bg-yellow-100 text-yellow-800 border-yellow-200`
    *   **지원 제외 (0% 지급)**: `bg-red-100 text-red-800 border-red-200`

---

## 4. 구현 코드 레퍼런스 (TypeScript / React)

### 4.1 국고보조금 계산 로직 (Core Function)
```typescript
interface EvModel {
  manufacturer: string;
  model_name: string;
  battery_capacity_kwh: number;
  fuel_efficiency: number;
  base_price_krw: number;
  base_subsidy_krw: number;
}

export type SubsidyBracket = 'FULL' | 'PARTIAL' | 'EXCLUDED';

interface SubsidyResult {
  bracket: SubsidyBracket;
  ratio: number;
  calculatedSubsidy: number;
}

/**
 * 2026년 대한민국 국고보조금 지급 비율 계산 함수
 * @param priceKrw 사용자가 설정한 차량 출고가 (원)
 * @param baseSubsidyKrw 해당 모델의 기준 국고보조금 (원)
 */
export function calculate2026Subsidy(
  priceKrw: number,
  baseSubsidyKrw: number
): SubsidyResult {
  const FULL_THRESHOLD = 53_000_000;
  const EXCLUDED_THRESHOLD = 85_000_000;

  if (priceKrw < 0) {
    return { bracket: 'EXCLUDED', ratio: 0, calculatedSubsidy: 0 };
  }

  if (priceKrw < FULL_THRESHOLD) {
    return {
      bracket: 'FULL',
      ratio: 1.0,
      calculatedSubsidy: baseSubsidyKrw,
    };
  } else if (priceKrw < EXCLUDED_THRESHOLD) {
    return {
      bracket: 'PARTIAL',
      ratio: 0.5,
      calculatedSubsidy: Math.floor(baseSubsidyKrw * 0.5),
    };
  } else {
    return {
      bracket: 'EXCLUDED',
      ratio: 0,
      calculatedSubsidy: 0,
    };
  }
}
```

### 4.2 React 컴포넌트 예시
```tsx
import React, { useState, useEffect } from 'react';

// 예시 데이터셋
const MOCK_EV_MODELS: EvModel[] = [
  {
    manufacturer: '현대',
    model_name: '아이오닉 5 롱레인지 2WD (19인치)',
    battery_capacity_kwh: 84.0,
    fuel_efficiency: 4.7,
    base_price_krw: 52400000,
    base_subsidy_krw: 5670000
  },
  {
    manufacturer: '테슬라',
    model_name: '모델 Y RWD (중국산 LFP)',
    battery_capacity_kwh: 60.0,
    fuel_efficiency: 4.2,
    base_price_krw: 52990000,
    base_subsidy_krw: 2100000
  },
  {
    manufacturer: '제네시스',
    model_name: 'GV60 스탠다드 2WD (19인치)',
    battery_capacity_kwh: 77.4,
    fuel_efficiency: 4.1,
    base_price_krw: 64330000,
    base_subsidy_krw: 3250000
  }
];

export default function EvSelectionStep({
  onPrev,
  onNext,
  initialData,
  saveData
}: {
  onPrev: () => void;
  onNext: (data: any) => void;
  initialData: any;
  saveData: (data: any) => void;
}) {
  const [selectedModelIndex, setSelectedModelIndex] = useState<number>(0);
  const [customPrice, setCustomPrice] = useState<number>(52400000);

  const activeModel = MOCK_EV_MODELS[selectedModelIndex];

  // 초기 상태 로드
  useEffect(() => {
    if (initialData?.selectedModelIndex !== undefined) {
      setSelectedModelIndex(initialData.selectedModelIndex);
    }
    if (initialData?.customPrice !== undefined) {
      setCustomPrice(initialData.customPrice);
    }
  }, [initialData]);

  // 차종 변경 시 가격 자동 세팅
  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const idx = parseInt(e.target.value, 10);
    setSelectedModelIndex(idx);
    setCustomPrice(MOCK_EV_MODELS[idx].base_price_krw);
  };

  const subsidyInfo = calculate2026Subsidy(customPrice, activeModel.base_subsidy_krw);

  const handleNextClick = () => {
    const stepData = {
      selectedModelIndex,
      model: activeModel,
      customPrice,
      calculatedSubsidy: subsidyInfo.calculatedSubsidy,
      bracket: subsidyInfo.bracket,
    };
    saveData(stepData);
    onNext(stepData);
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-md border border-gray-100">
      {/* 1. 스텝 인디케이터 */}
      <div className="flex justify-between items-center mb-6">
        <span className="text-sm font-semibold text-gray-500">STEP 2 / 4</span>
        <div className="flex space-x-1">
          <span className="w-2.5 h-2.5 bg-blue-600 rounded-full"></span>
          <span className="w-2.5 h-2.5 bg-blue-600 rounded-full"></span>
          <span className="w-2.5 h-2.5 bg-gray-200 rounded-full"></span>
          <span className="w-2.5 h-2.5 bg-gray-200 rounded-full"></span>
        </div>
      </div>

      <h2 className="text-xl font-bold text-gray-900 mb-6">희망 EV 선택 및 보조금 계산</h2>

      {/* 2. EV 차종 선택 셀렉트 */}
      <div className="mb-5">
        <label className="block text-sm font-medium text-gray-700 mb-2">희망 EV 차종</label>
        <select
          value={selectedModelIndex}
          onChange={handleModelChange}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          {MOCK_EV_MODELS.map((model, idx) => (
            <option key={idx} value={idx}>
              [{model.manufacturer}] {model.model_name}
            </option>
          ))}
        </select>
      </div>

      {/* 3. 차량 주요 스펙 요약 */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200 text-sm space-y-2">
        <div className="flex justify-between">
          <span className="text-gray-500">배터리 용량</span>
          <span className="font-semibold text-gray-800">{activeModel.battery_capacity_kwh} kWh</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">복합 전비</span>
          <span className="font-semibold text-gray-800">{activeModel.fuel_efficiency} km/kWh</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">기본 모델가</span>
          <span className="font-semibold text-gray-800">
            {(activeModel.base_price_krw / 10000).toLocaleString()} 만 원
          </span>
        </div>
      </div>

      {/* 4. 출고가 사용자 조정 */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          예상 출고가 (수정 가능)
        </label>
        <div className="relative rounded-md shadow-sm">
          <input
            type="number"
            value={customPrice}
            onChange={(e) => setCustomPrice(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full pl-3 pr-12 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="원 단위 입력"
          />
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <span className="text-gray-500 text-sm">원</span>
          </div>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          실제 세부 트림 선택 및 옵션 추가에 맞춰 입력 가격을 변경할 수 있습니다.
        </p>
      </div>

      {/* 5. 자동 계산된 국고보조금 결과 */}
      <div className="mb-8 p-4 bg-blue-50/50 rounded-lg border border-blue-100">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-medium text-blue-900">보조금 지원 구간</span>
          {subsidyInfo.bracket === 'FULL' && (
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 border border-green-200">
              전액 지원 (100%)
            </span>
          )}
          {subsidyInfo.bracket === 'PARTIAL' && (
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800 border border-yellow-200">
              50% 지원
            </span>
          )}
          {subsidyInfo.bracket === 'EXCLUDED' && (
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800 border border-red-200">
              지원 대상 제외
            </span>
          )}
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-blue-900">실 계산 국고보조금</span>
          <span className="text-lg font-bold text-blue-900">
            {subsidyInfo.calculatedSubsidy.toLocaleString()} 원
          </span>
        </div>
      </div>

      {/* 6. 네비게이션 버튼 */}
      <div className="flex space-x-3">
        <button
          onClick={onPrev}
          className="w-1/2 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg transition"
        >
          이전
        </button>
        <button
          onClick={handleNextClick}
          className="w-1/2 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
        >
          다음
        </button>
      </div>
    </div>
  );
}
```

---

## 5. 결론 및 향후 연동 과제
*   **STEP3 (지자체 보조금 연동)**: 본 단계에서 구해진 실지급 국고보조금 비율(`ratio`)과 차량 모델의 국고보조금은 STEP3에서 지자체 보조금(지방비)을 안분 계산할 때 비례계수로 활용됩니다.
*   **데이터 검증(Validation)**: 사용자 입력값이 음수이거나 너무 과도한 경우에 대비한 최솟값 및 최댓값 제한이 프런트엔드에서 요구됩니다.
