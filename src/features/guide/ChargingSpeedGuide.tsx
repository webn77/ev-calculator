import { CHARGER_TIERS, type ChargerSpeedTone } from './model'

const TONE_BADGE: Record<ChargerSpeedTone, string> = {
  slow: 'bg-sky-100 text-sky-700',
  mid: 'bg-brand-100 text-brand-700',
  rapid: 'bg-amber-100 text-amber-700',
}

/**
 * EV-018 — 충전 속도(완속·중속·급속) 실용 안내.
 * 고객이 실제로 궁금해하는 것: 충전기가 얼마나 빠른지·충전에 얼마나 걸리는지·보통 어디에 있는지.
 * 충전기 모형 이미지 + 출력(kW) + 충전시간 + 설치 장소를 카드로 보여준다. (2026 출력 기준 재분류)
 */
export default function ChargingSpeedGuide() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">충전 속도</h2>
        <p className="mt-1 text-xs text-slate-500">
          충전기는 속도에 따라 완속·중속·급속으로 나뉘어요. 충전 시간과 위치가 달라요.
        </p>
      </div>

      <ul className="flex flex-col gap-3">
        {CHARGER_TIERS.map((t) => {
          return (
            <li
              key={t.key}
              className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-50">
                <img
                  src={t.image}
                  alt={`${t.name} 충전기`}
                  className="h-full w-full object-contain"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-bold text-slate-900">{t.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE_BADGE[t.tone]}`}>
                    {t.power}
                  </span>
                </div>
                <p className="mt-1.5 flex items-start gap-1 text-sm text-slate-700">
                  <span aria-hidden>⏱️</span>
                  <span>{t.time}</span>
                </p>
                <p className="mt-0.5 flex items-start gap-1 text-xs text-slate-500">
                  <span aria-hidden>📍</span>
                  <span>{t.place}</span>
                </p>
                {t.note && <p className="mt-1 text-[11px] text-brand-700">{t.note}</p>}
              </div>
            </li>
          )
        })}
      </ul>

      <p className="text-center text-[11px] text-slate-400">
        충전 시간은 배터리 용량·차량·온도에 따라 달라집니다. 80%까지는 빠르고 이후는 천천히 충전돼요.
      </p>
    </section>
  )
}
