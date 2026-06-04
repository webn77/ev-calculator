import { useState } from 'react'
import { useChargingTypes } from './useGuideData'
import {
  chargingSpeed,
  COMPATIBLE_TYPES_BY_ERA,
  EV_ERA_LABELS,
  isCompatible,
  type EvEra,
} from './model'

const ERAS: EvEra[] = ['modern', 'early']

const TYPE_ICON: Record<string, string> = {
  AC완속: '🔌',
  DC급속: '⚡',
  DC콤보: '🔋',
  차데모: '🇯🇵',
}

/**
 * EV-008 — 충전 타입 안내 + 내 차 호환 충전기.
 * 충전 타입 4종은 DB(charging_types)에서 조회해 표시하고,
 * 호환 충전기는 출시 시기 규칙(COMPATIBLE_TYPES_BY_ERA)으로 강조한다.
 */
export default function ChargingTypesGuide() {
  const { types, loading, error } = useChargingTypes()
  const [era, setEra] = useState<EvEra>('modern')

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">충전 타입</h2>
        <p className="mt-1 text-xs text-slate-500">
          전기차 충전 규격 4종입니다. 내 차 출시 시기를 고르면 호환 충전기를 표시해요.
        </p>
      </div>

      {/* 내 차 출시 시기 토글 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="mb-2 text-xs font-medium text-slate-600">내 차 출시 시기</div>
        <div className="grid grid-cols-2 gap-2">
          {ERAS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => setEra(e)}
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                era === e
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {EV_ERA_LABELS[e]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-400">
          호환: {COMPATIBLE_TYPES_BY_ERA[era].join(' · ')}
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-500">
          충전 타입 조회 실패: {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
          충전 타입 불러오는 중…
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {types.map((t) => {
            const compatible = isCompatible(era, t.typeName)
            const speed = chargingSpeed(t.typeName)
            return (
              <li
                key={t.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  compatible
                    ? 'border-brand-300 bg-brand-50'
                    : 'border-slate-200 bg-white opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl" aria-hidden>
                    {TYPE_ICON[t.typeName] ?? '🔌'}
                  </span>
                  <span className="font-semibold text-slate-900">{t.typeName}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      speed === 'slow'
                        ? 'bg-sky-100 text-sky-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {speed === 'slow' ? '완속' : '급속'}
                  </span>
                  {compatible && (
                    <span className="ml-auto rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      ✓ 내 차 호환
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.description}</p>
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-center text-[11px] text-slate-400">
        호환 안내는 출시 시기 기준 일반 규칙입니다. 정확한 규격은 차량 매뉴얼을 확인하세요.
      </p>
    </section>
  )
}
