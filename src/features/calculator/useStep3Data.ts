import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { DEFAULT_CHARGE_RATES, type ChargeRates, type LocalRegion } from './model'

type RegionRow = {
  id: number
  province: string
  city: string | null
  passenger_local_ratio: number | string
}

/** 거주지역 목록(local_subsidies)을 한 번 조회한다. */
export function useRegions(): { regions: LocalRegion[]; loading: boolean; error: string | null } {
  const [state, setState] = useState<{
    regions: LocalRegion[]
    loading: boolean
    error: string | null
  }>({ regions: [], loading: true, error: null })

  useEffect(() => {
    let alive = true
    supabase
      .from('local_subsidies')
      .select('id, province, city, passenger_local_ratio')
      .order('id', { ascending: true })
      .then(({ data, error }) => {
        if (!alive) return
        if (error) {
          setState({ regions: [], loading: false, error: error.message })
          return
        }
        const regions = (data ?? []).map((r) => {
          const row = r as RegionRow
          return {
            id: row.id,
            province: row.province,
            city: row.city,
            passengerLocalRatio: Number(row.passenger_local_ratio),
          }
        })
        setState({ regions, loading: false, error: null })
      })
    return () => {
      alive = false
    }
  }, [])

  return state
}

/** 완속/급속 충전 단가(electricity_rates). 조회 실패 시 상수 폴백. */
export function useChargeRates(): ChargeRates {
  const [rates, setRates] = useState<ChargeRates>(DEFAULT_CHARGE_RATES)

  useEffect(() => {
    let alive = true
    supabase
      .from('electricity_rates')
      .select('charger_speed, rate_per_kwh')
      .then(({ data, error }) => {
        if (!alive || error || !data) return
        const next = { ...DEFAULT_CHARGE_RATES }
        for (const row of data as { charger_speed: string; rate_per_kwh: number | string }[]) {
          if (row.charger_speed === 'slow') next.slow = Number(row.rate_per_kwh)
          if (row.charger_speed === 'rapid') next.rapid = Number(row.rate_per_kwh)
        }
        setRates(next)
      })
    return () => {
      alive = false
    }
  }, [])

  return rates
}

/**
 * 선택한 지역 + 모델의 explicit 지자체 보조금(local_vehicle_subsidies)을 조회한다.
 * 행이 없으면 null(→ 승용은 국고×비율 폴백, 모델에서 계산).
 */
export function useLocalAmount(
  regionId: number | null,
  modelId: number | null,
): { amount: number | null; loading: boolean } {
  const [state, setState] = useState<{ amount: number | null; loading: boolean }>({
    amount: null,
    loading: false,
  })

  useEffect(() => {
    if (regionId == null || modelId == null) {
      setState({ amount: null, loading: false })
      return
    }
    let alive = true
    setState({ amount: null, loading: true })
    supabase
      .from('local_vehicle_subsidies')
      .select('local_amount')
      .eq('local_subsidy_id', regionId)
      .eq('ev_model_id', modelId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return
        if (error || !data) {
          setState({ amount: null, loading: false })
          return
        }
        setState({ amount: Number((data as { local_amount: number }).local_amount), loading: false })
      })
    return () => {
      alive = false
    }
  }, [regionId, modelId])

  return state
}
