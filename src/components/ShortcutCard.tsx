import { Link } from 'react-router-dom'

type Props = {
  to: string
  icon: string
  title: string
  description: string
  cta: string
  variant?: 'primary' | 'secondary'
}

/**
 * 홈 화면 바로가기 카드. 손익 계산기·입문 가이드 두 핵심 기능 진입점.
 */
export default function ShortcutCard({
  to,
  icon,
  title,
  description,
  cta,
  variant = 'primary',
}: Props) {
  const ctaClass =
    variant === 'primary'
      ? 'bg-brand-600 text-white hover:bg-brand-700'
      : 'bg-slate-800 text-white hover:bg-slate-900'

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-2xl">
        <span aria-hidden>{icon}</span>
      </div>
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-500">{description}</p>
      <Link
        to={to}
        className={`mt-4 inline-flex w-full items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${ctaClass}`}
      >
        {cta}
        <span aria-hidden>→</span>
      </Link>
    </div>
  )
}
