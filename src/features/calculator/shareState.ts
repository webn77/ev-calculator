/**
 * 계산 입력값 ↔ URL 직렬화 (EV-015 결과 공유).
 * 개인정보는 담지 않고 계산 입력값만 쿼리 파라미터로 인코딩한다.
 * 받은 링크는 방어적으로 파싱해 잘못된/누락 값이면 기본값으로 폴백한다.
 */
import {
  DEFAULT_FUEL_PRICE,
  EMPTY_STEP1,
  EMPTY_STEP3,
  FUEL_TYPES,
  VEHICLE_CATEGORIES,
  type FuelType,
  type Step1Inputs,
  type Step2Inputs,
  type Step3Inputs,
  type VehicleCategory,
} from './model'

/** 공유 링크로 복원한 계산 상태. full=STEP4 결과로 바로 점프 가능 여부. */
export type ShareRestore = {
  step1: Step1Inputs
  step2: Step2Inputs
  step3: Step3Inputs
  full: boolean
}

/** 현재 계산 상태 → 쿼리스트링(개인정보 제외). */
export function encodeShareState(
  step1: Step1Inputs,
  step2: Step2Inputs,
  step3: Step3Inputs,
): string {
  const p = new URLSearchParams()
  p.set('cat', step2.category)
  if (step2.selectedModelId != null) p.set('mid', String(step2.selectedModelId))
  if (step2.manualMsrpManwon > 0) p.set('msrp', String(step2.manualMsrpManwon))
  p.set('ft', step1.fuelType)
  p.set('ef', String(step1.efficiencyKmPerL))
  p.set('fp', String(step1.fuelPricePerL))
  p.set('dist', String(step1.monthlyDistanceKm))
  p.set('mm', String(step1.monthlyMaintenanceManwon))
  p.set('rs', String(step1.expectedResaleManwon))
  p.set('wd', step1.willDispose ? '1' : '0')
  if (step3.regionId != null) p.set('rg', String(step3.regionId))
  p.set('slow', String(step3.slowChargePct))
  p.set('em', String(step3.evMaintenanceManwon))
  return p.toString()
}

/** 음수·NaN은 기본값으로 폴백하는 안전한 숫자 파서. */
function num(v: string | null, fallback: number): number {
  if (v == null) return fallback
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

const SHARE_KEYS = ['cat', 'mid', 'ft', 'ef', 'fp', 'dist', 'rg']

/**
 * 쿼리 파라미터 → 계산 상태. 관련 파라미터가 하나도 없으면 null(깨끗한 시작).
 * 알 수 없는 값은 기본값으로 폴백하며, full은 STEP4 결과 재현에 충분한지로 판단한다.
 */
export function parseShareState(params: URLSearchParams): ShareRestore | null {
  if (!SHARE_KEYS.some((k) => params.has(k))) return null

  const catRaw = params.get('cat')
  const category: VehicleCategory = (VEHICLE_CATEGORIES as string[]).includes(catRaw ?? '')
    ? (catRaw as VehicleCategory)
    : 'passenger'

  const ftRaw = params.get('ft')
  const fuelType: FuelType = (FUEL_TYPES as string[]).includes(ftRaw ?? '')
    ? (ftRaw as FuelType)
    : EMPTY_STEP1.fuelType

  const midRaw = params.get('mid')
  const selectedModelId =
    midRaw != null && Number.isFinite(Number(midRaw)) && Number(midRaw) > 0 ? Number(midRaw) : null

  const rgRaw = params.get('rg')
  const regionId =
    rgRaw != null && Number.isFinite(Number(rgRaw)) && Number(rgRaw) > 0 ? Number(rgRaw) : null

  const step1: Step1Inputs = {
    fuelType,
    efficiencyKmPerL: num(params.get('ef'), EMPTY_STEP1.efficiencyKmPerL),
    fuelPricePerL: num(params.get('fp'), DEFAULT_FUEL_PRICE[fuelType]),
    monthlyDistanceKm: num(params.get('dist'), EMPTY_STEP1.monthlyDistanceKm),
    monthlyMaintenanceManwon: num(params.get('mm'), EMPTY_STEP1.monthlyMaintenanceManwon),
    expectedResaleManwon: num(params.get('rs'), EMPTY_STEP1.expectedResaleManwon),
    willDispose: params.get('wd') === '1',
  }
  const step2: Step2Inputs = {
    category,
    selectedModelId,
    manualMsrpManwon: num(params.get('msrp'), 0),
  }
  const step3: Step3Inputs = {
    regionId,
    slowChargePct: Math.min(100, num(params.get('slow'), EMPTY_STEP3.slowChargePct)),
    evMaintenanceManwon: num(params.get('em'), EMPTY_STEP3.evMaintenanceManwon),
  }

  const full =
    selectedModelId != null &&
    regionId != null &&
    step1.efficiencyKmPerL > 0 &&
    step1.fuelPricePerL > 0 &&
    step1.monthlyDistanceKm > 0

  return { step1, step2, step3, full }
}
