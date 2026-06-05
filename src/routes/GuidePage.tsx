import ChargingSpeedGuide from '../features/guide/ChargingSpeedGuide'
import ChargingTypesGuide from '../features/guide/ChargingTypesGuide'
import PaymentGuide from '../features/guide/PaymentGuide'
import ChargingRatesGuide from '../features/guide/ChargingRatesGuide'

/**
 * EV 입문 가이드 — 충전 속도(EV-018) / 커넥터(EV-008·018) / 결제(EV-018) / 요금(EV-009).
 * 섹션을 세로로 쌓아 보여준다.
 */
export default function GuidePage() {
  return (
    <div className="flex flex-col gap-6 px-5 pt-6">
      <header>
        <h1 className="text-xl font-bold text-slate-900">입문 가이드</h1>
        <p className="mt-1 text-sm text-slate-500">
          전기차가 처음이라면 충전부터. 결제·속도·커넥터·요금을 안내합니다.
        </p>
      </header>

      <PaymentGuide />

      <div className="h-px bg-slate-200" />

      <ChargingSpeedGuide />

      <div className="h-px bg-slate-200" />

      <ChargingTypesGuide />

      <div className="h-px bg-slate-200" />

      <ChargingRatesGuide />

      {/* AI 챗봇(EV-010)이 이어서 들어갈 자리 */}
    </div>
  )
}
