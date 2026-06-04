# 기후에너지환경부 및 한전 전기차 충전요금 체계 연구 (EV-009)

이 문서는 전기차 입문 가이드의 충전 요금 안내 화면(EV-009)을 개발하기 위해 대한민국 **환경부(기후에너지환경부)** 고시 충전 요금 및 **한국전력공사(KEPCO)**의 계절별·시간대별 요금제(TOU, Time-of-Use), 그리고 내연차와 전기차의 **충전 비용 비교 가이드**를 분석한 기술 연구 자료입니다.

본 데이터는 데이터베이스의 `ELECTRICITY_RATES` 및 `FUEL_PRICES` 테이블에 매핑되며, 클라이언트 UI 구현의 기술적 토대로 활용됩니다.

---

## 1. 2026년 환경부(기후에너지환경부) 전기차 충전요금 체계

기존의 단순 2단계(100kW 미만/이상) 급속 충전 요금 체계는 충전기 출력(kW) 속도와 유지관리 비용 차이를 충분히 반영하지 못한다는 지적에 따라, **2026년 기준 5단계 세부 요금제**로 개편되어 시행 중입니다.

### 1.1 충전기 출력(kW)별 요금 요율표 (환경부 공공 충전시설 기준)

| 구분 | 출력 범위 | 회원 요금 (원/kWh) | 주요 적용 장소 및 특징 |
| :--- | :--- | :---: | :--- |
| **완속 (저속급속)** | 30kW 미만 | **294.3** | 아파트, 대형마트, 빌라 등 공용 완속(7~11kW) 충전기 |
| **중속** | 30kW 이상 ~ 50kW 미만 | **306.0** | 대형마트, 공공기관 주차장의 소형 급속기 |
| **급속 (일반)** | 50kW 이상 ~ 100kW 미만 | **324.4** | 공공기관, 고속도로 휴게소의 범용 급속 충전기 |
| **급속 (고속)** | 100kW 이상 ~ 200kW 미만 | **347.2** | 고속도로 휴게소, 주요 거점의 고출력 급속 충전기 |
| **초급속** | 200kW 이상 | **391.9** | 현대 E-pit, 초급속 거점 충전소 (차량 수용 한도 최대 적용) |

> [!NOTE]
> * **로밍 카드 및 비회원 단가**: 무공해차 통합누리집 연동을 통한 로밍 결제 시 또는 비회원 결제 시에는 위 기본 단가 대비 **약 10% ~ 20%의 가산 요금**이 적용될 수 있습니다.
> * **완속 충전요금 상한제**: 정부는 사설 완속 충전기의 무분별한 요금 인상을 억제하기 위해 로밍 상한 기준가를 적용하여 요금 폭리를 방지하고 있습니다.

---

## 2. 한전(KEPCO) 계시별(TOU) 요금제 및 시간대 개편

자가소비용 충전기(비공용 집밥 등) 또는 직접 한전과 전력 공급 계약을 맺은 충전시설은 **기본요금**과 **계절별·시간대별 차등 전력량요금**의 합산 구조를 적용받습니다. 2026년 4월 16일부로 에너지 수요 분산을 위한 대대적인 시간대 개편이 적용되었습니다.

### 2.1 기본요금 (계약전력 kW당 고정비)
* **저압(Low Voltage) 공급**: **2,390원/kW** (주로 완속, 개별 충전기)
* **고압(High Voltage) 공급**: **2,580원/kW** (주로 대규모 충전소, 급속)

### 2.2 2026년 개편 계시별 전력량요금 시간대 구분 (2026. 4. 16. 시행)
태양광 발전량이 증가하는 **낮 시간대의 소비를 유도**하기 위해 피크(최대부하) 시간대를 저녁 피크로 이동시켰습니다.

* **경부하 (심야·새벽 - 가장 저렴)**: **22:00 ~ 다음날 08:00** (전 계절 공통)
* **중간부하 (주간·일반 - 보통 요금)**: **08:00 ~ 15:00**, **21:00 ~ 22:00** (여름/봄가을 공통, 겨울은 08:00 ~ 16:00, 19:00 ~ 22:00)
* **최대부하 (저녁 피크 - 가장 비쌈)**: **15:00 ~ 21:00** (여름/봄가을 공통, 겨울은 16:00 ~ 19:00, 22:00 ~ 23:00)

```
[2026년 KEPCO 시간대별 부하 흐름]
00:00           08:00           15:00           21:00     22:00     24:00
+-----------------+---------------+---------------+---------+---------+
|     경부하      |   중간부하    |   최대부하    | 중간부하| 경부하  |
|   (가장 저렴)   |    (보통)     |   (피크/비쌈) |  (보통) |(가장저렴)
+-----------------+---------------+---------------+---------+---------+
```

### 2.3 한전 계약전력별 계시 요금 기준 단가 (원/kWh, 부가세 제외 예시)

| 구분 (공급방식) | 부하 등급 | 봄·가을철 (3~5월, 9~10월) | 여름철 (6~8월) | 겨울철 (11~2월) |
| :--- | :--- | :---: | :---: | :---: |
| **저압 공급** | **경부하** | 98.2 | 102.5 | 110.8 |
| | **중간부하** | 132.4 | 148.6 | 158.4 |
| | **최대부하** | 158.9 | 195.4 | 188.2 |
| **고압 공급** | **경부하** | 82.5 | 86.4 | 94.2 |
| | **중간부하** | 118.3 | 134.5 | 142.1 |
| | **최대부하** | 140.2 | 179.8 | 172.5 |

> [!TIP]
> **2026 봄·가을철 주말 특별 할인 정책 (2026. 4. 18. 시행)**
> 재생에너지 출력 제어 및 전력 과잉 공급을 완화하기 위해 **봄·가을철(3~5월, 9~10월) 토·일·공휴일 낮 시간대(11:00 ~ 14:00)**에 충전할 경우 전력량 요금의 **50%를 즉시 할인**합니다.
> * 예: 저압 봄철 주말 12시 충전 시, 중간부하 단가인 $132.4\text{ 원}$의 50%인 **$66.2\text{ 원}$** 적용.

---

## 3. 전기차 vs 내연차 유지비 비교 가이드 및 수학 공식

입문 가이드 화면에서 사용자가 자신의 상황에 맞는 충전 방식과 유종을 대입하여 연간 유지비를 체감할 수 있도록 정밀한 비교 공식을 설계합니다.

### 3.1 유지비 비교 산출 수학 공식

#### ① 내연기관차(ICE) 연간 연료비 계산 공식
$$\text{연간 연료비}_{\text{ICE}} = \left( \frac{\text{연간 주행거리 (km)}}{\text{연비 (km/L)}} \right) \times \text{유가 (원/L)}$$

#### ② 전기차(EV) 연간 충전 비용 계산 공식 (충전 효율 손실 약 12% 반영)
$$\text{연간 충전비}_{\text{EV}} = \left( \frac{\text{연간 주행거리 (km)}}{\text{전비 (km/kWh)}} \right) \times \text{충전 단가 (원/kWh)} \times (1 + \text{충전 손실율})$$
* **충전 손실율**: 송전 배전 시 발생하는 열 손실 및 충전기 자체 변환 손실율 약 **$12\%$ ($0.12$)**를 기본 반영하여 계산의 신뢰도를 높입니다.

---

### 3.2 연간 15,000km 주행 시 유지비 시뮬레이션 비교표
* *유종 단가 기준: 휘발유 1,650원/L, 경유 1,480원/L (오피넷 전국 평균)*
* *연비 기준: 휘발유차 12.0km/L, 경유차 14.5km/L*
* *EV 전비 기준: 복합 5.0km/kWh*

| 구분 | 유종 / 충전 방식 | 단가 (원/L 또는 kWh) | 연간 비용 (원) | 내연차 대비 연간 절감액 (원) |
| :--- | :--- | :---: | :---: | :--- |
| **내연차 (기준)** | 휘발유 (Gasoline) | 1,650원/L | **2,062,500** | - |
| | 경유 (Diesel) | 1,480원/L | **1,531,034** | - |
| **전기차 (완속/급속)** | **비공용 집밥 완속 (경부하)** | 100원/kWh | **336,000** | 휘발유 대비 **1,726,500** 절감 |
| | **공용 완속 (30kW 미만)** | 294.3원/kWh | **988,848** | 휘발유 대비 **1,073,652** 절감 |
| | **공용 급속 (50~100kW)** | 324.4원/kWh | **1,090,000** | 휘발유 대비 **972,500** 절감 |
| | **공용 초급속 (200kW 이상)** | 391.9원/kWh | **1,316,784** | 휘발유 대비 **745,716** 절감 |

---

## 4. 데이터베이스 설계 및 시드 데이터 사양 (`ELECTRICITY_RATES`)

완속 및 급속 기준 요금을 동적으로 불러오기 위해 설계된 테이블 DDL과 기획서의 고시 가격을 입력하는 시드 SQL 명세입니다.

### 4.1 `ELECTRICITY_RATES` 테이블 구조 DDL

```sql
-- ELECTRICITY_RATES 테이블 생성
CREATE TABLE electricity_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    charger_type VARCHAR(20) NOT NULL,    -- 'AC_SLOW' (완속) 또는 'DC_FAST' (급속)
    speed_bracket VARCHAR(30) NOT NULL,   -- 'UNDER_30KW', '30_50KW', '50_100KW', '100_200KW', 'OVER_200KW'
    provider VARCHAR(50) DEFAULT 'Ministry of Environment' NOT NULL, -- 제공 기관
    rate_per_kwh NUMERIC(6, 2) NOT NULL,  -- kWh당 요금 (원)
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS 정책 설정 (익명 사용자는 Read-Only 조회만 가능)
ALTER TABLE electricity_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous read access" ON electricity_rates
    FOR SELECT USING (true);
```

### 4.2 Seed Data SQL 명세
환경부 고시 2026년 기준 5대 단가를 등록하는 시드 데이터입니다.

```sql
INSERT INTO electricity_rates (charger_type, speed_bracket, provider, rate_per_kwh) VALUES
('AC_SLOW', 'UNDER_30KW', 'Ministry of Environment', 294.3),
('DC_FAST', '30_50KW', 'Ministry of Environment', 306.0),
('DC_FAST', '50_100KW', 'Ministry of Environment', 324.4),
('DC_FAST', '100_200KW', 'Ministry of Environment', 347.2),
('DC_FAST', 'OVER_200KW', 'Ministry of Environment', 391.9);
```

---

## 5. UI/UX 디자인 가이드 명세 (Tailwind CSS)

입문 가이드 탭 내 충전 요금 상세 화면은 모바일 퍼스트 반응형 레이아웃 및 다크 모드에 최적화되도록 구성합니다.

### 5.1 요율 정보 카드 및 실시간 비교 계산기 UI 스케치

```
+---------------------------------------------------------+
|  [입문 가이드] 충전 요금 안내                             |
|  * 2026년 환경부 표준 회원가 기준                       |
+---------------------------------------------------------+
|                                                         |
|  ■ 충전 방식별 요금 안내                                |
|  +---------------------------------------------------+  |
|  | AC 완속 (30kW 미만)          [ 294.3 원/kWh ]      |  |
|  |  - 아파트/마트 장시간 주차 시 적합                   |  |
|  +---------------------------------------------------+  |
|  | DC 급속 (100kW 미만)         [ 324.4 원/kWh ]      |  |
|  |  - 고속도로, 급한 충전 시 (40분 내외)                |  |
|  +---------------------------------------------------+  |
|  | DC 초급속 (200kW 이상)        [ 391.9 원/kWh ]      |  |
|  |  - 20분 초고속 충전 대응 차량 최적화                 |  |
|  +---------------------------------------------------+  |
|                                                         |
|  ■ 유지비 가상 계산기                                   |
|  * 내 차량 전비: [ 5.2 ] km/kWh                         |
|  * 연간 주행거리: [ 15,000 ] km                         |
|                                                         |
|  [ 계산 결과 비교 ]                                     |
|  - 휘발유 차 연간: 2,062,500 원 (휘발유 1,650원 기준)   |
|  - 완속 충전 연간:   950,480 원 (손실 12% 포함)         |
|  ☞ 매년 약 [ 1,112,020 원 ] 절감! (그린 배지 표시)       |
|                                                         |
+---------------------------------------------------------+
```

### 5.2 모바일 뷰 최적화 HTML/Tailwind CSS 마크업

```html
<section id="guide-rates-view" class="space-y-6">
  
  <!-- 요금 안내 상단 설명 카드 -->
  <div class="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 p-5 dark:from-slate-900 dark:to-indigo-950/30 border border-blue-100 dark:border-blue-900/40">
    <div class="flex items-center gap-3">
      <span class="p-2 bg-blue-500 text-white rounded-xl">⚡</span>
      <div>
        <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">2026 친환경 고시 요금 적용</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">환경부 급속/초급속 5단계 고시 단가와 한전 개편 TOU 시스템이 반영되었습니다.</p>
      </div>
    </div>
  </div>

  <!-- 요율표 그리드 -->
  <div class="space-y-3">
    <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">환경부 충전기 출력별 회원 요금</h4>
    
    <!-- 완속 카드 -->
    <div class="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div class="flex items-center gap-2">
          <span class="inline-block h-2 w-2 rounded-full bg-emerald-500"></span>
          <span class="text-sm font-bold text-slate-800 dark:text-slate-200">AC 완속 (30kW 미만)</span>
        </div>
        <p class="text-xs text-slate-400 mt-1">아파트·오피스텔 장기 주차 및 취침 중 충전에 적합</p>
      </div>
      <div class="text-right">
        <span class="text-base font-extrabold text-emerald-600 dark:text-emerald-400">294.3</span>
        <span class="text-[10px] text-slate-400 ml-1">원/kWh</span>
      </div>
    </div>

    <!-- 일반 급속 카드 -->
    <div class="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div class="flex items-center gap-2">
          <span class="inline-block h-2 w-2 rounded-full bg-amber-500"></span>
          <span class="text-sm font-bold text-slate-800 dark:text-slate-200">DC 급속 (100kW 미만)</span>
        </div>
        <p class="text-xs text-slate-400 mt-1">공공기관·주민센터 범용 급속 충전소</p>
      </div>
      <div class="text-right">
        <span class="text-base font-extrabold text-amber-600 dark:text-amber-400">324.4</span>
        <span class="text-[10px] text-slate-400 ml-1">원/kWh</span>
      </div>
    </div>

    <!-- 초급속 카드 -->
    <div class="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div class="flex items-center gap-2">
          <span class="inline-block h-2 w-2 rounded-full bg-red-500"></span>
          <span class="text-sm font-bold text-slate-800 dark:text-slate-200">DC 초급속 (200kW 이상)</span>
        </div>
        <p class="text-xs text-slate-400 mt-1">고속도로 휴게소 및 초고속 거점 E-pit</p>
      </div>
      <div class="text-right">
        <span class="text-base font-extrabold text-red-600 dark:text-red-400">391.9</span>
        <span class="text-[10px] text-slate-400 ml-1">원/kWh</span>
      </div>
    </div>
  </div>

  <!-- 주말 할인 배너 -->
  <div class="rounded-xl border border-dashed border-emerald-300 bg-emerald-500/5 p-4 dark:border-emerald-800/60">
    <div class="flex items-start gap-2.5">
      <span class="text-emerald-600 dark:text-emerald-400">💡</span>
      <div class="text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">
        <strong class="font-bold">봄·가을 주말 반값 할인 혜택:</strong> 3~5월, 9~10월의 주말/공휴일 낮 시간대(11~14시) 충전 시 전력량 요금의 **50%가 즉시 감면**됩니다. (집밥 완속 적용 시 약 66원/kWh 수준)
      </div>
    </div>
  </div>

</section>
```

---

## 6. 구현 코드 레퍼런스 (Vanilla JS + Supabase)

### 6.1 Supabase 연동 및 충전 요금 동적 로드 로직

완속/급속 대표 요금을 테이블에서 쿼리하여 화면 요소에 바인딩하는 JavaScript 모듈 구현체입니다.

```javascript
/**
 * EV-009: 충전 요금 조회 및 렌더링 엔진
 */
class EVRateGuide {
  constructor(supabaseClient) {
    this.supabase = supabaseClient;
    this.rates = {
      AC_SLOW: 294.3, // 기본 폴백값
      DC_FAST_100: 324.4,
      DC_FAST_200: 347.2,
      DC_ULTRA: 391.9
    };
  }

  /**
   * Supabase DB로부터 2026 최신 ELECTRICITY_RATES 요금 데이터를 인출합니다.
   */
  async fetchRates() {
    try {
      const { data, error } = await this.supabase
        .from('electricity_rates')
        .select('charger_type, speed_bracket, rate_per_kwh')
        .eq('is_active', true);

      if (error) throw error;

      if (data && data.length > 0) {
        // 응답 데이터 가공 매핑
        data.forEach(item => {
          if (item.charger_type === 'AC_SLOW') {
            this.rates.AC_SLOW = parseFloat(item.rate_per_kwh);
          } else if (item.charger_type === 'DC_FAST') {
            if (item.speed_bracket === '50_100KW') {
              this.rates.DC_FAST_100 = parseFloat(item.rate_per_kwh);
            } else if (item.speed_bracket === '100_200KW') {
              this.rates.DC_FAST_200 = parseFloat(item.rate_per_kwh);
            } else if (item.speed_bracket === 'OVER_200KW') {
              this.rates.DC_ULTRA = parseFloat(item.rate_per_kwh);
            }
          }
        });
        console.log('최신 요금 로드 완료:', this.rates);
      }
    } catch (e) {
      console.error('데이터베이스 요금 조회 실패. 로컬 폴백 적용:', e);
    }
  }

  /**
   * 충전 효율 손실(12%)이 반영된 연간 유지비 계산
   */
  calculateAnnualCost(annualDistanceKm, fuelEfficiency, ratePerKwh) {
    if (fuelEfficiency <= 0) return 0;
    const netEnergyRequired = annualDistanceKm / fuelEfficiency;
    const totalEnergyWithLoss = netEnergyRequired * 1.12; // 12% 변환/열 손실 가중치
    return Math.floor(totalEnergyWithLoss * ratePerKwh);
  }

  /**
   * 내연기관 휘발유차 연간 연료비 계산
   */
  calculateAnnualGasolineCost(annualDistanceKm, mileage, gasolinePricePerLiter = 1650) {
    if (mileage <= 0) return 0;
    return Math.floor((annualDistanceKm / mileage) * gasolinePricePerLiter);
  }
}

// UI 이벤트 핸들링 바인딩 예시
document.addEventListener('DOMContentLoaded', async () => {
  // 실제 연동 시 초기화된 supabase 인스턴스 주입
  const rateGuide = new EVRateGuide(window.supabase);
  await rateGuide.fetchRates();

  // 사용자의 입력 조건에 따른 간이 계산 로직 바인딩
  const mileageInput = document.getElementById('user-mileage');
  const efficiencyInput = document.getElementById('user-efficiency');
  const resultText = document.getElementById('calc-compare-result');

  function updateComparison() {
    const distance = parseFloat(mileageInput?.value) || 15000;
    const efficiency = parseFloat(efficiencyInput?.value) || 5.0;

    const gasolineCost = rateGuide.calculateAnnualGasolineCost(distance, 12.0); // 12km/L 기준
    const evSlowCost = rateGuide.calculateAnnualCost(distance, efficiency, rateGuide.rates.AC_SLOW);
    const savings = gasolineCost - evSlowCost;

    if (resultText) {
      resultText.innerHTML = `
        <div class="space-y-1">
          <p>내연차(휘발유) 연간 연료비: <strong class="text-slate-700">${gasolineCost.toLocaleString()} 원</strong></p>
          <p>전기차(공용완속) 연간 충전비: <strong class="text-emerald-600">${evSlowCost.toLocaleString()} 원</strong></p>
          <div class="mt-2 text-sm font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg text-center">
            👉 연간 약 <span class="underline">${savings.toLocaleString()} 원</span> 절감 효과 기대!
          </div>
        </div>
      `;
    }
  }

  mileageInput?.addEventListener('input', updateComparison);
  efficiencyInput?.addEventListener('input', updateComparison);
});
```

---

## 7. 결론 및 개발 고려사항
* **정기적인 유가 데이터 및 요금 개정 업데이트**: 오피넷(Opinet) 주간 유가 데이터 및 환경부의 전력량 요율 변동 시 스케줄링 태스크(`scripts/sync-rates.js` 등)를 통해 DB 데이터를 주기적으로 자동 동기화할 수 있도록 설계 확장이 권장됩니다.
* **로밍 요금에 대한 가이드라인 마련**: 사용자가 타사 카드를 태깅하거나 환경부 충전기에서 사설 회원카드를 쓸 때 적용되는 로밍 요금 배수를 프런트엔드 팁 툴팁으로 제공하면 실사용 만족도가 매우 높아질 것입니다.
