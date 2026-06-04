import { useEffect, useMemo } from 'react'
import NumberField from '../../components/NumberField'
import { useChargeRates, useLocalAmount, useRegions } from './useStep3Data'
import {
  acquisitionTaxBenefit,
  estimateEvMaintenanceManwon,
  EV_MAINTENANCE_SAVING_PCT,
  evMonthlyChargeCost,
  evMonthlyTotal,
  formatWon,
  localSubsidyWon,
  netPurchaseWon,
  regionLabel,
  SCRAP_INCENTIVE,
  VEHICLE_CATEGORY_LABELS,
  weightedKwhRate,
  type EvModel,
  type Step3Inputs,
  type VehicleCategory,
} from './model'

type Props = {
  value: Step3Inputs
  onChange: (next: Step3Inputs) => void
  category: VehicleCategory
  model: EvModel
  msrpWon: number
  monthlyDistanceKm: number
  willDispose: boolean
  /** STEP1 현재차 월 총비용(원) — STEP3에서 즉시 비교용. */
  iceMonthlyWon: number
  /** 현재차 연료 라벨(휘발유 등). */
  iceFuelLabel: string
  /** 현재차 월 유지비(만원) — EV 유지비 자동추정 기준. */
  iceMaintenanceManwon: number
}

/**
 * STEP3 — 거주지역(지자체 보조금→실구매가) + 충전환경(완속/급속 비율) + EV 월 유지비.
 * 실구매가·EV 월 총비용을 실시간으로 보여준다.
 */
export default function Step3SubsidyCharge({
  value,
  onChange,
  category,
  model,
  msrpWon,
  monthlyDistanceKm,
  willDispose,
  iceMonthlyWon,
  iceFuelLabel,
  iceMaintenanceManwon,
}: Props) {
  const { regions, loading, error } = useRegions()
  const rates = useChargeRates()
  const { amount: explicitAmount } = useLocalAmount(value.regionId, model.id)

  // STEP3 진입 시 EV 유지비를 현재차 유지비 기반으로 자동 추정(미입력 상태일 때만).
  // 사용자가 값을 넣으면 그대로 유지된다.
  useEffect(() => {
    if (value.evMaintenanceManwon === 0 && iceMaintenanceManwon > 0) {
      onChange({ ...value, evMaintenanceManwon: estimateEvMaintenanceManwon(iceMaintenanceManwon) })
    }
    // 마운트 시 1회만 추정(이후 사용자 수정 보존).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const region = useMemo(
    () => regions.find((r) => r.id === value.regionId) ?? null,
    [regions, value.regionId],
  )

  const localSubsidy = localSubsidyWon(category, model.nationalSubsidy, region, explicitAmount)
  const net = netPurchaseWon({
    msrpWon,
    nationalSubsidy: model.nationalSubsidy,
    localSubsidy,
    willDispose,
  })
  const acqBenefit = acquisitionTaxBenefit(msrpWon)

  const chargeCost = evMonthlyChargeCost({
    monthlyDistanceKm,
    efficiencyWhPerKm: model.efficiencyWhPerKm,
    slowChargePct: value.slowChargePct,
    rates,
  })
  const evTotal = evMonthlyTotal(chargeCost, value.evMaintenanceManwon)
  const weightedRate = weightedKwhRate(value.slowChargePct, rates)
  const monthlySaving = iceMonthlyWon - evTotal

  return (
    <div className="flex flex-col gap-5">
      {/* 선택한 차량 요약 */}
      <div className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3">
        <span className="text-2xl" aria-hidden>
          🚙
        </span>
        <div className="min-w-0">
          <div className="text-xs font-medium text-brand-600">
            선택한 차량 · {VEHICLE_CATEGORY_LABELS[category]}
          </div>
          <div className="truncate text-sm font-semibold text-slate-900">
            {model.brand} {model.modelName}
          </div>
        </div>
      </div>

      {/* 거주 지역 */}
      <label className="block">
        <span className="text-sm font-medium text-slate-700">
          거주 지역<span className="ml-0.5 text-rose-500">*</span>
        </span>
        <select
          value={value.regionId ?? ''}
          onChange={(e) =>
            onChange({ ...value, regionId: e.target.value ? Number(e.target.value) : null })
          }
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        >
          <option value="">{loading ? '지역 불러오는 중…' : '지역을 선택하세요'}</option>
          {regions.map((r) => (
            <option key={r.id} value={r.id}>
              {regionLabel(r)}
            </option>
          ))}
        </select>
        {error && <span className="mt-1 block text-xs text-red-500">지역 조회 실패: {error}</span>}
      </label>

      {/* 실구매가 분해 */}
      {region && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Row label="출고가" value={formatWon(msrpWon)} />
          <Row label="국고보조금" value={`− ${formatWon(model.nationalSubsidy)}`} muted />
          <Row
            label={`지자체보조금${explicitAmount == null && category === 'passenger' ? ` (국고×${region.passengerLocalRatio})` : ''}`}
            value={`− ${formatWon(localSubsidy)}`}
            muted
          />
          {willDispose && (
            <Row label="전환지원금" value={`− ${formatWon(SCRAP_INCENTIVE)}`} muted />
          )}
          <Row label="취득세 감면 (최대 140만)" value={`− ${formatWon(acqBenefit)}`} muted />
          <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2.5">
            <span className="font-semibold text-slate-800">실구매가</span>
            <span className="text-lg font-bold text-brand-700">{formatWon(net)}</span>
          </div>
        </div>
      )}

      {/* 충전 환경 */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">충전 환경</span>
          <span className="text-xs text-slate-500">
            완속 {value.slowChargePct}% · 급속 {100 - value.slowChargePct}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={value.slowChargePct}
          onChange={(e) => onChange({ ...value, slowChargePct: Number(e.target.value) })}
          className="mt-2 w-full accent-brand-600"
        />
        <div className="mt-1 flex justify-between text-xs text-slate-400">
          <span>급속 {rates.rapid}원</span>
          <span>가중 {Math.round(weightedRate)}원/kWh</span>
          <span>완속 {rates.slow}원</span>
        </div>
      </div>

      {/* EV 월 유지비 */}
      <NumberField
        label="EV 월 유지비"
        value={value.evMaintenanceManwon}
        onChange={(v) => onChange({ ...value, evMaintenanceManwon: v })}
        suffix="만원"
        hint={
          iceMaintenanceManwon > 0
            ? `현재차 유지비의 약 ${100 - EV_MAINTENANCE_SAVING_PCT}%로 자동 추정했어요 (전기차는 정비·세금이 낮아 보통 ${EV_MAINTENANCE_SAVING_PCT}%↓). 다르면 직접 수정하세요.`
            : 'STEP1에 현재차 유지비를 넣으면 전기차 유지비를 자동 추정해요. 직접 입력도 가능합니다.'
        }
      />

      {/* EV 월 총비용 */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white">
        <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2 text-xs text-slate-400">
          <span>월 주행 {monthlyDistanceKm.toLocaleString('ko-KR')}km 기준</span>
          <span>가중 {Math.round(weightedRate)}원/kWh</span>
        </div>
        <div className="flex items-center justify-between text-sm text-slate-300">
          <span>월 충전비</span>
          <span>{formatWon(chargeCost)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-sm text-slate-300">
          <span>EV 월 유지비</span>
          <span>{formatWon(value.evMaintenanceManwon * 10_000)}</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-2.5">
          <span className="font-semibold">전기차 월 총비용</span>
          <span className="text-lg font-bold">{formatWon(evTotal)}</span>
        </div>

        {/* 현재차 대비 즉시 비교 */}
        <div className="mt-3 rounded-xl bg-white/10 p-3">
          <div className="flex items-center justify-between text-sm text-slate-300">
            <span>현재차({iceFuelLabel}) 월비용</span>
            <span>{formatWon(iceMonthlyWon)}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-sm font-semibold">
              {monthlySaving >= 0 ? '월 절감액' : '월 추가비용'}
            </span>
            <span
              className={`text-base font-bold ${monthlySaving >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}
            >
              {monthlySaving >= 0 ? '▼ ' : '▲ '}
              {formatWon(Math.abs(monthlySaving))}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between py-0.5 text-sm">
      <span className={muted ? 'text-slate-500' : 'text-slate-700'}>{label}</span>
      <span className={muted ? 'text-slate-500' : 'font-medium text-slate-900'}>{value}</span>
    </div>
  )
}
