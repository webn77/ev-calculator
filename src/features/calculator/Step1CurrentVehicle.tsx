import { useState } from 'react'
import NumberField from '../../components/NumberField'
import {
  DEFAULT_FUEL_PRICE,
  FUEL_LABELS,
  FUEL_TYPES,
  formatWon,
  iceMonthlyTotal,
  monthlyFuelCost,
  type FuelType,
  type Step1Inputs,
} from './model'

type Props = {
  value: Step1Inputs
  onChange: (next: Step1Inputs) => void
}

/**
 * STEP1 — 현재 차량 직접 입력.
 * 차종 DB 선택이 아니라 연료종류·공인연비·기름값을 직접 받아 ICE 월 총비용을 계산한다.
 */
export default function Step1CurrentVehicle({ value, onChange }: Props) {
  const set = <K extends keyof Step1Inputs>(key: K, v: Step1Inputs[K]) =>
    onChange({ ...value, [key]: v })

  // 필드 touched 추적 — 포커스를 한 번 거친 필수 필드가 비어 있으면 인라인 안내.
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const touch = (key: string) => setTouched((t) => ({ ...t, [key]: true }))
  const requiredError = (key: string, v: number, msg: string) =>
    touched[key] && v <= 0 ? msg : undefined

  // 연료 종류 변경 시 단가를 해당 종류 기본값으로 채운다(사용자가 다시 수정 가능).
  const changeFuelType = (fuelType: FuelType) =>
    onChange({ ...value, fuelType, fuelPricePerL: DEFAULT_FUEL_PRICE[fuelType] })

  const fuelCost = monthlyFuelCost(value)
  const total = iceMonthlyTotal(value)

  return (
    <div className="flex flex-col gap-5">
      {/* 연료 종류 */}
      <div>
        <span className="text-sm font-medium text-slate-700">연료 종류</span>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {FUEL_TYPES.map((ft) => {
            const active = value.fuelType === ft
            return (
              <button
                key={ft}
                type="button"
                onClick={() => changeFuelType(ft)}
                className={[
                  'rounded-xl border px-2 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400',
                ].join(' ')}
              >
                {FUEL_LABELS[ft]}
              </button>
            )
          })}
        </div>
      </div>

      <NumberField
        label="공인연비"
        value={value.efficiencyKmPerL}
        onChange={(v) => set('efficiencyKmPerL', v)}
        suffix="km/L"
        placeholder="예: 12.5"
        decimal
        required
        onBlur={() => touch('efficiencyKmPerL')}
        error={requiredError('efficiencyKmPerL', value.efficiencyKmPerL, '공인연비를 입력하세요')}
      />

      <NumberField
        label="연료 단가"
        value={value.fuelPricePerL}
        onChange={(v) => set('fuelPricePerL', v)}
        suffix="원/L"
        placeholder="예: 1700"
        required
        onBlur={() => touch('fuelPricePerL')}
        error={requiredError('fuelPricePerL', value.fuelPricePerL, '연료 단가를 입력하세요')}
        hint="기본값은 평균가입니다. 실제 주유 단가로 바꿀 수 있어요."
      />

      <NumberField
        label="월 주행거리"
        value={value.monthlyDistanceKm}
        onChange={(v) => set('monthlyDistanceKm', v)}
        suffix="km"
        placeholder="예: 1500"
        required
        onBlur={() => touch('monthlyDistanceKm')}
        error={requiredError('monthlyDistanceKm', value.monthlyDistanceKm, '월 주행거리를 입력하세요')}
        hint="한 달 평균 주행거리예요 (연간이 아니라 월 기준)"
      />

      <NumberField
        label="월 유지비"
        value={value.monthlyMaintenanceManwon}
        onChange={(v) => set('monthlyMaintenanceManwon', v)}
        suffix="만원"
        placeholder="예: 10"
        hint="자동차세·보험·정비 등을 월로 환산한 합 (선택)"
      />

      <NumberField
        label="예상 처분가"
        value={value.expectedResaleManwon}
        onChange={(v) => set('expectedResaleManwon', v)}
        suffix="만원"
        placeholder="예: 1000"
        hint="지금 차를 팔면 받을 중고 시세 (결과 화면 전환비용에 사용, 선택)"
      />

      {/* 처분/전환 예정 여부 → 전환지원금 플래그 */}
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <input
          type="checkbox"
          checked={value.willDispose}
          onChange={(e) => set('willDispose', e.target.checked)}
          className="mt-0.5 h-5 w-5 accent-brand-600"
        />
        <span className="text-sm text-slate-700">
          현재 차를 처분하고 전기차로 전환할 예정이에요
          <span className="mt-0.5 block text-xs text-slate-400">
            체크하면 전환지원금 +100만원이 보조금에 반영됩니다.
          </span>
        </span>
      </label>

      {/* 실시간 ICE 월 총비용 */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white">
        <div className="flex items-center justify-between text-sm text-slate-300">
          <span>월 연료비</span>
          <span>{formatWon(fuelCost)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-sm text-slate-300">
          <span>월 유지비</span>
          <span>{formatWon(value.monthlyMaintenanceManwon * 10_000)}</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-2.5">
          <span className="font-semibold">현재 차량 월 총비용</span>
          <span className="text-lg font-bold">{formatWon(total)}</span>
        </div>
      </div>
    </div>
  )
}
