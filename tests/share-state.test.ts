/**
 * EV-015 공유 상태 직렬화 단위 테스트.
 * 실행: npm run test:unit
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import type { Step1Inputs, Step2Inputs, Step3Inputs } from '../src/features/calculator/model.ts'
import { encodeShareState, parseShareState } from '../src/features/calculator/shareState.ts'

const step1: Step1Inputs = {
  fuelType: 'diesel',
  efficiencyKmPerL: 12.5,
  fuelPricePerL: 1550,
  monthlyDistanceKm: 1500,
  monthlyMaintenanceManwon: 10,
  expectedResaleManwon: 1000,
  willDispose: true,
}
const step2: Step2Inputs = { category: 'passenger', selectedModelId: 2, manualMsrpManwon: 0 }
const step3: Step3Inputs = { regionId: 1, slowChargePct: 80, evMaintenanceManwon: 6 }

test('encode → parse 라운드트립: 값이 보존된다', () => {
  const qs = encodeShareState(step1, step2, step3)
  const r = parseShareState(new URLSearchParams(qs))
  assert.ok(r)
  assert.deepEqual(r!.step1, step1)
  assert.deepEqual(r!.step2, step2)
  assert.deepEqual(r!.step3, step3)
  assert.equal(r!.full, true)
})

test('관련 파라미터 없으면 null(깨끗한 시작)', () => {
  assert.equal(parseShareState(new URLSearchParams('')), null)
  assert.equal(parseShareState(new URLSearchParams('foo=bar')), null)
})

test('오염된 값은 기본값으로 폴백하고 앱이 깨지지 않는다', () => {
  const r = parseShareState(new URLSearchParams('cat=spaceship&ft=plasma&ef=-5&dist=abc&mid=0&rg=xyz'))
  assert.ok(r)
  assert.equal(r!.step2.category, 'passenger') // 잘못된 차종 → 기본
  assert.equal(r!.step1.fuelType, 'gasoline') // 잘못된 연료 → 기본
  assert.equal(r!.step1.efficiencyKmPerL, 0) // 음수 → 기본(0)
  assert.equal(r!.step1.monthlyDistanceKm, 0) // NaN → 기본(0)
  assert.equal(r!.step2.selectedModelId, null) // mid=0 → null
  assert.equal(r!.step3.regionId, null) // 비숫자 → null
  assert.equal(r!.full, false) // 결과 재현 불가
})

test('모델만 있고 지역 없으면 full=false (프리셀렉트용)', () => {
  const r = parseShareState(new URLSearchParams('cat=passenger&mid=5'))
  assert.ok(r)
  assert.equal(r!.step2.selectedModelId, 5)
  assert.equal(r!.full, false)
})

test('slowChargePct는 100을 넘지 않는다', () => {
  const r = parseShareState(new URLSearchParams('mid=2&rg=1&ef=10&fp=1700&dist=1000&slow=999'))
  assert.ok(r)
  assert.equal(r!.step3.slowChargePct, 100)
})
