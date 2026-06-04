# raw-data — 보조금 시드 데이터 계약 (v1.0)

이 폴더의 JSON은 손익 계산기 DB(`EV-001`)의 시드 원천이다.
파일을 채우면 변환 스크립트가 `supabase/migrations/0002_seed.sql`을 생성한다.

## 단위 규칙 (중요)

- **모든 금액 필드는 `만원` 단위**이고 접미사 `_manwon`을 붙인다. (예: `285` = 285만원)
- DB 적재 시 변환 레이어가 `× 10000`하여 `원` 단위 컬럼에 넣는다.
- JSON 필드명 ↔ SQL 컬럼은 1:1로 매핑되며, 단위 혼용 금지.

## 차종 식별 (중요)

- `_ev-models.json`의 각 차종은 **명시적 `id`(정수, 고유)**를 가진다.
- 지역 파일의 화물·승합 항목은 **차종 이름이 아니라 이 `id`로 참조**한다. (이름 매칭 금지 — ev.or.kr 트림명 표기가 불일치하기 때문)

---

## 1. `_ev-models.json` — 차종 마스터 (전국 공통, 1개 파일)

국고보조금·스펙·출고가는 지역과 무관하므로 여기 한 번만 정의한다.

```json
{
  "ev_models": [
    {
      "id": 1,
      "brand": "현대",
      "model_name": "더 뉴 아이오닉5 2WD 롱레인지 19인치",
      "vehicle_category": "passenger",
      "battery_kwh": 84.0,
      "range_km": 485,
      "efficiency_wh_per_km": 173.2,
      "base_price_manwon": 5240,
      "national_subsidy_manwon": 564
    },
    {
      "id": 101,
      "brand": "기아",
      "model_name": "봉고 전기차",
      "vehicle_category": "freight",
      "battery_kwh": null,
      "range_km": null,
      "efficiency_wh_per_km": null,
      "base_price_manwon": null,
      "national_subsidy_manwon": 1000
    }
  ],
  "ice_models": [
    {
      "id": 1,
      "brand": "현대",
      "model_name": "아반떼 1.6 가솔린 Smart",
      "fuel_type": "gasoline",
      "fuel_efficiency_km_l": 15.0,
      "displacement_cc": 1598,
      "base_price_manwon": 2200
    }
  ]
}
```

### 필드 정의 — `ev_models[]`
| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | int | ✅ | 고유 식별자. 지역 파일이 참조. 승용 1~99, 화물 100~199, 승합 200~299 권장 |
| `brand` | string | ✅ | 제조사 (현대, 기아, 테슬라…) |
| `model_name` | string | ✅ | 트림 풀네임 (ev.or.kr 표기 그대로) |
| `vehicle_category` | enum | ✅ | `passenger` / `freight` / `bus` |
| `battery_kwh` | number\|null | 승용 권장 | 화물·승합은 null 허용 |
| `range_km` | int\|null | 승용 권장 | 〃 |
| `efficiency_wh_per_km` | number\|null | 승용 권장 | 전비. 미상 시 `배터리Wh ÷ 주행거리`로 산출 가능 |
| `base_price_manwon` | int\|null | 승용 권장 | 출고가(만원). 네이버 등에서 수집 |
| `national_subsidy_manwon` | int | ✅ | 2026 국고보조금(만원, 전국 공통) |

### 필드 정의 — `ice_models[]`
| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | int | ✅ | 고유 식별자 |
| `brand` / `model_name` | string | ✅ | |
| `fuel_type` | enum | ✅ | `gasoline` / `diesel` / `lpg` |
| `fuel_efficiency_km_l` | number | ✅ | 공인연비 (km/L) |
| `displacement_cc` | int | ✅ | 배기량 (자동차세 계산용) |
| `base_price_manwon` | int | ✅ | 출고가(만원) |

---

## 2. `{region}.json` — 지역별 지방비 (지역마다 1개: seoul.json, busan.json…)

승용은 비례계수 1개를 기본으로 쓰고, 고시 금액이 비례계수와 다른 차종만 `passenger` 예외로 적는다. 화물·승합은 차종 id로 개별 지방비를 적는다.

```json
{
  "province": "서울특별시",
  "city": null,
  "passenger_local_ratio": 0.30,
  "passenger": [
    { "ev_model_id": 1, "local_manwon": 221 }
  ],
  "freight": [
    { "ev_model_id": 101, "local_manwon": 350 }
  ],
  "bus": [
    { "ev_model_id": 201, "local_manwon": 2997 }
  ]
}
```

### 필드 정의
| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `province` | string | ✅ | 도/광역시 (서울특별시, 경기도…) |
| `city` | string\|null | ✅ | 기초지자체. 광역시 단위는 `null` |
| `passenger_local_ratio` | number | ✅ | 승용 지방비 기본값 = `national_subsidy × ratio`. 서울=0.30 |
| `passenger[]` | array | 예외 있으면 | 비례식과 다른 승용 차종만 `{ ev_model_id, local_manwon }` |
| `freight[]` | array | 화물 있으면 | `{ ev_model_id, local_manwon }` |
| `bus[]` | array | 승합 있으면 | `{ ev_model_id, local_manwon }` |

- `ev_model_id`는 `_ev-models.json`의 `id`와 일치해야 한다.
- 승용차는 기본적으로 나열하지 않는다. 비례계수와 다른 고시 금액만 `passenger[]`에 예외로 넣는다.

---

## 검증 체크리스트 (작성 후)

- [ ] `_ev-models.json`의 모든 `id`가 고유한가
- [ ] 지역 파일의 모든 `ev_model_id`가 마스터에 존재하는가
- [ ] 금액이 전부 `만원` 단위인가 (원 단위 섞이지 않았는가)
- [ ] `vehicle_category`가 passenger/freight/bus 중 하나인가
