const STEP_LABELS = ['현재차량', '희망 EV', '보조금·충전', '결과']

/** 4단계 스텝 인디케이터 (●○○○). current는 1부터 시작. */
export default function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-2 py-1">
      {STEP_LABELS.map((label, i) => {
        const step = i + 1
        const active = step === current
        const done = step < current
        return (
          <div key={label} className="flex items-center gap-2">
            <span
              className={[
                'flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-colors',
                active
                  ? 'bg-brand-600 text-white'
                  : done
                    ? 'bg-brand-100 text-brand-700'
                    : 'bg-slate-200 text-slate-400',
              ].join(' ')}
            >
              {step}
            </span>
            {i < STEP_LABELS.length - 1 && (
              <span
                className={`h-px w-4 ${done ? 'bg-brand-400' : 'bg-slate-200'}`}
                aria-hidden
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
