import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { ChargingType, ElectricityRate } from './model'

type ChargingTypeRow = { id: number; type_name: string; description: string | null }

/** 충전 타입 목록(charging_types)을 한 번 조회한다. (EV-008) */
export function useChargingTypes() {
  const [types, setTypes] = useState<ChargingType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    supabase
      .from('charging_types')
      .select('id, type_name, description')
      .order('id')
      .then(({ data, error }) => {
        if (!alive) return
        if (error) {
          setError(error.message)
        } else if (data) {
          setTypes(
            (data as ChargingTypeRow[]).map((r) => ({
              id: r.id,
              typeName: r.type_name,
              description: r.description ?? '',
            })),
          )
        }
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  return { types, loading, error }
}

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
