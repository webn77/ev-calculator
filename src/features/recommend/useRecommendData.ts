import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { EvModel, LocalRegion, VehicleCategory } from '../calculator/model'
import {
  priceForRegion,
  recommendTop,
  usageToCategory,
  type RecommendAnswers,
  type RegionPricedModel,
  type ScoredRecommendation,
} from './model'

/**
 * 한 지역의 차종별 지자체 보조금(local_vehicle_subsidies)을 일괄 조회한다.
 * 추천은 모든 후보를 점수화하므로 모델별 단건(useLocalAmount) 대신 지역 단위로 한 번에 받는다.
 * 반환은 ev_model_id → local_amount(원) 맵. 행이 없는 모델은 승용=국고×비율 폴백을 쓴다.
 */
export function useRegionLocalAmounts(regionId: number | null): {
  amounts: Map<number, number>
  loading: boolean
} {
  const [state, setState] = useState<{ amounts: Map<number, number>; loading: boolean }>({
    amounts: new Map(),
    loading: false,
  })

  useEffect(() => {
    if (regionId == null) {
      setState({ amounts: new Map(), loading: false })
      return
    }
    let alive = true
    setState({ amounts: new Map(), loading: true })
    supabase
      .from('local_vehicle_subsidies')
      .select('ev_model_id, local_amount')
      .eq('local_subsidy_id', regionId)
      .then(({ data, error }) => {
        if (!alive) return
        const map = new Map<number, number>()
        if (!error && data) {
          for (const row of data as { ev_model_id: number; local_amount: number | string }[]) {
            map.set(row.ev_model_id, Number(row.local_amount))
          }
        }
        setState({ amounts: map, loading: false })
      })
    return () => {
      alive = false
    }
  }, [regionId])

  return state
}

/** 모델 목록에서 브랜드 선택지(가나다순)를 뽑는다. */
export function brandsFromModels(models: EvModel[]): string[] {
  return Array.from(new Set(models.map((m) => m.brand))).sort((a, b) => a.localeCompare(b, 'ko'))
}

/**
 * 모델 목록 + 지역 + 지자체 보조금 맵으로 지역 실구매가 후보를 만든다(순수 계산).
 * 출고가 없는 모델은 제외된다(priceForRegion이 null).
 */
export function buildCandidates(
  models: EvModel[],
  category: VehicleCategory,
  region: LocalRegion | null,
  amounts: Map<number, number>,
): RegionPricedModel[] {
  if (!region) return []
  const out: RegionPricedModel[] = []
  for (const m of models) {
    const explicit = amounts.has(m.id) ? amounts.get(m.id)! : null
    const priced = priceForRegion(m, category, region, explicit)
    if (priced) out.push(priced)
  }
  return out
}

/**
 * 완성된 답변으로 추천 상위 N종을 계산한다(메모이즈).
 * 답변이 없으면 빈 배열.
 */
export function useRecommendResults(
  models: EvModel[],
  region: LocalRegion | null,
  amounts: Map<number, number>,
  answers: RecommendAnswers | null,
): ScoredRecommendation[] {
  return useMemo(() => {
    if (!answers || !region) return []
    const candidates = buildCandidates(models, usageToCategory(answers.usage), region, amounts)
    return recommendTop(candidates, answers, 3)
  }, [models, region, amounts, answers])
}
