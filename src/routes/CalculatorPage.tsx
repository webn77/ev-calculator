import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import StepIndicator from '../features/calculator/StepIndicator'
import Step1CurrentVehicle from '../features/calculator/Step1CurrentVehicle'
import Step2SelectEv from '../features/calculator/Step2SelectEv'
import Step3SubsidyCharge from '../features/calculator/Step3SubsidyCharge'

// STEP4는 Chart.js를 포함해 무거우므로 결과 화면 진입 시에만 코드 분할 로드.
const Step4Result = lazy(() => import('../features/calculator/Step4Result'))
import {
  EMPTY_STEP1,
  EMPTY_STEP2,
  EMPTY_STEP3,
  effectiveMsrpWon,
  FUEL_LABELS,
  iceMonthlyTotal,
  isStep1Valid,
  isStep2Valid,
  isStep3Valid,
  VEHICLE_CATEGORIES,
  type EvModel,
  type Step1Inputs,
  type Step2Inputs,
  type Step3Inputs,
  type VehicleCategory,
} from '../features/calculator/model'

/**
 * 손익 계산기 4단계 위저드 호스트.
 * STEP1(현재차량, EV-004)·STEP2(희망 EV, EV-005)·STEP3(지자체·충전·EV월비용, EV-006)을 구현하고,
 * STEP4는 placeholder로 둔다(EV-007). 입력 상태는 여기서 보관해 이후 STEP으로 누적한다.
 */
export default function CalculatorPage() {
  const [step, setStep] = useState(1)
  const [step1, setStep1] = useState<Step1Inputs>(EMPTY_STEP1)
  const [step2, setStep2] = useState<Step2Inputs>(EMPTY_STEP2)
  const [step3, setStep3] = useState<Step3Inputs>(EMPTY_STEP3)
  // STEP2에서 선택·복원된 EV 모델(검증·이후 STEP 계산용).
  const [evModel, setEvModel] = useState<EvModel | null>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const [searchParams] = useSearchParams()

  // 추천(EV-016)에서 "이 차로 계산하기"로 들어오면 차종·모델을 STEP2에 미리 채운다.
  // 사용자는 STEP1(현재차량)부터 입력하고, STEP2에 도달하면 추천 차량이 이미 선택돼 있다.
  useEffect(() => {
    const modelIdStr = searchParams.get('modelId')
    const categoryStr = searchParams.get('category')
    if (!modelIdStr) return
    const modelId = Number(modelIdStr)
    if (!Number.isFinite(modelId)) return
    const category = (VEHICLE_CATEGORIES as string[]).includes(categoryStr ?? '')
      ? (categoryStr as VehicleCategory)
      : 'passenger'
    setStep2({ category, selectedModelId: modelId, manualMsrpManwon: 0 })
    // 마운트 시 1회만.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 스텝 전환 시 스크롤을 맨 위로 리셋(화면이 위아래로 튀는 현상 방지).
  // 문서·내부 스크롤 컨테이너 양쪽을 모두 리셋해 어떤 레이아웃에서도 동작하게 한다.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    const scroller = topRef.current?.closest('main')
    if (scroller) scroller.scrollTop = 0
  }, [step])

  const canProceed =
    step === 1
      ? isStep1Valid(step1)
      : step === 2
        ? isStep2Valid(evModel, step2)
        : step === 3
          ? isStep3Valid(step3)
          : true

  return (
    <div ref={topRef} className="flex flex-col gap-5 px-5 pt-6">
      <header>
        <h1 className="text-xl font-bold text-slate-900">수익성 계산기</h1>
        <p className="mt-1 text-sm text-slate-500">
          현재 차량과 전기차의 총소유비용(TCO)을 비교합니다.
        </p>
      </header>

      <StepIndicator current={step} />

      {step === 1 && <Step1CurrentVehicle value={step1} onChange={setStep1} />}

      {step === 2 && (
        <Step2SelectEv value={step2} onChange={setStep2} onModelResolved={setEvModel} />
      )}

      {step === 3 &&
        (evModel ? (
          <Step3SubsidyCharge
            value={step3}
            onChange={setStep3}
            category={step2.category}
            model={evModel}
            msrpWon={effectiveMsrpWon(evModel, step2)}
            monthlyDistanceKm={step1.monthlyDistanceKm}
            willDispose={step1.willDispose}
            iceMonthlyWon={iceMonthlyTotal(step1)}
            iceFuelLabel={FUEL_LABELS[step1.fuelType]}
            iceMaintenanceManwon={step1.monthlyMaintenanceManwon}
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            STEP2에서 차량을 먼저 선택해 주세요.
          </div>
        ))}

      {step === 4 &&
        (evModel ? (
          <Suspense
            fallback={
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                결과 계산 중…
              </div>
            }
          >
            <Step4Result
              step1={step1}
              step2={step2}
              step3={step3}
              model={evModel}
              iceFuelLabel={FUEL_LABELS[step1.fuelType]}
              onReset={() => setStep(1)}
            />
          </Suspense>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            STEP2에서 차량을 먼저 선택해 주세요.
          </div>
        ))}

      {/* 스텝 네비게이션 */}
      <div className="flex gap-3 pt-1">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="flex-1 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            이전
          </button>
        )}
        <button
          type="button"
          disabled={!canProceed || step >= 4}
          onClick={() => setStep((s) => Math.min(4, s + 1))}
          className="flex-[2] rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {step === 3 ? '결과 보기' : step >= 4 ? '결과' : '다음'}
        </button>
      </div>

      {step === 1 && !canProceed && (
        <p className="-mt-2 text-center text-xs text-slate-400">
          공인연비·연료단가·월 주행거리를 입력하면 다음으로 넘어갈 수 있어요.
        </p>
      )}

      {step === 2 && !canProceed && (
        <p className="-mt-2 text-center text-xs text-slate-400">
          브랜드와 모델을 선택하면 다음으로 넘어갈 수 있어요.
        </p>
      )}

      {step === 3 && !canProceed && (
        <p className="-mt-2 text-center text-xs text-slate-400">
          거주 지역을 선택하면 결과로 넘어갈 수 있어요.
        </p>
      )}
    </div>
  )
}
