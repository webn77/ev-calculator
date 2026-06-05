import { NavLink } from 'react-router-dom'

type Tab = {
  to: string
  label: string
  icon: string
}

const TABS: Tab[] = [
  { to: '/', label: '홈', icon: '🏠' },
  { to: '/recommend', label: '추천', icon: '🎯' },
  { to: '/calculator', label: '계산기', icon: '🧮' },
  { to: '/guide', label: '가이드', icon: '📘' },
]

/**
 * 하단 고정 탭바. 뷰포트 하단에 고정(fixed)되어 콘텐츠 스크롤과 무관하게 항상 보인다.
 * 데스크탑에서는 앱 캔버스(max-w-md) 폭에 맞춰 가운데 정렬한다.
 * NavLink의 end 옵션으로 홈('/')이 다른 경로에서 활성화되지 않게 한다.
 */
export default function TabBar() {
  return (
    <nav className="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white/95 backdrop-blur">
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-2 pb-[env(safe-area-inset-bottom)]">
        {TABS.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition-colors',
                  isActive ? 'text-brand-700' : 'text-slate-400',
                ].join(' ')
              }
            >
              <span className="text-lg leading-none" aria-hidden>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
