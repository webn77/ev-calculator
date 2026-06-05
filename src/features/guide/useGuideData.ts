import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { ElectricityRate } from './model'

type RateRow = { id: number; charger_speed: string; rate_per_kwh: number | string; provider: string | null }

/** 충전 요금 목록(electricity_rates)을 한 번 조회한다. (EV-009) */
export function useElectricityRates() {
  const [rates, setRates] = useState<ElectricityRate[]>([])
  const [provider, setProvider] = useState<string>('환경부')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    supabase
      .from('electricity_rates')
      .select('id, charger_speed, rate_per_kwh, provider')
      .order('id')
      .then(({ data, error }) => {
        if (!alive) return
        if (error) {
          setError(error.message)
        } else if (data) {
          const rows = data as RateRow[]
          setRates(
            rows.map((r) => ({
              id: r.id,
              chargeType: r.charger_speed,
              pricePerKwh: Number(r.rate_per_kwh),
            })),
          )
          if (rows[0]?.provider) setProvider(rows[0].provider)
        }
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  return { rates, provider, loading, error }
}
