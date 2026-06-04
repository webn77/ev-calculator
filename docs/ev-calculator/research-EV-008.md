# EV-008 국내 전기차 충전 규격 및 차종별 호환성 조사 보고서

이 문서는 전기차 구매 손익 계산기 서비스 내 **입문 가이드 충전 타입 안내 및 호환 충전기 필터링 기능(EV-008)** 개발을 위해 수집한 **국내 전기차 충전 표준 규격, 차종별 호환 매핑 데이터, Supabase 스키마 설계 및 공공데이터 API 연동 사양**을 정리한 연구 아티팩트입니다.

---

## 1. 국내 전기차 충전 타입 4종 상세 명세

국내에서 운영 중인 전기차 충전 방식은 크게 **AC 완속(교류)**과 **DC 급속(직류)**으로 구분되며, 충전기 커넥터 형상과 통신 규격에 따라 4가지 핵심 타입으로 분류됩니다.

```mermaid
graph TD
    A[국내 전기차 충전기] --> B(AC 완속 교류)
    A --> C(DC 급속 직류)
    
    B --> D["AC 완속 J1772 5핀 (7kW)"]
    
    C --> E["DC 급속 멀티형 (50kW)"]
    C --> F["DC 콤보 CCS1 (50~350kW)"]
    C --> G["차데모 CHAdeMO (50kW)"]
```

### ① AC 완속 (AC Slow)
*   **커넥터 규격**: AC 단상 5핀 (SAE J1772 / Type 1)
*   **충전 출력**: 3kW ~ 7kW (일부 완속 공용 충전기는 최대 11kW 지원)
*   **전압 및 상**: 220V 단상 교류 (AC)
*   **충전 메커니즘**: 외부 교류 전력을 차량 내부의 OBC(On-Board Charger)가 직류로 변환하여 배터리에 충전. OBC의 처리 용량에 따라 충전 속도가 결정됨.
*   **주요 설치 장소**: 아파트 지하주차장, 주택, 개인 차고지, 업무시설 등 장기 주차 지역.
*   **배터리 영향**: 고전압 직류를 직접 주입하지 않고 완만하게 충전하므로 열 발생이 적고 배터리 열화 방지에 가장 유리함.

### ② DC 급속 (DC Fast)
*   **커넥터 규격**: 멀티형 급속 충전기 (DC콤보 케이블, CHAdeMO 케이블, AC3상 케이블이 함께 내장된 복합형)
*   **충전 출력**: 50kW ~ 100kW
*   **전압 및 상**: 380V 3상 교류를 입력받아 충전기 내부에서 직류(DC) 고전압으로 변환 후 공급.
*   **주요 설치 장소**: 공공기관, 대형마트, 구형 고속도로 휴게소 충전소.
*   **특징**: 2017년 표준 단일화 이전에 보급된 전기차들과의 호환성을 위해 다양한 케이블이 매달려 있는 형태. 차량 단자 타입에 맞는 케이블을 선택하여 충전 가능.

### ③ DC 콤보 (DC Combo / CCS1)
*   **커넥터 규격**: CCS Type 1 (Combo 1)
*   **충전 출력**: 50kW ~ 350kW (150kW 이상은 초급속으로 분류)
*   **전압 및 상**: 직류 고전압 (400V 또는 현대차그룹 E-pit의 경우 최대 800V DC 대역 지원)
*   **충전 메커니즘**: 충전기 내부에서 대용량 직류로 직접 배터리에 전력을 주입. OBC를 우회하므로 충전 속도가 극대화됨.
*   **주요 설치 장소**: 최신 고속도로 휴게소, 브랜드 전용 초급속 충전소(현대 E-pit, 기아 360 등).
*   **특징**: 2017년 국가기술표준원 고시에 따라 **대한민국 공식 급속 충전 표준**으로 지정됨. 상단 J1772 5핀(완속용)과 하단 고전압 2핀(급속용)이 통합된 일체형 구조.

### ④ 차데모 (CHAdeMO)
*   **커넥터 규격**: CHAdeMO 10핀 (일본 도쿄전력 개발 표준)
*   **충전 출력**: 50kW 내외 (해외 일부 규격은 더 높으나 국내는 대부분 50kW로 제한)
*   **전압 및 상**: 직류 고전압 (최대 500V DC)
*   **주요 설치 장소**: 2017년 이전 구축된 구형 공공 급속 충전소.
*   **특징**: 직류 전용 포트로 설계되어 완속 포트(J1772)를 차량에 별도로 구비해야 함. 현재 국내 신규 충전소 구축 시 대부분 제외되거나 철거되는 추세인 비표준 규격.

---

## 2. 차종별 충전 규격 호환성 매핑 매트릭스

국내 판매 중인 대표 전기차 모델들의 포트 규격과 4대 충전 타입별 호환(충전 가능 여부) 매핑 정보입니다.

| 제조사 | 모델명 (트림) | 충전구 규격 | AC 완속 | DC 급속 | DC 콤보 | 차데모 | 비고 |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **현대** | 아이오닉 5 / 아이오닉 6 | DC콤보 (CCS1) | **O** | **O** | **O** | X | 국내 표준 차량 (초급속 350kW 완벽 지원) |
| **기아** | EV6 / EV9 / EV3 | DC콤보 (CCS1) | **O** | **O** | **O** | X | 국내 표준 차량 (초급속 지원) |
| **제네시스** | GV60 / GV70 EV | DC콤보 (CCS1) | **O** | **O** | **O** | X | 프리미엄 800V 초급속 아키텍처 탑재 |
| **테슬라** | 모델 Y / 모델 3 | 테슬라 전용 (NACS) | **O** | **O** | **O** | X | J1772 완속 어댑터 및 CCS1 급속 어댑터 필요 |
| **닛산** | 리프 (1~2세대) | CHAdeMO + J1772 | **O** | **O** | X | **O** | 일본 규격 차량 (차데모 급속 전용 이용) |
| **기아** | 쏘울 EV (2014~2018) | CHAdeMO + J1772 | **O** | **O** | X | **O** | 초기형 국산 1세대 전기차 (차데모 적용) |
| **현대** | 아이오닉 일렉트릭 (구형) | CHAdeMO + J1772 | **O** | **O** | X | **O** | 초기형 2016~2017년식 모델 일부 해당 |

> [!IMPORTANT]
> **테슬라 차량의 국내 공공 인프라 호환 주의사항**
> *   테슬라는 자체 독자 규격(NACS 기반)을 사용하므로 일반 공용 완속 충전기를 쓰려면 **J1772 완속 어댑터**가 필요합니다. (차량 인도 시 기본 제공)
> *   공용 DC콤보 충전기를 이용하려면 공식 **CCS1 어댑터(한도 150kW ~ 300kW)**를 장착해야 안전하게 초급속/급속 충전이 가능합니다.
> *   따라서 논리적 호환성 쿼리 및 DB 매핑 상으로는 완속, DC급속, DC콤보 모두 **호환 가능(어댑터 필요 안내문 노출)**으로 처리해야 정상적인 사용 시나리오를 충족합니다.

---

## 3. 데이터베이스 스키마 및 시드 데이터 설계

Supabase(PostgreSQL) 환경에 적용할 DDL 스키마 정의 및 초기화용 시드 데이터 SQL 구문입니다.

### ① DDL 정의
```sql
-- 1. 충전 타입 명세 테이블
CREATE TABLE CHARGING_TYPES (
    id INT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    connector_type VARCHAR(100) NOT NULL,
    power_kw VARCHAR(50) NOT NULL,
    voltage_info VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    efficiency_rate NUMERIC(3, 2) DEFAULT 0.90 NOT NULL
);

-- COMMENT 추가로 데이터 컬럼 명세 명확화
COMMENT ON COLUMN CHARGING_TYPES.efficiency_rate IS '충전 전력 대비 배터리 실제 충전 효율 (완속 0.90, 급속 0.95 기준)';

-- 2. 차종 - 충전 타입 N:M 관계 조인 테이블 (복합 기본키 설정)
CREATE TABLE EV_COMPATIBLE_CHARGERS (
    ev_model_id INT NOT NULL REFERENCES EV_MODELS(id) ON DELETE CASCADE,
    charging_type_id INT NOT NULL REFERENCES CHARGING_TYPES(id) ON DELETE CASCADE,
    PRIMARY KEY (ev_model_id, charging_type_id)
);
```

### ② 시드 데이터 DML
```sql
-- 1. CHARGING_TYPES 시드 데이터 삽입
INSERT INTO CHARGING_TYPES (id, name, connector_type, power_kw, voltage_info, description, efficiency_rate) VALUES
(1, 'AC 완속', '5핀 단상 (J1772)', '3kW ~ 7kW (최대 11kW)', '220V 단상 교류 (AC)', '주로 주거지나 아파트 단지에 설치되며 온보드 차저(OBC)를 통해 충전되는 가장 보편적인 홈 차징 규격입니다.', 0.90),
(2, 'DC 급속', '멀티형 커넥터 (콤보/차데모/AC3상)', '50kW ~ 100kW', '380V 3상 입력 후 직류 변환', '과거 고속도로 휴게소 등에 표준 통합 전 과도기에 보급된 충전소로, 차량 단자에 맞게 케이블을 골라 꽂을 수 있습니다.', 0.95),
(3, 'DC 콤보', 'CCS1 (J1772 Combo)', '50kW ~ 350kW (초급속)', '직류 고전압 (400V ~ 800V DC)', '현재 대한민국 공식 표준 규격으로 완속 5핀 포트 아래에 급속 핀 2개가 추가되어 초고속 충전을 지원합니다.', 0.95),
(4, '차데모', 'CHAdeMO (10핀)', '50kW 내외', '직류 고전압 (~500V DC)', '일본 표준으로 구형 국산 차종(쏘울 EV 초기형) 및 일본 브랜드 차량(닛산 리프)에 탑재된 급속 전용 포트입니다.', 0.95);

-- 2. EV_MODELS 예시 시드 데이터 (테이블 생성되어 있다고 가정)
-- 실제 프로젝트 적용 시 브랜드별 ID값 매핑 확인 필요
INSERT INTO EV_MODELS (id, brand, model_name, battery_kwh, range_km, efficiency_wh_per_km, base_price, national_subsidy) VALUES
(101, '현대', '아이오닉 5 롱레인지 2WD', 84.0, 485, 173.0, 52400000, 5670000),
(102, '기아', 'EV6 롱레인지 2WD', 84.0, 494, 170.0, 52600000, 5700000),
(103, '기아', 'EV3 Long Range 2WD', 81.4, 501, 162.0, 42080000, 5550000),
(104, '테슬라', '모델 Y RWD (LFP)', 60.0, 350, 171.0, 52990000, 2100000),
(105, '닛산', '리프 e-플러스 (차데모)', 62.0, 358, 173.0, 47900000, 3500000),
(106, '기아', '쏘울 EV (1세대 구형)', 27.0, 148, 182.0, 38500000, 0);

-- 3. EV_COMPATIBLE_CHARGERS 매핑 데이터 삽입
-- (101) 아이오닉 5 -> 완속(1), DC급속(2), DC콤보(3)
INSERT INTO EV_COMPATIBLE_CHARGERS (ev_model_id, charging_type_id) VALUES
(101, 1), (101, 2), (101, 3),
-- (102) EV6 -> 완속(1), DC급속(2), DC콤보(3)
(102, 1), (102, 2), (102, 3),
-- (103) EV3 -> 완속(1), DC급속(2), DC콤보(3)
(103, 1), (103, 2), (103, 3),
-- (104) 모델 Y -> 완속(1), DC급속(2), DC콤보(3) *어댑터 연계
(104, 1), (104, 2), (104, 3),
-- (105) 리프 -> 완속(1), DC급속(2), 차데모(4)
(105, 1), (105, 2), (105, 4),
-- (106) 쏘울 EV -> 완속(1), DC급속(2), 차데모(4)
(106, 1), (106, 2), (106, 4);
```

---

## 4. 비즈니스 로직 및 프론트엔드 연동 설계

차종 선택 시 호환 충전기 목록을 필터링하여 사용자에게 보여주는 핵심 연동 가이드라인입니다.

### ① TypeScript API 데이터 타입 정의
```typescript
export interface ChargingType {
  id: number;
  name: string;
  connector_type: string;
  power_kw: string;
  voltage_info: string;
  description: string;
  efficiency_rate: number;
}

export interface EvModel {
  id: number;
  brand: string;
  model_name: string;
  battery_kwh: number;
  range_km: number;
  efficiency_wh_per_km: number;
  base_price: number;
  national_subsidy: number;
}

export interface CompatibleChargerMapping {
  ev_model_id: number;
  charging_type_id: number;
}
```

### ② Supabase 데이터 Fetch 모듈
```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * 특정 차종 ID에 호환되는 충전 타입 리스트를 반환합니다.
 */
export async function fetchCompatibleChargingTypes(evModelId: number): Promise<ChargingType[]> {
  try {
    const { data, error } = await supabase
      .from('EV_COMPATIBLE_CHARGERS')
      .select(`
        charging_type_id,
        CHARGING_TYPES (
          id,
          name,
          connector_type,
          power_kw,
          voltage_info,
          description,
          efficiency_rate
        )
      `)
      .eq('ev_model_id', evModelId);

    if (error) throw error;
    if (!data) return [];

    // 중첩 조인 데이터 평탄화 처리
    return data.map((item: any) => item.CHARGING_TYPES as ChargingType);
  } catch (error) {
    console.error('호환 충전기 데이터 조회 실패:', error);
    return [];
  }
}
```

### ③ 충전 속도 계산 수학 공식 (Mathematical Formulas)

충전 안내 카드 구현 시 대략적인 충전 잔량(SOC)별 소요 시간을 산출하여 제공하면 사용자 경험을 크게 높일 수 있습니다.

#### 완속 충전 소요 시간 계산
완속 충전은 전체 구간에 걸쳐 균일한 출력으로 공급되며, OBC 자체 효율에 따라 손실이 발생합니다.
$$\text{완속 충전 시간 (시간)} = \frac{\Delta \text{SOC} (\%) \times \text{배터리 용량 (kWh)}}{\text{충전기 출력 (kW)} \times \text{OBC 변환 효율}}$$
*   **예시**: 아이오닉 5 (84kWh) 배터리를 10%에서 100%까지 완속 충전(7kW) 시 소요 시간 ($\Delta \text{SOC} = 0.90$, 효율 = 0.90 반영):
    $$\text{시간} = \frac{0.90 \times 84}{7 \times 0.90} = 12 \text{시간}$$

#### 급속 충전 소요 시간 계산
급속 충전은 배터리 온도가 지나치게 상승하고 셀 전압이 최대치에 도달하는 80% SOC 시점부터 과열 및 폭발 방지를 위해 출력을 급격히 줄이는 제한 정책(CC-CV 스위칭)을 따릅니다. 따라서 배터리 열화 방지를 위해 일반적으로 80%까지만 충전할 것을 권장하며, 계산 공식은 다음과 같습니다.
$$\text{급속 충전 시간 (시간)} = \frac{\Delta \text{SOC} (\%) \times \text{배터리 용량 (kWh)}}{\text{급속 충전기 실제 평균 출력 (kW)} \times \text{급속 변환 효율}}$$
*   **예시**: 아이오닉 5 (84kWh)를 100kW 급속 충전기에서 10%부터 80%까지 충전 시 ($\Delta \text{SOC} = 0.70$, 충전 용량 구간 특성상 평균 실효 충전 전력 = 75kW 가정, 변환 효율 = 0.95 반영):
    $$\text{시간} = \frac{0.70 \times 84}{75 \times 0.95} \approx 0.826 \text{시간 (약 50분)}$$

---

## 5. 한국환경공단 공공 API 연동 및 상태 코드 매핑

실제 충전소의 라이브 상태 정보를 동적으로 연계하기 위한 정부 오픈 API 활용 스펙입니다.

### ① 공공 API 개요
*   **제공 기관**: 한국환경공단
*   **API 명칭**: 전기자동차 충전소 정보 조회 서비스
*   **호출 엔드포인트**: `http://apis.data.go.kr/B552584/EvCharger/getChargerInfo`

### ② 요청 파라미터 (Request Parameters)
| 파라미터명 | 타입 | 필수 여부 | 설명 |
| :--- | :--- | :---: | :--- |
| `serviceKey` | String | 필수 | 공공데이터포털에서 발급받은 인증키 |
| `pageNo` | Integer | 선택 | 페이지 번호 (기본값: 1) |
| `numOfRows` | Integer | 선택 | 한 페이지 결과 수 (기본값: 10, 권장: 100~1000) |
| `dataType` | String | 선택 | 응답 데이터 형식 (`JSON` 또는 `XML`) |
| `zcode` | Integer | 선택 | 법정동 시도 코드 (예: 서울 11, 경기 41 등) |

### ③ 응답 필드와 호환성 매핑 메커니즘
공공데이터 응답의 `chgerType`(충전기 타입) 코드와 우리 DB의 `CHARGING_TYPES` 간 매핑 로직입니다.

```mermaid
map-like-matrix
    "공공 API chgerType" --> |파싱 및 매핑| "앱 DB ID 및 아이콘 필터"
    "01 (DC차데모)"     --> "차데모 (4)"
    "02 (AC완속)"      --> "AC 완속 (1)"
    "04 (DC콤보)"      --> "DC 콤보 (3)"
    "03, 05, 06 (멀티)" --> "DC 급속 (2)"
```

| API chgerType 코드 | 공공 API 정의 명칭 | 대응하는 앱 내부 CHARGING_TYPES ID | 논리적 호환 매칭 설명 |
| :---: | :--- | :---: | :--- |
| **01** | DC차데모 | **4** (차데모) | 일본산 및 구형 전기차만 물리적으로 꽂을 수 있는 소켓. |
| **02** | AC완속 | **1** (AC 완속) | 모든 전기차가 공통 어댑터 혹은 표준 5핀 소켓을 통해 충전 가능. |
| **03** | DC차데모+AC3상 | **2** (DC 급속) | 멀티형 충전기로, 차데모 차량 및 AC3상 차량에만 포트 매칭. |
| **04** | DC콤보 | **3** (DC 콤보) | 국내 출시 대부분의 현대/기아 전기차에 직접 매핑. 테슬라는 어댑터 필요. |
| **05** | DC차데모+DC콤보 | **2** (DC 급속) | 멀티형 충전소. 콤보 사용자 및 차데모 사용자 모두 연결 가능. |
| **06** | DC차데모+AC3상+DC콤보 | **2** (DC 급속) | 구형 3케이블 급속 충전기. 모든 형태의 구형/신형 커넥터 수용 가능. |
| **07** | AC3상 | **-** (예외) | SM3 Z.E. 전용. 사용 빈도가 희박하여 가이드 제공 범위에서 경고/배제 처리. |
| **08** | DC콤보(완속) | **3** (DC 콤보) | 포트 형태는 DC 콤보이나 내부 전력이 중완속(7~14kW)인 희귀 기기. |

### ④ 공공 API 기반 충전기 라이브 상태 필터링 비즈니스 로직 예시
```typescript
interface KecoChargerResponse {
  statId: string;
  statNm: string;
  chgerId: string;
  chgerType: string; // "01" ~ "08"
  stat: string;      // "1" (통신이상), "2" (충전대기), "3" (충전중)...
  powerType: string; // 충전 용량 (kW)
}

/**
 * 환경부 API 응답으로 들어온 충전기가 현재 유저가 탑재한 차종과 호환되는지 여부를 판단합니다.
 * @param apiChgerType 환경부 API 응답값 (chgerType)
 * @param userCompatibleTypeIds 현재 차종에 매핑된 호환 충전기 타입 ID 목록 (DB 조회 결과)
 */
export function isChargerCompatibleWithVehicle(
  apiChgerType: string,
  userCompatibleTypeIds: number[]
): boolean {
  // 1. 공공 API 코드를 우리 서비스의 충전구 분류 ID 리스트로 매핑
  let mappedTargetIds: number[] = [];

  switch (apiChgerType) {
    case '01': // 차데모 단독
      mappedTargetIds = [4];
      break;
    case '02': // AC완속 단독
      mappedTargetIds = [1];
      break;
    case '03': // 차데모 + AC3상 멀티
      mappedTargetIds = [2, 4];
      break;
    case '04': // DC콤보 단독
      mappedTargetIds = [3];
      break;
    case '05': // 차데모 + DC콤보 멀티
      mappedTargetIds = [2, 3, 4];
      break;
    case '06': // 차데모 + AC3상 + DC콤보 복합멀티
      mappedTargetIds = [2, 3, 4];
      break;
    case '08': // DC콤보 완속
      mappedTargetIds = [3];
      break;
    default:
      mappedTargetIds = []; // AC3상 단독 등 지원 범위 제외 대상
  }

  // 2. 사용자의 차종이 허용하는 충전 타입 교집합 검사
  return mappedTargetIds.some(id => userCompatibleTypeIds.includes(id));
}
```

---

## 6. 결론 및 구현 제안 요약

1.  **시드 구성 데이터 정합성**: `CHARGING_TYPES` 테이블에 저장될 4종 정보는 대한민국 충전 규격의 특성을 직관적으로 나타내며, `EV_COMPATIBLE_CHARGERS` 조인 테이블을 이용해 다대다 관계를 명확히 함으로써 Supabase 연동 부하를 최소화합니다.
2.  **UI/UX 권장 사항**:
    *   사용자가 차종(예: **아이오닉 5**)을 선택하면, **AC 완속 / DC 급속 / DC 콤보** 카드에는 초록색 **"사용 가능"** 배지가 부착되고, **차데모** 카드에는 회색 **"호환 불가"** 배지를 입힙니다.
    *   **테슬라 모델 Y** 선택 시, 동일하게 **AC 완속 / DC 급속 / DC 콤보** 카드를 활성화하되, 카드 상세 정보 영역에 **"테슬라 공인 어댑터 장착 필요"**라는 경고 메시지를 노란색 박스로 돋보이게 처리합니다.
3.  **성능 최적화**: 사용자가 차량을 고를 때마다 매번 데이터베이스를 조회하는 대신, 최초 렌더링 시 `CHARGING_TYPES`와 `EV_COMPATIBLE_CHARGERS`를 한 번에 캐싱(또는 Local State 보관)하여 사용자의 차종 전환 이벤트에 10ms 이내로 화면이 전환되도록 구성합니다.
