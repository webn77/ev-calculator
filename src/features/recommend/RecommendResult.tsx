import { Link } from 'react-router-dom'
import { formatWon, type VehicleCategory } from '../calculator/model'
import type { ScoredRecommendation } from './model'

/** 원 → "○○○만원" 짧은 라벨. */
function manwon(won: number): string {
  return `${Math.round(won / 10_000).toLocaleString('ko-KR')}만원`
}

type Props = {
  results: ScoredRecommendation[]
  category: VehicleCategory
  regionLabel: string
  onRestart: () => void
}

/**
 * 추천 결과 — 상위 3종 카드(EV-016).
 * 모델·핵심 스펙·지역 보조금·실구매가 + 추천 이유 + [이 차로 계산하기](계산기 프리셀렉트).
 * 조건에 맞는 차가 없으면 빈 상태 안내.
 */
export default function RecommendResult({ results, category, regionLabel, onRestart }: Props) {
  if (results.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-3xl" aria-hidden>
          🔍
        </p>
        <p className="mt-2 text-sm font-medium text-slate-700">
          조건에 맞는 전기차를 찾지 못했어요.
        </p>
        <p className="mt-1 text-xs text-slate-400">예산을 조금 높이거나 조건을 바꿔보세요.</p>
        <button
          type="button"
          onClick={onRestart}
          className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          다시 추천받기
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-500">
        <span className="font-semibold text-slate-700">{regionLabel}</span> 기준 추천 전기차예요.
      </p>

      {results.map((r, i) => (
        <article
          key={r.model.id}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
              추천 {i + 1}
            </span>
            <span className="text-xs text-slate-400">{r.model.brand}</span>
          </div>
          <h3 className="text-base font-bold leading-snug text-slate-900">{r.model.modelName}</h3>

          {/* 핵심 스펙 */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Spec label="1회 주행" value={r.model.rangeKm != null ? `${r.model.rangeKm}km` : '-'} />
            <Spec
              label="배터리"
              value={r.model.batteryKwh != null ? `${r.model.batteryKwh}kWh` : '-'}
            />
            <Spec
              label="전비"
              value={r.model.efficiencyWhPerKm != null ? `${r.model.efficiencyWhPerKm}Wh/km` : '-'}
            />
          </div>

          {/* 추천 이유 */}
          <ul className="mt-3 flex flex-col gap-1">
            {r.reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-1.5 text-xs text-slate-600">
                <span className="text-brand-500" aria-hidden>
                  ✓
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>

          {/* 가격 내역: 원가 → 보조금·세제감면 → 실구매가(최대 할인가) */}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between text-sm text-slate-400">
              <span>출고가(원가)</span>
              <span className="whitespace-nowrap line-through">{formatWon(r.basePrice)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span className="text-slate-500">보조금 · 세제감면</span>
              <span className="whitespace-nowrap font-semibold text-brand-600">
                −{formatWon(r.totalDiscount)}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              국고 {manwon(r.model.nationalSubsidy)} · 지자체 {manwon(r.localSubsidy)} · 취득세감면{' '}
              {manwon(r.acqTaxBenefit)}
            </p>
            <div className="mt-2 flex items-baseline justify-between border-t border-slate-100 pt-2">
              <span className="text-sm font-medium text-slate-600">
                실구매가 <span className="text-[11px] font-normal text-slate-400">최대 할인가</span>
              </span>
              <span className="whitespace-nowrap text-xl font-extrabold text-slate-900">
                {formatWon(r.netPrice)}
              </span>
            </div>
          </div>

          <Link
            to={`/calculator?category=${category}&modelId=${r.model.id}`}
            className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            이 차로 계산하기
            <span aria-hidden>→</span>
          </Link>
        </article>
      ))}

      <button
        type="button"
        onClick={onRestart}
        className="rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
      >
        조건 바꿔 다시 추천
      </button>
    </div>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-center">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-800">{value}</div>
    </div>
  )
}
