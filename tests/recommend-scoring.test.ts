/**
 * EV-016 추천 점수화 단위 테스트.
 * 실행: node --experimental-strip-types --test tests/recommend-scoring.test.ts
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import type { EvModel, LocalRegion } from '../src/features/calculator/model.ts'
import {
  priceForRegion,
  recommendTop,
  usageToCategory,
  weightsFor,
  type RecommendAnswers,
} from '../src/features/recommend/model.ts'

function model(over: Partial<EvModel> & Pick<EvModel, 'id'>): EvModel {
  return {
    id: over.id,
    brand: over.brand ?? '현대',
    modelName: over.modelName ?? `모델${over.id}`,
    batteryKwh: over.batteryKwh ?? 60,
    rangeKm: over.rangeKm ?? 400,
    efficiencyWhPerKm: over.efficiencyWhPerKm ?? 160,
    basePrice: 'basePrice' in over ? over.basePrice! : 50_000_000,
    nationalSubsidy: over.nationalSubsidy ?? 6_000_000,
  }
}

const seoul: LocalRegion = { id: 1, province: '서울특별시', city: null, passengerLocalRatio: 0.3 }

const baseAnswers: RecommendAnswers = {
  regionId: 1,
  budgetWon: null,
  monthlyDistanceKm: 750,
  usage: 'commute',
  brand: null,
  priority: 'subsidy',
}

test('usageToCategory: 짐은 화물, 나머지는 승용', () => {
  assert.equal(usageToCategory('cargo'), 'freight')
  assert.equal(usageToCategory('commute'), 'passenger')
  assert.equal(usageToCategory('family'), 'passenger')
})

test('priceForRegion: 실구매가 = 출고가 − 국고 − 지자체 − 취득세감면', () => {
  const m = model({ id: 1, basePrice: 50_000_000, nationalSubsidy: 6_000_000 })
  const priced = priceForRegion(m, 'passenger', seoul, null)
  assert.ok(priced)
  // 지자체(폴백) = 국고 6,000,000 × 0.3 = 1,800,000
  assert.equal(priced!.localSubsidy, 1_800_000)
  assert.equal(priced!.totalSubsidy, 7_800_000)
  // 취득세감면 = min(50,000,000 × 0.07, 1,400,000) = 1,400,000
  // 실구매가 = 50,000,000 − 6,000,000 − 1,800,000 − 1,400,000 = 40,800,000
  assert.equal(priced!.netPrice, 40_800_000)
})

test('priceForRegion: explicit 지자체 보조금이 폴백보다 우선', () => {
  const m = model({ id: 1, basePrice: 50_000_000, nationalSubsidy: 6_000_000 })
  const priced = priceForRegion(m, 'passenger', seoul, 3_000_000)
  assert.equal(priced!.localSubsidy, 3_000_000)
})

test('priceForRegion: 출고가 없으면 null(후보 제외)', () => {
  const m = model({ id: 1, basePrice: null })
  assert.equal(priceForRegion(m, 'passenger', seoul, null), null)
})

test('weightsFor: 우선순위가 해당 축 가중을 키운다', () => {
  assert.ok(weightsFor({ ...baseAnswers, priority: 'subsidy' }).subsidy > 2)
  assert.ok(weightsFor({ ...baseAnswers, priority: 'range' }).range > 2)
  assert.ok(weightsFor({ ...baseAnswers, priority: 'value' }).price > 1)
})

test('브랜드 선택 시 그 브랜드만 추천(하드 필터)', () => {
  const cands = [
    priceForRegion(model({ id: 1, brand: '현대', nationalSubsidy: 6_500_000 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 2, brand: '기아', nationalSubsidy: 3_000_000 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 3, brand: '기아', nationalSubsidy: 2_000_000 }), 'passenger', seoul, null)!,
  ]
  // 보조금 우선이라도 브랜드 필터가 먼저 적용돼 기아만 남는다.
  const top = recommendTop(cands, { ...baseAnswers, brand: '기아', priority: 'subsidy' }, 3)
  assert.ok(top.length > 0)
  assert.ok(top.every((t) => t.model.brand === '기아'))
})

test('브랜드 무관(null)이면 전 브랜드에서 추천', () => {
  const cands = [
    priceForRegion(model({ id: 1, brand: '현대', nationalSubsidy: 6_500_000 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 2, brand: '기아', nationalSubsidy: 3_000_000 }), 'passenger', seoul, null)!,
  ]
  const top = recommendTop(cands, { ...baseAnswers, brand: null, priority: 'subsidy' }, 3)
  assert.equal(top[0].model.brand, '현대') // 보조금 큰 현대가 1위
})

test('보조금 우선: 총 보조금 큰 차가 1위', () => {
  const cands = [
    priceForRegion(model({ id: 1, nationalSubsidy: 3_000_000 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 2, nationalSubsidy: 6_500_000 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 3, nationalSubsidy: 5_000_000 }), 'passenger', seoul, null)!,
  ]
  const top = recommendTop(cands, { ...baseAnswers, priority: 'subsidy' }, 3)
  assert.equal(top[0].model.id, 2)
  assert.equal(top.length, 3)
})

test('주행거리 우선: 주행거리 긴 차가 1위', () => {
  const cands = [
    priceForRegion(model({ id: 1, rangeKm: 300 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 2, rangeKm: 520 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 3, rangeKm: 410 }), 'passenger', seoul, null)!,
  ]
  const top = recommendTop(cands, { ...baseAnswers, priority: 'range' }, 3)
  assert.equal(top[0].model.id, 2)
})

test('예산 필터: 예산 초과 후보는 제외', () => {
  const cands = [
    priceForRegion(model({ id: 1, basePrice: 40_000_000 }), 'passenger', seoul, null)!,
    priceForRegion(model({ id: 2, basePrice: 90_000_000 }), 'passenger', seoul, null)!,
  ]
  const top = recommendTop(cands, { ...baseAnswers, budgetWon: 35_000_000 }, 3)
  // id1 netPrice ≈ 40,000,000 − 6,000,000 − 1,800,000 − 1,400,000 = 30,800,000 ≤ 35,000,000 → 포함
  // id2 는 예산 초과 → 제외
  assert.deepEqual(top.map((t) => t.model.id), [1])
})

test('예산 과소: 결과 0건이면 빈 배열', () => {
  const cands = [
    priceForRegion(model({ id: 1, basePrice: 50_000_000 }), 'passenger', seoul, null)!,
  ]
  const top = recommendTop(cands, { ...baseAnswers, budgetWon: 10_000_000 }, 3)
  assert.deepEqual(top, [])
})

test('추천 이유 문장이 최소 1개 생성된다', () => {
  const cands = [priceForRegion(model({ id: 1 }), 'passenger', seoul, null)!]
  const top = recommendTop(cands, baseAnswers, 3)
  assert.ok(top[0].reasons.length >= 1)
})
