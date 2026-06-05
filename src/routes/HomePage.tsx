import ShortcutCard from '../components/ShortcutCard'

/**
 * 홈 화면 — 히어로 + 바로가기 카드 2개.
 * 목업(screen_home_v2.png) 기준. 히어로 일러스트는 사용자 제공 이미지로 교체 예정
 * (현재는 이모지 플레이스홀더).
 */
export default function HomePage() {
  return (
    <div className="flex flex-col gap-5 px-5 pt-6">
      {/* 히어로 카드 */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 p-6 text-white shadow-md">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
          📈 ROI Analysis
        </span>
        <h1 className="mt-3 text-2xl font-bold leading-snug">
          전기차,
          <br />
          나에게 맞을까?
        </h1>
        <p className="mt-2 text-sm text-white/80">
          보조금부터 손익분기점까지 한 번에
        </p>
        {/* 히어로 일러스트(전기차·충전·계산) */}
        <img
          src="/hero-ev.png"
          alt="전기차와 충전기, 비용 계산 일러스트"
          className="mt-5 w-full rounded-xl bg-white"
        />
      </section>

      {/* 바로가기 카드 */}
      <ShortcutCard
        to="/recommend"
        icon="🎯"
        title="전기차 추천"
        description="몇 가지 질문에 답하면 사는 지역 보조금까지 따져 추천"
        cta="추천받기"
        variant="primary"
      />
      <ShortcutCard
        to="/calculator"
        icon="💰"
        title="수익성 계산기"
        description="내 차와 비교해 전환 비용과 손익분기점을 계산"
        cta="계산 시작"
        variant="primary"
      />
      <ShortcutCard
        to="/guide"
        icon="📘"
        title="입문 가이드"
        description="충전 타입과 요금 안내, AI 챗봇"
        cta="가이드 보기"
        variant="secondary"
      />
    </div>
  )
}
