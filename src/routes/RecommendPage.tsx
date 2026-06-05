import ChatRecommend from '../features/recommend/ChatRecommend'

/**
 * 전기차 추천 페이지(EV-016).
 * 대화형 설문으로 거주지역 보조금까지 반영한 맞춤 전기차 3종을 추천한다.
 */
export default function RecommendPage() {
  return (
    <div className="flex flex-col gap-5 px-5 pt-6">
      <header>
        <h1 className="text-xl font-bold text-slate-900">전기차 추천</h1>
        <p className="mt-1 text-sm text-slate-500">
          몇 가지만 답하면 사는 지역 보조금까지 따져서 골라드려요.
        </p>
      </header>

      <ChatRecommend />
    </div>
  )
}
