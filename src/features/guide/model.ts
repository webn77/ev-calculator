/**
 * 입문가이드 도메인 모델 — 충전 타입·요금 안내. (EV-008·009)
 */

/** 충전 타입(DB charging_types 행). */
export type ChargingType = {
  id: number
  typeName: string
  description: string
}

/** 완속/급속 분류 — 타입명 기준. */
export function chargingSpeed(typeName: string): 'slow' | 'rapid' {
  return typeName.startsWith('AC') ? 'slow' : 'rapid'
}

/**
 * 내 차 출시 시기(호환 충전기 규칙 기반 안내용).
 * EV_COMPATIBLE_CHARGERS 테이블이 비어 있어, 차종별 매핑 대신 출시 시기 규칙으로 안내한다.
 * - 신형(2018년 이후): DC콤보(CCS1) 표준 + AC완속. 공공 DC급속 사용 가능.
 * - 초기(2018년 이전): 차데모(CHAdeMO) + AC완속. (아이오닉 1세대·쏘울 EV 1세대·리프 등)
 */
export type EvEra = 'modern' | 'early'

export const EV_ERA_LABELS: Record<EvEra, string> = {
  modern: '2018년 이후 신형',
  early: '2018년 이전 초기 모델',
}

/** 출시 시기별 호환 충전 타입명 목록(규칙 기반). */
export const COMPATIBLE_TYPES_BY_ERA: Record<EvEra, string[]> = {
  modern: ['AC완속', 'DC급속', 'DC콤보'],
  early: ['AC완속', '차데모'],
}

/** 해당 충전 타입이 선택한 출시 시기와 호환되는지. */
export function isCompatible(era: EvEra, typeName: string): boolean {
  return COMPATIBLE_TYPES_BY_ERA[era].includes(typeName)
}

// ───────────────────────── EV-009 충전 요금 ─────────────────────────

/** 충전 요금(DB electricity_rates 행). 원/kWh. */
export type ElectricityRate = {
  id: number
  chargeType: string
  pricePerKwh: number
}
