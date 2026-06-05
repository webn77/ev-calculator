import { CONNECTORS, type ConnectorTone } from './model'

const TONE_BADGE: Record<ConnectorTone, string> = {
  slow: 'bg-sky-100 text-sky-700',
  rapid: 'bg-amber-100 text-amber-700',
  both: 'bg-brand-100 text-brand-700',
}

/**
 * EV-008·EV-018 — 충전 커넥터(플러그 모양) 안내.
 * 커넥터 5종을 도식 이미지 카드로 보여준다. 충전 속도 안내는 ChargingSpeedGuide가 담당한다.
 */
export default function ChargingTypesGuide() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">충전 커넥터</h2>
        <p className="mt-1 text-xs text-slate-500">
          충전구(플러그) 모양이에요. 국내 전기차는 보통 DC콤보(CCS1) 하나로 완속·급속을 다 씁니다.
        </p>
      </div>

      <ul className="flex flex-col gap-3">
        {CONNECTORS.map((c) => (
          <li
            key={c.key}
            className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <img
              src={c.image}
              alt={`${c.name} 커넥터 단면`}
              className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-contain"
              loading="lazy"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-slate-900">{c.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${TONE_BADGE[c.tone]}`}
                >
                  {c.badge}
                </span>
                {c.primary && (
                  <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                    국내 주력
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">{c.alias}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.description}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="text-center text-[11px] text-slate-400">
        규격 안내는 참고용입니다. 정확한 충전 규격은 차량 매뉴얼을 확인하세요.
      </p>
    </section>
  )
}
