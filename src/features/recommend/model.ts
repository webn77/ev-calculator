/**
 * 대화형 전기차 추천 도메인 모델 — 질문 정의 + 지역 실구매가 + 점수화 (EV-016).
 *
 * 겉은 챗봇이지만 속은 정해진 질문 시퀀스의 룰 기반 점수화다.
 * LLM·외부 API·키 0 — 계산기(EV-005/006)의 도메인 로직과 DB만으로 동작한다.
 * 이 파일의 점수화 함수는 모두 순수 함수라 외부 의존 없이 단위 테스트가 가능하다.
 */

import {
  acquisitionTaxBenefit,
  localSubsidyWon,
  netPurchaseWon,
  type EvModel,
  type LocalRegion,
  type VehicleCategory,
} from '../calculator/model'

// ───────────────────────── 질문 시퀀스 정의 ─────────────────────────

/** 대화 질문 식별자. region·brand는 데이터에서 동적으로 선택지를 채운다. */
export type QuestionId = 'region' | 'budget' | 'distance' | 'usage' | 'brand' | 'priority'

export const QUESTION_ORDER: QuestionId[] = [
  'region',
  'budget',
  'distance',
  'usage',
  'brand',
  'priority',
]

/** 봇이 던지는 질문 문구(말풍선). */
export const QUESTION_PROMPTS: Record<QuestionId, string> = {
  region: '어디에 사세요? 지역마다 받을 수 있는 보조금이 달라요.',
  budget: '예산은 어느 정도 생각하세요?',
  distance: '한 달에 보통 얼마나 주행하세요?',
  usage: '주로 어떻게 쓰실 건가요?',
  brand: '선호하는 브랜드가 있으세요?',
  priority: '가장 중요한 건 무엇인가요?',
}

export type UsageType = 'commute' | 'family' | 'cargo'
export type PriorityType = 'subsidy' | 'value' | 'range'

export type Choice<T> = { label: string; value: T }

/** 예산 상한(원). null = 예산 무관. */
export const BUDGET_OPTIONS: Choice<number | null>[] = [
  { label: '3천만원 이하', value: 30_000_000 },
  { label: '3~5천만원', value: 50_000_000 },
  { label: '5~7천만원', value: 70_000_000 },
  { label: '예산 무관', value: null },
]

/** 대표 월 주행거리(km). */
export const DISTANCE_OPTIONS: Choice<number>[] = [
  { label: '월 500km 이하', value: 400 },
  { label: '월 500~1,000km', value: 750 },
  { label: '월 1,000~1,500km', value: 1250 },
  { label: '월 1,500km 이상', value: 1800 },
]

export const USAGE_OPTIONS: Choice<UsageType>[] = [
  { label: '출퇴근·시내 위주', value: 'commute' },
  { label: '가족·장거리', value: 'family' },
  { label: '짐·화물 운반', value: 'cargo' },
]

export const PRIORITY_OPTIONS: Choice<PriorityType>[] = [
  { label: '보조금 최대', value: 'subsidy' },
  { label: '가성비(실구매가)', value: 'value' },
  { label: '주행거리', value: 'range' },
]

/** 용도 → DB 차종. 짐·화물은 화물차, 그 외는 승용. */
export function usageToCategory(usage: UsageType): VehicleCategory {
  return usage === 'cargo' ? 'freight' : 'passenger'
}

/** 사용자가 누적해온 답변. 모든 질문에 답하면 추천을 계산한다. */
export type RecommendAnswers = {
  regionId: number
  /** 예산 상한(원). null = 무관. */
  budgetWon: number | null
  monthlyDistanceKm: number
  usage: UsageType
  /** 선호 브랜드. null = 무관. */
  brand: string | null
  priority: PriorityType
}

// ───────────────────────── 지역 실구매가 ─────────────────────────

/** 지역 보조금이 반영된 후보 1종(실구매가 계산 완료). */
export type RegionPricedModel = {
  model: EvModel
  /** 출고가(원, 원가). */
  basePrice: number
  /** 해당 지역 지자체 보조금(원). */
  localSubsidy: number
  /** 취득세 감면(원). */
  acqTaxBenefit: number
  /** 국고 + 지자체 보조금 합(원). */
  totalSubsidy: number
  /** 보조금 + 세제감면 총 할인액(원) = 출고가 − 실구매가. */
  totalDiscount: number
  /** 지역 실구매가(원, 최대 할인가) = 출고가 − 국고 − 지자체 − 취득세감면. */
  netPrice: number
}

/**
 * 모델 한 종을 거주지역 기준 실구매가로 환산한다.
 * - explicit 지자체 보조금(local_vehicle_subsidies)이 있으면 그 값, 없으면 승용=국고×지역비율 폴백.
 * - 출고가(basePrice)가 없으면 실구매가를 산정할 수 없어 null을 반환한다(추천 후보에서 제외).
 * - 전환지원금(SCRAP_INCENTIVE)은 현재차 처분 여부에 의존하므로 추천 단계에서는 제외한다.
 */
export function priceForRegion(
  model: EvModel,
  category: VehicleCategory,
  region: LocalRegion,
  explicitLocalAmount: number | null,
): RegionPricedModel | null {
  if (model.basePrice == null || model.basePrice <= 0) return null
  const localSubsidy = localSubsidyWon(category, model.nationalSubsidy, region, explicitLocalAmount)
  const acqTaxBenefit = acquisitionTaxBenefit(model.basePrice)
  const netPrice = netPurchaseWon({
    msrpWon: model.basePrice,
    nationalSubsidy: model.nationalSubsidy,
    localSubsidy,
    willDispose: false,
  })
  return {
    model,
    basePrice: model.basePrice,
    localSubsidy,
    acqTaxBenefit,
    totalSubsidy: model.nationalSubsidy + localSubsidy,
    totalDiscount: model.basePrice - netPrice,
    netPrice,
  }
}

// ───────────────────────── 점수화 ─────────────────────────

/** 값 배열을 0~1로 min-max 정규화. 모두 같으면 0.5. */
function normalize(values: number[]): number[] {
  const min = Math.min(...values)
  const max = Math.max(...values)
  if (max === min) return values.map(() => 0.5)
  return values.map((v) => (v - min) / (max - min))
}

/** 점수 축별 가중치. */
type Weights = {
  budget: number
  price: number
  range: number
  eff: number
  subsidy: number
}

/**
 * 답변에 따라 점수 축 가중치를 정한다.
 * - 우선순위(보조금/가성비/주행거리)가 가장 큰 가중을 받는다.
 * - 용도가 보조 가중(가족·장거리→주행거리, 출퇴근→전비)을 더한다.
 * (선호 브랜드는 가중이 아니라 후보 필터로 적용한다 — recommendTop 참고.)
 */
export function weightsFor(answers: RecommendAnswers): Weights {
  const w: Weights = { budget: 1, price: 1, range: 1, eff: 1, subsidy: 1 }

  if (answers.priority === 'subsidy') w.subsidy += 2.5
  if (answers.priority === 'value') {
    w.price += 1.5
    w.eff += 1
  }
  if (answers.priority === 'range') w.range += 2.5

  if (answers.usage === 'family') w.range += 1
  if (answers.usage === 'cargo') w.range += 0.5
  if (answers.usage === 'commute') w.eff += 1

  return w
}

export type ScoredRecommendation = RegionPricedModel & {
  score: number
  reasons: string[]
}

/** 만원 단위 반올림 라벨("1,234만원"). */
function manwonLabel(won: number): string {
  return `${Math.round(won / 10_000).toLocaleString('ko-KR')}만원`
}

/**
 * 후보들을 답변 기준으로 점수화해 상위 N종을 정렬해 반환한다(순수 함수).
 *
 * 절차:
 * 1. 선호 브랜드를 고르면 그 브랜드만 남긴다(하드 필터).
 * 2. 예산이 있으면 실구매가 > 예산인 후보를 제외(예산 내 추천). 0건이면 빈 배열.
 * 3. 후보 집합 안에서 실구매가·주행거리·전비·보조금을 0~1로 정규화.
 * 4. 축별 점수에 가중치를 곱해 합산 → 점수.
 * 5. 점수 내림차순으로 상위 N종 + 추천 이유 문장.
 */
export function recommendTop(
  candidates: RegionPricedModel[],
  answers: RecommendAnswers,
  n = 3,
): ScoredRecommendation[] {
  const byBrand =
    answers.brand == null
      ? candidates
      : candidates.filter((c) => c.model.brand === answers.brand)
  const pool =
    answers.budgetWon == null
      ? byBrand
      : byBrand.filter((c) => c.netPrice <= answers.budgetWon!)
  if (pool.length === 0) return []

  const w = weightsFor(answers)

  // 후보 집합 내 정규화 (전비·주행거리 결측은 중립값으로).
  const ranges = pool.map((c) => c.model.rangeKm ?? 0)
  const effs = pool.map((c) =>
    c.model.efficiencyWhPerKm && c.model.efficiencyWhPerKm > 0
      ? 1 / c.model.efficiencyWhPerKm
      : 0,
  )
  const subsidies = pool.map((c) => c.totalSubsidy)
  const prices = pool.map((c) => c.netPrice)

  const rangeN = normalize(ranges)
  const effN = normalize(effs)
  const subsidyN = normalize(subsidies)
  const priceN = normalize(prices) // 낮을수록 좋음 → 1 - priceN 사용

  const scored: ScoredRecommendation[] = pool.map((c, i) => {
    const budgetScore =
      answers.budgetWon == null
        ? 1
        : c.netPrice <= answers.budgetWon
          ? 1
          : Math.max(0, 1 - (c.netPrice - answers.budgetWon) / answers.budgetWon)
    const priceScore = 1 - priceN[i]

    const score =
      w.budget * budgetScore +
      w.price * priceScore +
      w.range * rangeN[i] +
      w.eff * effN[i] +
      w.subsidy * subsidyN[i]

    const brandMatched = answers.brand != null && c.model.brand === answers.brand
    return { ...c, score, reasons: buildReasons(c, answers, brandMatched) }
  })

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, n)
}

/** 추천 이유 문장 — 우선순위 + 대표 스펙 기반. */
function buildReasons(
  c: RegionPricedModel,
  answers: RecommendAnswers,
  brandMatched: boolean,
): string[] {
  const reasons: string[] = []

  if (answers.priority === 'subsidy') {
    reasons.push(`이 지역 보조금이 커요 (총 ${manwonLabel(c.totalSubsidy)} 지원)`)
  } else if (answers.priority === 'value') {
    reasons.push(`예산 안에서 실구매가가 합리적이에요 (${manwonLabel(c.netPrice)})`)
  } else if (answers.priority === 'range') {
    if (c.model.rangeKm) reasons.push(`주행거리가 길어요 (1회 충전 ${c.model.rangeKm}km)`)
  }

  if (answers.usage === 'family' && c.model.rangeKm) {
    reasons.push(`장거리·가족용으로 넉넉한 주행거리 (${c.model.rangeKm}km)`)
  } else if (answers.usage === 'commute' && c.model.efficiencyWhPerKm) {
    reasons.push(`전비가 좋아 충전비가 적게 들어요 (${c.model.efficiencyWhPerKm}Wh/km)`)
  }

  if (brandMatched) reasons.push(`선호하신 ${c.model.brand} 브랜드예요`)

  // 최소 한 문장은 보장.
  if (reasons.length === 0) {
    reasons.push(`실구매가 ${manwonLabel(c.netPrice)}, 보조금 ${manwonLabel(c.totalSubsidy)}`)
  }
  return reasons
}
