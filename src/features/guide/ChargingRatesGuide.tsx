import { useElectricityRates } from './useGuideData'

const RATE_META: Record<string, { label: string; icon: string; tone: string; note: string }> = {
  slow: {
    label: '완속 (AC)',
    icon: '🔌',
    tone: 'sky',
    note: '집·직장 충전. 7kW 내외, 시간당 약 7kWh 충전.',
  },
  rapid: {
    label: '급속 (DC)',
    icon: '⚡',
    tone: 'amber',
    note: '공공 충전기. 50kW 이상, 단시간 고속 충전.',
  },
}

const TONE: Record<string, string> = {
  sky: 'border-sky-200 bg-sky-50',
  amber: 'border-amber-200 bg-amber-50',
}

/**
 * EV-009 — 충전 요금 안내.
 * electricity_rates(환경부 기준)의 완속·급속 원/kWh를 카드로 표시한다.
 */
export default function ChargingRatesGuide() {
  const { rates, provider, loading, error } = useElectricityRates()

  // 60kWh 배터리 완충 예시 비용
  const example = (price: number) => Math.round(60 * price).toLocaleString('ko-KR')

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">충전 요금</h2>
        <p className="mt-1 text-xs text-slate-500">
          {provider} 기준 충전 단가입니다. 충전소·시간대에 따라 달라질 수 있어요.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-500">
          충전 요금 조회 실패: {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
          충전 요금 불러오는 중…
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {rates.map((r) => {
            const meta = RATE_META[r.chargeType] ?? RATE_META.slow
            return (
              <div key={r.id} className={`rounded-2xl border p-4 ${TONE[meta.tone]}`}>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg" aria-hidden>
                    {meta.icon}
                  </span>
                  <span className="text-sm font-semibold text-slate-800">{meta.label}</span>
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">
                  {r.pricePerKwh.toLocaleString('ko-KR')}
                  <span className="ml-0.5 text-sm font-medium text-slate-500">원/kWh</span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{meta.note}</p>
                <div className="mt-2 border-t border-black/5 pt-2 text-[11px] text-slate-500">
                  60kWh 완충 ≈ <span className="font-semibold text-slate-700">{example(r.pricePerKwh)}원</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* 환경부 시간대 할인 안내 (EV-019) */}
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4">
        <div className="flex items-center gap-1.5">
          <span aria-hidden>💡</span>
          <span className="text-sm font-bold text-brand-800">환경부 시간대 할인</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          <b>봄·가을(3~5월·9~10월) 주말·공휴일 낮 11~14시</b>에는 공공 급속충전 전력량요금이{' '}
          <b className="text-brand-700">50% 할인</b>돼요 (kWh당 약 40~49원↓).
        </p>
        <ul className="mt-2 flex flex-col gap-0.5 text-[11px] text-slate-500">
          <li>· 겨울철(11~2월)은 제외돼요.</li>
          <li>· 2026.4.18 시행 · 공공 급속·자가소비용 충전소 대상.</li>
          <li>· 낮 시간 태양광이 많을 때 충전을 유도하는 정책이에요.</li>
        </ul>
        <p className="mt-2 text-[11px] text-slate-400">
          기준 2026.6 · 출처 기후에너지환경부. 정책은 바뀔 수 있으니 참고용으로 보세요.
        </p>
      </div>

      <p className="text-center text-[11px] text-slate-400">
        실제 요금은 사업자(환경부·민간 로밍)·회원 할인에 따라 달라집니다.
      </p>
    </section>
  )
}
