import { useState } from 'react'
import { PAYMENT_METHODS } from './model'

/**
 * EV-018 — 충전 결제 방법 안내.
 * "충전기에서 결제 어떻게 하나요?"가 가장 많이 나오는 질문이라, 카드 태그·NFC·QR 3가지를
 * 아이콘 카드로 안내한다. NFC·QR 미지원 충전기도 있어 카드 1장은 챙기도록 안내한다.
 */
export default function PaymentGuide() {
  // 결제 흐름 이미지(public/payment/flow.png) 우선, 없으면 이모지 흐름으로 폴백.
  const [flowImgOk, setFlowImgOk] = useState(true)

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">충전 결제, 어떻게 하나요?</h2>
        <p className="mt-1 text-xs text-slate-500">
          충전기 앞에서 카드를 태그하거나 휴대폰으로 결제할 수 있어요.
        </p>
      </div>

      {/* 결제 흐름: 준비 → 태그·스캔 → 충전 시작 (이미지 우선, 없으면 이모지 폴백) */}
      {flowImgOk ? (
        <img
          src="/payment/flow.png"
          alt="결제 흐름: 카드·앱 준비 → 충전기에 태그·스캔 → 충전 시작"
          className="w-full rounded-2xl border border-slate-200 bg-white"
          loading="lazy"
          onError={() => setFlowImgOk(false)}
        />
      ) : (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
          <div className="flex items-start justify-between gap-1 text-center">
            <FlowStep emoji="🪪" label="카드·앱 준비" />
            <FlowArrow />
            <FlowStep emoji="📲" label="태그·스캔" />
            <FlowArrow />
            <FlowStep emoji="🔋" label="충전 시작" />
          </div>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {PAYMENT_METHODS.map((m) => (
          <li
            key={m.key}
            className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <img
              src={m.image}
              alt={m.title}
              className="h-14 w-14 shrink-0 rounded-xl bg-slate-50 object-contain"
              loading="lazy"
            />
            <div className="min-w-0">
              <span className="font-semibold text-slate-900">{m.title}</span>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{m.description}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-700">
        ⚠️ NFC·QR 결제를 지원하지 않는 충전기도 있어요. <b>충전 카드 한 장은 꼭 챙겨두세요.</b>
      </div>
    </section>
  )
}

function FlowStep({ emoji, label }: { emoji: string; label: string }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1">
      <span className="text-2xl" aria-hidden>
        {emoji}
      </span>
      <span className="text-[11px] font-medium leading-tight text-slate-600">{label}</span>
    </div>
  )
}

function FlowArrow() {
  return (
    <span className="pt-2 text-brand-400" aria-hidden>
      →
    </span>
  )
}
