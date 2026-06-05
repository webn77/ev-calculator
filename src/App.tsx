import { Routes, Route } from 'react-router-dom'
import TabBar from './components/TabBar'
import HomePage from './routes/HomePage'
import RecommendPage from './routes/RecommendPage'
import CalculatorPage from './routes/CalculatorPage'
import GuidePage from './routes/GuidePage'

/**
 * 앱 셸 — 모바일 우선 레이아웃.
 * 데스크톱에서는 가운데 정렬된 고정 폭(앱 캔버스)으로 표시하고,
 * 하단 탭바로 홈/계산기/입문가이드를 전환한다. (EV-003)
 */
export default function App() {
  return (
    <div className="min-h-full bg-slate-100">
      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col bg-slate-50 shadow-xl">
        {/* 콘텐츠 영역 — 하단 탭바 높이만큼 패딩 확보 */}
        <main className="flex-1 overflow-y-auto pb-24">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/recommend" element={<RecommendPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/guide" element={<GuidePage />} />
          </Routes>
        </main>

        <TabBar />
      </div>
    </div>
  )
}
