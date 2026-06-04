type Props = {
  label: string
  value: number
  onChange: (value: number) => void
  suffix?: string
  placeholder?: string
  hint?: string
  /** 소수 허용 (연비 등). 기본 정수. */
  decimal?: boolean
  /** 필수 입력 — 라벨에 * 표시. */
  required?: boolean
  /** 인라인 에러 메시지(있으면 빨간 테두리 + 메시지). */
  error?: string
  /** 포커스 해제 시 호출(필드 touched 추적용). */
  onBlur?: () => void
}

/** 비숫자 키 차단 집합. 정수 필드는 소수점(.)도 추가 차단. */
const BLOCKED_KEYS = ['e', 'E', '+', '-']

/**
 * 숫자 입력 필드. 0은 빈 칸으로 보여 입력 부담을 줄인다.
 * 빈 값/비정상 입력은 0으로 정규화한다.
 * 숫자 전용 입력 강제(e·+·- 키 차단, 정수는 . 도 차단, 붙여넣기 정규화)와
 * 필수 표시·인라인 에러를 지원한다. (EV-014)
 */
export default function NumberField({
  label,
  value,
  onChange,
  suffix,
  placeholder,
  hint,
  decimal = false,
  required = false,
  error,
  onBlur,
}: Props) {
  const blockedKeys = decimal ? BLOCKED_KEYS : [...BLOCKED_KEYS, '.']
  const invalid = Boolean(error)

  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>
      <div
        className={`mt-1 flex items-stretch overflow-hidden rounded-xl border bg-white focus-within:ring-2 ${
          invalid
            ? 'border-rose-400 focus-within:border-rose-500 focus-within:ring-rose-100'
            : 'border-slate-300 focus-within:border-brand-500 focus-within:ring-brand-100'
        }`}
      >
        <input
          type="number"
          inputMode={decimal ? 'decimal' : 'numeric'}
          min={0}
          step={decimal ? '0.1' : '1'}
          value={value === 0 ? '' : value}
          placeholder={placeholder}
          aria-invalid={invalid}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (blockedKeys.includes(e.key)) e.preventDefault()
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text')
            const cleaned = decimal ? text.replace(/[^\d.]/g, '') : text.replace(/[^\d]/g, '')
            if (cleaned !== text) {
              e.preventDefault()
              const parsed = decimal ? parseFloat(cleaned) : parseInt(cleaned, 10)
              onChange(Number.isFinite(parsed) && parsed > 0 ? parsed : 0)
            }
          }}
          onChange={(e) => {
            const raw = e.target.value
            const parsed = decimal ? parseFloat(raw) : parseInt(raw, 10)
            onChange(Number.isFinite(parsed) && parsed > 0 ? parsed : 0)
          }}
          className="w-full bg-transparent px-3 py-2.5 text-right text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        {suffix && (
          <span className="flex items-center whitespace-nowrap bg-slate-50 px-3 text-sm text-slate-500">
            {suffix}
          </span>
        )}
      </div>
      {invalid ? (
        <span className="mt-1 block text-xs text-rose-500">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>
      )}
    </label>
  )
}
