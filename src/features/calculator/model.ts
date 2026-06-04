/**
 * 손익 계산기 도메인 모델 — 타입·상수·계산 로직.
 * STEP1(현재차량)부터 시작하며, 이후 STEP들이 같은 CalculatorState에 누적된다. (EV-004~007)
 */

export type FuelType = 'gasoline' | 'diesel' | 'lpg' | 'hybrid'

export const FUEL_TYPES: FuelType[] = ['gasoline', 'diesel', 'lpg', 'hybrid']

export const FUEL_LABELS: Record<FuelType, string> = {
  gasoline: '휘발유',
  diesel: '경유',
  lpg: 'LPG',
  hybrid: '하이브리드',
}

/**
 * 연료 종류별 기본 단가(원/L).
 * NOTE: EV-002 `/api/fuel-price`(오피넷) 연동 시 실시간 값으로 대체.
 * 미연동 시 이 상수로 폴백한다(EV-002에 하드 의존하지 않음).
 * 하이브리드는 휘발유를 사용하므로 휘발유 단가를 기본값으로 쓴다.
 */
export const DEFAULT_FUEL_PRICE: Record<FuelType, number> = {
  gasoline: 1700,
  diesel: 1550,
  lpg: 1100,
  hybrid: 1700,
}

/** STEP1 현재차량 입력값. 금액은 만원 단위로 입력받고 계산 시 원으로 환산한다. */
export type Step1Inputs = {
  fuelType: FuelType
  /** 공인연비 (km/L) */
  efficiencyKmPerL: number
  /** 연료 단가 (원/L) — 기본값 자동 채움, 사용자 수정 가능 */
  fuelPricePerL: number
  /** 월 주행거리 (km) */
  monthlyDistanceKm: number
  /** 월 유지비 (만원) — 자동차세·보험·정비 등 월 환산 합 */
  monthlyMaintenanceManwon: number
  /** 예상 처분가 (만원) — STEP4 전환 순비용 계산에 사용 */
  expectedResaleManwon: number
  /** 현재차 처분/전환 예정 여부 → 전환지원금 +100만원 플래그 (STEP3 실구매가) */
  willDispose: boolean
}

export const EMPTY_STEP1: Step1Inputs = {
  fuelType: 'gasoline',
  efficiencyKmPerL: 0,
  fuelPricePerL: DEFAULT_FUEL_PRICE.gasoline,
  monthlyDistanceKm: 0,
  monthlyMaintenanceManwon: 0,
  expectedResaleManwon: 0,
  willDispose: false,
}

export const MANWON = 10_000

/** 월 연료비(원) = (월 주행거리 ÷ 공인연비) × 연료 단가. 연비 0이면 0. */
export function monthlyFuelCost(input: Step1Inputs): number {
  if (input.efficiencyKmPerL <= 0) return 0
  return (input.monthlyDistanceKm / input.efficiencyKmPerL) * input.fuelPricePerL
}

/** ICE 월 총비용(원) = 월 연료비 + 월 유지비. */
export function iceMonthlyTotal(input: Step1Inputs): number {
  return monthlyFuelCost(input) + input.monthlyMaintenanceManwon * MANWON
}

/** STEP1 입력이 계산 가능한 최소 조건을 만족하는지. */
export function isStep1Valid(input: Step1Inputs): boolean {
  return (
    input.efficiencyKmPerL > 0 &&
    input.fuelPricePerL > 0 &&
    input.monthlyDistanceKm > 0
  )
}

/** 원 단위 정수를 "1,234원" 형태로 포맷. */
export function formatWon(won: number): string {
  return `${Math.round(won).toLocaleString('ko-KR')}원`
}

// ───────────────────────── STEP2: 희망 EV 선택 ─────────────────────────

/** 전기차 차종 구분. DB `ev_models.vehicle_category`와 1:1. */
export type VehicleCategory = 'passenger' | 'freight' | 'bus'

export const VEHICLE_CATEGORIES: VehicleCategory[] = ['passenger', 'freight', 'bus']

export const VEHICLE_CATEGORY_LABELS: Record<VehicleCategory, string> = {
  passenger: '승용',
  freight: '화물',
  bus: '승합',
}

/**
 * EV 차종(승용). DB `ev_models` 행을 앱 모델로 변환한 형태.
 * national_subsidy는 차종별 확정 보조금(원)이며 표시 전용 — 어떤 계산식으로도 재산정하지 않는다.
 */
export type EvModel = {
  id: number
  brand: string
  modelName: string
  batteryKwh: number | null
  rangeKm: number | null
  efficiencyWhPerKm: number | null
  /** 출고가(원). DB에 없으면 null → 사용자 직접입력으로 보완. */
  basePrice: number | null
  /** 국고보조금(원). DB 저장 확정값. 표시 전용. */
  nationalSubsidy: number
}

/** STEP2 입력값. 차종 구분 + 선택한 모델 id + DB에 출고가가 없을 때만 쓰는 수동 출고가(만원). */
export type Step2Inputs = {
  /** 승용/화물/승합. 브랜드→모델 목록을 이 값으로 필터한다. */
  category: VehicleCategory
  selectedModelId: number | null
  /** 출고가 직접입력 (만원) — DB basePrice가 null인 차종에서만 사용. */
  manualMsrpManwon: number
}

export const EMPTY_STEP2: Step2Inputs = {
  category: 'passenger',
  selectedModelId: null,
  manualMsrpManwon: 0,
}

/**
 * 실효 출고가(원) = DB basePrice 우선, 없으면 수동입력(만원→원).
 * STEP3 실구매가 계산에만 쓰이며 국고보조금에는 영향을 주지 않는다.
 */
export function effectiveMsrpWon(model: EvModel, step2: Step2Inputs): number {
  if (model.basePrice != null && model.basePrice > 0) return model.basePrice
  return step2.manualMsrpManwon * MANWON
}

/** 출고가에 따라 DB 출고가가 비어 사용자 직접입력이 필요한지. */
export function needsManualMsrp(model: EvModel): boolean {
  return model.basePrice == null || model.basePrice <= 0
}

export type SubsidyBracket = 'full' | 'half' | 'none'

/**
 * 출고가 구간 배지 — **참고 표시용**. 국고보조금을 재계산하지 않는다.
 * (5,300만 미만 전액 / 5,300~8,500만 50% / 8,500만 이상 미지급 — 기획서 §8 설명 규칙)
 */
export function subsidyBracket(msrpWon: number): SubsidyBracket {
  if (msrpWon <= 0) return 'full'
  if (msrpWon < 53_000_000) return 'full'
  if (msrpWon < 85_000_000) return 'half'
  return 'none'
}

export const SUBSIDY_BRACKET_LABEL: Record<SubsidyBracket, string> = {
  full: '전액 지급 구간',
  half: '50% 지급 구간',
  none: '미지급 구간',
}

/** STEP2 입력이 다음으로 넘어갈 최소 조건을 만족하는지(모델 선택 + 실효 출고가 > 0). */
export function isStep2Valid(model: EvModel | null, step2: Step2Inputs): boolean {
  if (!model) return false
  return effectiveMsrpWon(model, step2) > 0
}

// ──────────────── STEP3: 지자체 보조금 + 충전환경 + EV 월비용 ────────────────

/** 지자체(거주지역). DB `local_subsidies` 행. */
export type LocalRegion = {
  id: number
  province: string
  city: string | null
  /** 승용 지자체 보조금 비율(국고 × 비율). 화물·승합은 explicit 금액 사용. */
  passengerLocalRatio: number
}

/** 지역 라벨("경기도 수원시" / "서울특별시"). */
export function regionLabel(r: LocalRegion): string {
  return r.city ? `${r.province} ${r.city}` : r.province
}

/** 완속/급속 kWh 단가(원). EV-001 electricity_rates. 미연동 시 폴백. */
export type ChargeRates = { slow: number; rapid: number }
export const DEFAULT_CHARGE_RATES: ChargeRates = { slow: 294.3, rapid: 347.2 }

/** 취득세율(차량 7%). EV는 이 세액을 최대 140만원까지 감면. */
export const ACQ_TAX_RATE = 0.07
export const ACQ_TAX_CAP = 1_400_000
/** 전환지원금(현재차 처분 후 전환 시). */
export const SCRAP_INCENTIVE = 1_000_000

/**
 * 전기차 월 유지비 추정 — 현재차(내연) 유지비 대비 절감률.
 * 전기차는 엔진오일·점화플러그·타이밍벨트가 없고 회생제동으로 브레이크 마모가 적으며,
 * 자동차세도 배기량과 무관한 정액이라 정비·세금이 내연차보다 낮다.
 * 약 40% 절감(현재차의 60%)을 보수적 추정 기본값으로 쓰며, 사용자가 직접 수정할 수 있다.
 */
export const EV_MAINTENANCE_SAVING_PCT = 40
export const EV_MAINTENANCE_FACTOR = 1 - EV_MAINTENANCE_SAVING_PCT / 100

/** 현재차 유지비(만원) → 전기차 추정 유지비(만원). */
export function estimateEvMaintenanceManwon(iceMaintenanceManwon: number): number {
  return Math.round(iceMaintenanceManwon * EV_MAINTENANCE_FACTOR)
}

export type Step3Inputs = {
  regionId: number | null
  /** 완속 충전 비율(%). 급속 = 100 − 이 값. */
  slowChargePct: number
  /** EV 월 유지비(만원) — 보험·자동차세·정비 월 환산 합. STEP1과 대칭. 기본값은 현재차 기반 자동추정. */
  evMaintenanceManwon: number
}

export const EMPTY_STEP3: Step3Inputs = {
  regionId: null,
  slowChargePct: 80,
  evMaintenanceManwon: 0,
}

/**
 * 지자체 보조금(원).
 * - explicit 행이 있으면 그 값(화물·승합 전부, 일부 승용).
 * - 없고 승용이면 국고 × 지역 비율.
 * - 그 외(데이터 없음)는 0.
 */
export function localSubsidyWon(
  category: VehicleCategory,
  nationalSubsidy: number,
  region: LocalRegion | null,
  explicitAmount: number | null,
): number {
  if (!region) return 0
  if (explicitAmount != null) return explicitAmount
  if (category === 'passenger') return Math.round(nationalSubsidy * region.passengerLocalRatio)
  return 0
}

/** 취득세 감면(원) = min(출고가 × 7%, 140만 한도). */
export function acquisitionTaxBenefit(msrpWon: number): number {
  return Math.min(Math.round(msrpWon * ACQ_TAX_RATE), ACQ_TAX_CAP)
}

/**
 * 실구매가(원) = 출고가 − 국고 − 지자체 − 전환지원금 − 취득세감면. 0 미만이면 0.
 */
export function netPurchaseWon(args: {
  msrpWon: number
  nationalSubsidy: number
  localSubsidy: number
  willDispose: boolean
}): number {
  const scrap = args.willDispose ? SCRAP_INCENTIVE : 0
  const v =
    args.msrpWon -
    args.nationalSubsidy -
    args.localSubsidy -
    scrap -
    acquisitionTaxBenefit(args.msrpWon)
  return Math.max(0, Math.round(v))
}

/** 완속/급속 비율로 가중한 kWh 단가(원). */
export function weightedKwhRate(slowPct: number, rates: ChargeRates): number {
  const s = Math.min(100, Math.max(0, slowPct)) / 100
  return rates.slow * s + rates.rapid * (1 - s)
}

/**
 * EV 월 충전비(원) = 월 주행거리 × (전비 Wh/km ÷ 1000) × 가중 kWh 단가.
 * 전비가 없으면 0.
 */
export function evMonthlyChargeCost(args: {
  monthlyDistanceKm: number
  efficiencyWhPerKm: number | null
  slowChargePct: number
  rates: ChargeRates
}): number {
  if (!args.efficiencyWhPerKm || args.efficiencyWhPerKm <= 0) return 0
  const kwh = args.monthlyDistanceKm * (args.efficiencyWhPerKm / 1000)
  return kwh * weightedKwhRate(args.slowChargePct, args.rates)
}

/** EV 월 총비용(원) = 월 충전비 + EV 월 유지비. */
export function evMonthlyTotal(chargeCostWon: number, evMaintenanceManwon: number): number {
  return chargeCostWon + evMaintenanceManwon * MANWON
}

/** STEP3 입력이 결과로 넘어갈 최소 조건(지역 선택). */
export function isStep3Valid(step3: Step3Inputs): boolean {
  return step3.regionId != null
}

// ──────────────── STEP4: TCO 비교 + 손익분기점 + 누적비용 ────────────────

/** 월 절감액(원) = 현재차 월 총비용 − 전기차 월 총비용. 음수면 전기차가 더 비쌈. */
export function monthlySavingWon(iceMonthlyWon: number, evMonthlyWon: number): number {
  return iceMonthlyWon - evMonthlyWon
}

/**
 * 전환 순비용(원) = 전기차 실구매가 − 현재차 처분가. 0 미만이면 0.
 * 현재차를 팔아 전기차 구매에 보태므로, 실제 추가 지출은 이 차액이다.
 */
export function switchingNetCostWon(netPurchase: number, resaleWon: number): number {
  return Math.max(0, Math.round(netPurchase - resaleWon))
}

/**
 * 손익분기점(개월) = 전환 순비용 ÷ 월 절감액. 올림(해당 달에 회수 완료).
 * 월 절감액이 0 이하이면 영원히 회수 못 함 → null.
 */
export function breakEvenMonths(switchingCostWon: number, monthlySaving: number): number | null {
  if (monthlySaving <= 0) return null
  if (switchingCostWon <= 0) return 0
  return Math.ceil(switchingCostWon / monthlySaving)
}

/** 개월 수 → "N년 N개월" / "N개월" / "즉시"(0). */
export function formatMonths(months: number): string {
  if (months <= 0) return '즉시'
  const y = Math.floor(months / 12)
  const m = months % 12
  if (y === 0) return `${m}개월`
  if (m === 0) return `${y}년`
  return `${y}년 ${m}개월`
}

/**
 * 누적비용 시계열(연 단위).
 * - 현재차 유지: iceMonthly × 12 × year (이미 보유 → 초기비용 0).
 * - 전기차 전환: 전환순비용 + evMonthly × 12 × year (초기에 전환순비용 지출).
 * 두 선은 손익분기점에서 교차한다.
 * horizon = max(8년, 손익분기 +2년) — 교차점이 항상 차트 안에 보이도록.
 */
export type CumulativePoint = { year: number; ice: number; ev: number }

export function cumulativeSeries(args: {
  iceMonthlyWon: number
  evMonthlyWon: number
  switchingCostWon: number
  breakEvenMonths: number | null
}): CumulativePoint[] {
  const beYears = args.breakEvenMonths != null ? args.breakEvenMonths / 12 : 0
  const horizon = Math.max(8, Math.ceil(beYears) + 2)
  const points: CumulativePoint[] = []
  for (let year = 0; year <= horizon; year++) {
    points.push({
      year,
      ice: args.iceMonthlyWon * 12 * year,
      ev: args.switchingCostWon + args.evMonthlyWon * 12 * year,
    })
  }
  return points
}
