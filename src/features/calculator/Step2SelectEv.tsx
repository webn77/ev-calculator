import { useEffect, useMemo, useState } from 'react'
import NumberField from '../../components/NumberField'
import { useEvModels } from './useEvModels'
import {
  effectiveMsrpWon,
  formatWon,
  needsManualMsrp,
  subsidyBracket,
  SUBSIDY_BRACKET_LABEL,
  VEHICLE_CATEGORIES,
  VEHICLE_CATEGORY_LABELS,
  type EvModel,
  type Step2Inputs,
  type VehicleCategory,
} from './model'

type Props = {
  value: Step2Inputs
  onChange: (next: Step2Inputs) => void
  /** 선택된 모델을 부모(CalculatorPage)에 알려 검증/누적에 쓰게 한다. */
  onModelResolved: (model: EvModel | null) => void
}

/**
 * STEP2 — 희망 EV를 차종(승용/화물/승합) → 브랜드 → 모델 순으로 선택한다.
 * 모델 선택 시 DB 스펙·국고보조금을 표시하며, 국고보조금은 DB 확정값을 그대로 보여준다(재계산 없음).
 * 출고가는 DB에 있으면 자동, 없으면 직접입력(국고보조금에는 영향 없음).
 * 출고가 구간 배지(전액/50%/미지급)는 승용 보조금 규칙이므로 승용에서만 표시한다.
 */
export default function Step2SelectEv({ value, onChange, onModelResolved }: Props) {
  const { models, loading, error } = useEvModels(value.category)

  // 브랜드 목록(중복 제거, 등장 순서 유지) + 현재 선택 모델.
  const brands = useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = []
    for (const m of models) {
      if (!seen.has(m.brand)) {
        seen.add(m.brand)
        list.push(m.brand)
      }
    }
    return list
  }, [models])

  const selected = useMemo(
    () => models.find((m) => m.id === value.selectedModelId) ?? null,
    [models, value.selectedModelId],
  )

  // 브랜드는 선택된 모델에서 역산되지만, 모델 미선택 상태에서도 유지돼야 하므로 로컬 상태로 관리한다.
  const [activeBrand, setActiveBrand] = useState<string>(selected?.brand ?? '')
  // 모델 셀렉트 touched — 브랜드 선택 후 모델 미선택이면 인라인 안내.
  const [modelTouched, setModelTouched] = useState(false)

  // 외부에서 모델이 복원되면(스텝 왕복·추천 프리셀렉트) 브랜드를 동기화하고
  // 부모에 모델을 알려 검증·이후 STEP 계산에 쓰이게 한다.
  useEffect(() => {
    if (!selected) return
    if (selected.brand !== activeBrand) setActiveBrand(selected.brand)
    onModelResolved(selected)
  }, [selected, activeBrand, onModelResolved])

  const changeCategory = (category: VehicleCategory) => {
    if (category === value.category) return
    // 차종 변경 시 브랜드·모델 선택 모두 초기화(목록이 바뀌므로).
    setActiveBrand('')
    onChange({ category, selectedModelId: null, manualMsrpManwon: 0 })
    onModelResolved(null)
  }

  const changeBrand = (brand: string) => {
    setActiveBrand(brand)
    // 브랜드 변경 시 모델 선택 초기화.
    onChange({ ...value, selectedModelId: null, manualMsrpManwon: 0 })
    onModelResolved(null)
  }

  const changeModel = (idStr: string) => {
    const id = idStr ? Number(idStr) : null
    const model = id == null ? null : models.find((m) => m.id === id) ?? null
    onChange({ ...value, selectedModelId: id, manualMsrpManwon: 0 })
    onModelResolved(model)
  }

  const visibleBrandModels = activeBrand
    ? models.filter((m) => m.brand === activeBrand)
    : []

  return (
    <div className="flex flex-col gap-5">
      {/* 0단계: 차종 (승용/화물/승합) */}
      <div>
        <span className="text-sm font-medium text-slate-700">차종</span>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {VEHICLE_CATEGORIES.map((c) => {
            const active = value.category === c
            return (
              <button
                key={c}
                type="button"
                onClick={() => changeCategory(c)}
                className={[
                  'rounded-xl border px-2 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400',
                ].join(' ')}
              >
                {VEHICLE_CATEGORY_LABELS[c]}
              </button>
            )
          })}
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="text-sm font-medium text-red-600">차종 정보를 불러오지 못했어요.</p>
          <p className="mt-1 text-xs text-red-400">{error}</p>
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          차종 정보를 불러오는 중…
        </div>
      ) : brands.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-600">
            {VEHICLE_CATEGORY_LABELS[value.category]} 차종 데이터가 아직 준비 중이에요.
          </p>
          <p className="mt-1 text-xs text-slate-400">다른 차종을 선택해 주세요.</p>
        </div>
      ) : (
        <>
          {/* 1단계: 브랜드 */}
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              브랜드<span className="ml-0.5 text-rose-500">*</span>
            </span>
            <select
              value={activeBrand}
              onChange={(e) => changeBrand(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="">브랜드를 선택하세요</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>

          {/* 2단계: 모델 */}
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              모델<span className="ml-0.5 text-rose-500">*</span>
            </span>
            <select
              value={value.selectedModelId ?? ''}
              onChange={(e) => changeModel(e.target.value)}
              onBlur={() => setModelTouched(true)}
              disabled={!activeBrand}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">
                {activeBrand ? '모델을 선택하세요' : '브랜드를 먼저 선택하세요'}
              </option>
              {visibleBrandModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.modelName}
                </option>
              ))}
            </select>
            {activeBrand && modelTouched && value.selectedModelId == null && (
              <span className="mt-1 block text-xs text-rose-500">
                모델을 선택해야 다음으로 넘어갈 수 있어요.
              </span>
            )}
          </label>

          {/* 선택 결과: DB 스펙 + 국고보조금 + 출고가 */}
          {selected && (
            <SelectedEvCard
              value={value}
              onChange={onChange}
              model={selected}
              category={value.category}
            />
          )}
        </>
      )}
    </div>
  )
}

function SelectedEvCard({
  value,
  onChange,
  model,
  category,
}: {
  value: Step2Inputs
  onChange: (next: Step2Inputs) => void
  model: EvModel
  category: VehicleCategory
}) {
  const manualNeeded = needsManualMsrp(model)
  const msrp = effectiveMsrpWon(model, value)
  const bracket = subsidyBracket(msrp)
  const bracketStyle: Record<typeof bracket, string> = {
    full: 'bg-brand-50 text-brand-700',
    half: 'bg-amber-50 text-amber-700',
    none: 'bg-slate-100 text-slate-500',
  }
  // 출고가 구간 배지는 승용 보조금 규칙이므로 승용에서만 표시.
  const showBracket = category === 'passenger'

  return (
    <div className="flex flex-col gap-4">
      {/* DB 스펙 */}
      <div className="grid grid-cols-3 gap-2">
        <Spec label="배터리" value={model.batteryKwh != null ? `${model.batteryKwh} kWh` : '-'} />
        <Spec label="1회 주행" value={model.rangeKm != null ? `${model.rangeKm} km` : '-'} />
        <Spec
          label="전비"
          value={model.efficiencyWhPerKm != null ? `${model.efficiencyWhPerKm} Wh/km` : '-'}
        />
      </div>

      {/* 출고가: DB 자동 or 직접입력 */}
      {manualNeeded ? (
        <NumberField
          label="출고가 (직접 입력)"
          value={value.manualMsrpManwon}
          onChange={(v) => onChange({ ...value, manualMsrpManwon: v })}
          suffix="만원"
          placeholder="예: 5200"
          required
          hint="이 차종은 출고가 정보가 없어 직접 입력해요. 실구매가 계산에만 쓰입니다(보조금에는 영향 없음)."
        />
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="text-sm text-slate-500">출고가</span>
          <span className="text-sm font-semibold text-slate-900">{formatWon(msrp)}</span>
        </div>
      )}

      {/* 국고보조금: DB 확정값 표시 전용 */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">국고보조금</span>
          {showBracket && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${bracketStyle[bracket]}`}>
              {SUBSIDY_BRACKET_LABEL[bracket]}
            </span>
          )}
        </div>
        <div className="mt-1 text-2xl font-bold">{formatWon(model.nationalSubsidy)}</div>
        <p className="mt-2 text-xs text-slate-400">
          차종별 확정 금액입니다.
          {showBracket && ' 출고가 구간 배지는 참고용이며 보조금 표시값을 바꾸지 않아요.'}
          {' '}지자체 보조금은 다음 단계에서 더해집니다.
        </p>
      </div>
    </div>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-800">{value}</div>
    </div>
  )
}
