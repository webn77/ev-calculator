import { useEffect } from 'react'

export type SheetOption<T> = { label: string; value: T; hint?: string }

type Props<T> = {
  open: boolean
  title: string
  options: SheetOption<T>[]
  onSelect: (value: T) => void
  onClose: () => void
  loading?: boolean
}

/**
 * 하단 바텀시트 선택지(EV-016). 봇 질문에 대한 답을 팝업으로 고른다.
 * 백드롭 탭/ESC로 닫히고, 선택하면 즉시 닫히며 onSelect를 호출한다.
 * 앱 캔버스(max-w-md) 폭에 맞춰 가운데 정렬한다.
 */
export default function ChoiceSheet<T>({
  open,
  title,
  options,
  onSelect,
  onClose,
  loading = false,
}: Props<T>) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center">
      {/* 백드롭 */}
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40"
      />
      {/* 시트 */}
      <div className="relative w-full max-w-md rounded-t-2xl bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] shadow-2xl">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200" aria-hidden />
        <h3 className="mb-3 text-sm font-bold text-slate-900">{title}</h3>
        {loading ? (
          <p className="py-6 text-center text-sm text-slate-400">불러오는 중…</p>
        ) : (
          <ul className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto">
            {options.map((opt) => (
              <li key={opt.label}>
                <button
                  type="button"
                  onClick={() => onSelect(opt.value)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-800 transition-colors hover:border-brand-400 hover:bg-brand-50"
                >
                  <span>{opt.label}</span>
                  {opt.hint && <span className="text-xs text-slate-400">{opt.hint}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
