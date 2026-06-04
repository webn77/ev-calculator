import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { EvModel, VehicleCategory } from './model'

type State = {
  models: EvModel[]
  loading: boolean
  error: string | null
}

/** DB 행(snake_case) → 앱 EvModel(camelCase) 변환. */
type EvModelRow = {
  id: number
  brand: string
  model_name: string
  battery_kwh: number | string | null
  range_km: number | null
  efficiency_wh_per_km: number | string | null
  base_price: number | null
  national_subsidy: number
}

function toEvModel(row: EvModelRow): EvModel {
  return {
    id: row.id,
    brand: row.brand,
    modelName: row.model_name,
    batteryKwh: row.battery_kwh == null ? null : Number(row.battery_kwh),
    rangeKm: row.range_km,
    efficiencyWhPerKm:
      row.efficiency_wh_per_km == null ? null : Number(row.efficiency_wh_per_km),
    basePrice: row.base_price,
    nationalSubsidy: row.national_subsidy,
  }
}

/**
 * 선택한 차종(승용/화물/승합)의 EV 모델을 Supabase에서 조회한다.
 * 차종이 바뀌면 다시 조회한다. anon 읽기전용 RLS 경로로 동작하며,
 * 로딩/에러 상태를 명시해 조회 실패가 화면에 드러나게 한다.
 */
export function useEvModels(category: VehicleCategory): State {
  const [state, setState] = useState<State>({
    models: [],
    loading: true,
    error: null,
  })

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))

    supabase
      .from('ev_models')
      .select(
        'id, brand, model_name, battery_kwh, range_km, efficiency_wh_per_km, base_price, national_subsidy',
      )
      .eq('vehicle_category', category)
      .order('brand', { ascending: true })
      .order('model_name', { ascending: true })
      .then(({ data, error }) => {
        if (!alive) return
        if (error) {
          setState({ models: [], loading: false, error: error.message })
          return
        }
        setState({
          models: (data ?? []).map((r) => toEvModel(r as EvModelRow)),
          loading: false,
          error: null,
        })
      })

    return () => {
      alive = false
    }
  }, [category])

  return state
}
