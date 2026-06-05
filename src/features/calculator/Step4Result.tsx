import { useMemo, useState } from 'react'
import { encodeShareState } from './shareState'
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { useChargeRates, useLocalAmount, useRegions } from './useStep3Data'
import {
  breakEvenMonths,
  cumulativeSeries,
  effectiveMsrpWon,
  evMonthlyChargeCost,
  evMonthlyTotal,
  formatMonths,
  formatWon,
  iceMonthlyTotal,
  localSubsidyWon,
  MANWON,
  monthlySavingWon,
  netPurchaseWon,
  switchingNetCostWon,
  VEHICLE_CATEGORY_LABELS,
  type EvModel,
  type Step1Inputs,
  type Step2Inputs,
  type Step3Inputs,
} from './model'

ChartJS.register(
  LinearScale,
  CategoryScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
)

type Props = {
  step1: Step1Inputs
  step2: Step2Inputs
  step3: Step3Inputs
  model: EvModel
  iceFuelLabel: string
  onReset: () => void
}

/**
 * STEP4 — TCO 비교 결과 + 손익분기점 + 누적비용 차트.
 * STEP1~3 입력을 합산해 현재차 유지 vs 전기차 전환의 누적비용을 비교하고,
 * 전환 순비용을 월 절감액으로 회수하는 손익분기점을 제시한다.
 */
export default function Step4Result({
  step1,
  step2,
  step3,
  model,
  iceFuelLabel,
  onReset,
}: Props) {
  const { regions } = useRegions()
  const rates = useChargeRates()
  const { amount: explicitAmount } = useLocalAmount(step3.regionId, model.id)
  const [toast, setToast] = useState<string | null>(null)

  // 현재 계산 상태를 URL에 담아 공유. 모바일은 네이티브 공유시트, 데스크탑은 클립보드 복사 폴백.
  // 공유 메시지에 결과 숫자(손익분기·월 절감)를 담아 클릭 전에도 핵심이 보이게 한다.
  const onShare = async () => {
    const url = `${window.location.origin}${window.location.pathname}?${encodeShareState(step1, step2, step3)}`
    const carName = `${model.brand} ${model.modelName}`
    const resultLine =
      months != null
        ? `${formatMonths(months)} 뒤 손익분기 · 월 ${formatWon(monthlySaving)} 절감`
        : `현재차보다 월 ${formatWon(Math.abs(monthlySaving))} 더 들어 회수 어려움`
    const text = `🚗⚡ ${carName} 전환 손익\n${resultLine}`
    const shareData = { title: '전기차 손익 계산 결과', text, url }
    if (navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch (e) {
        // 사용자가 취소하면 조용히 종료, 그 외 실패는 클립보드로 폴백.
        if ((e as Error).name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      setToast('결과·링크가 복사됐어요')
    } catch {
      setToast('링크 복사에 실패했어요')
    }
    window.setTimeout(() => setToast(null), 2000)
  }

  const region = useMemo(
    () => regions.find((r) => r.id === step3.regionId) ?? null,
    [regions, step3.regionId],
  )

  // ICE 월 총비용 / EV 월 총비용
  const iceMonthly = iceMonthlyTotal(step1)
  const msrpWon = effectiveMsrpWon(model, step2)
  const localSubsidy = localSubsidyWon(
    step2.category,
    model.nationalSubsidy,
    region,
    explicitAmount,
  )
  const net = netPurchaseWon({
    msrpWon,
    nationalSubsidy: model.nationalSubsidy,
    localSubsidy,
    willDispose: step1.willDispose,
  })
  const chargeCost = evMonthlyChargeCost({
    monthlyDistanceKm: step1.monthlyDistanceKm,
    efficiencyWhPerKm: model.efficiencyWhPerKm,
    slowChargePct: step3.slowChargePct,
    rates,
  })
  const evMonthly = evMonthlyTotal(chargeCost, step3.evMaintenanceManwon)

  // 손익분기점
  const resaleWon = step1.expectedResaleManwon * MANWON
  const switchingCost = switchingNetCostWon(net, resaleWon)
  const monthlySaving = monthlySavingWon(iceMonthly, evMonthly)
  const months = breakEvenMonths(switchingCost, monthlySaving)
  const beYears = months != null ? months / 12 : null

  const series = useMemo(
    () =>
      cumulativeSeries({
        iceMonthlyWon: iceMonthly,
        evMonthlyWon: evMonthly,
        switchingCostWon: switchingCost,
        breakEvenMonths: months,
      }),
    [iceMonthly, evMonthly, switchingCost, months],
  )

  const chartData = useMemo<ChartData<'line'>>(() => {
    const datasets: ChartData<'line'>['datasets'] = [
      {
        label: `현재차(${iceFuelLabel}) 유지`,
        data: series.map((p) => ({ x: p.year, y: p.ice })),
        borderColor: '#f43f5e',
        backgroundColor: 'rgba(244,63,94,0.08)',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0,
        fill: false,
      },
      {
        label: '전기차 전환',
        data: series.map((p) => ({ x: p.year, y: p.ev })),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16,185,129,0.10)',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0,
        fill: false,
      },
    ]
    // 손익분기점 교차 강조 — 단일 포인트 데이터셋.
    if (beYears != null) {
      const crossY = iceMonthly * (months as number)
      datasets.push({
        label: '손익분기점',
        data: [{ x: beYears, y: crossY }],
        borderColor: '#0ea5e9',
        backgroundColor: '#0ea5e9',
        pointRadius: 6,
        pointHoverRadius: 7,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        showLine: false,
      })
    }
    return { datasets }
  }, [series, beYears, iceMonthly, months, iceFuelLabel])

  const chartOptions = useMemo<ChartOptions<'line'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'nearest', intersect: false },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            title: (items) => `${Number(items[0].parsed.x).toFixed(1)}년차`,
            label: (item) =>
              `${item.dataset.label}: ${Math.round(Number(item.parsed.y) / MANWON).toLocaleString('ko-KR')}만원`,
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          min: 0,
          title: { display: true, text: '경과 연수', font: { size: 11 } },
          ticks: {
            stepSize: 1,
            callback: (v) => `${v}년`,
            font: { size: 10 },
          },
          grid: { color: 'rgba(0,0,0,0.05)' },
        },
        y: {
          min: 0,
          title: { display: true, text: '누적비용(만원)', font: { size: 11 } },
          ticks: {
            callback: (v) => `${Math.round(Number(v) / MANWON).toLocaleString('ko-KR')}`,
            font: { size: 10 },
          },
          grid: { color: 'rgba(0,0,0,0.05)' },
        },
      },
    }),
    [],
  )

  return (
    <div className="flex flex-col gap-5">
      {/* 선택 차량 요약 */}
      <div className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3">
        <span className="text-2xl" aria-hidden>
          🏁
        </span>
        <div className="min-w-0">
          <div className="text-xs font-medium text-brand-600">
            비교 결과 · {VEHICLE_CATEGORY_LABELS[step2.category]}
          </div>
          <div className="truncate text-sm font-semibold text-slate-900">
            현재차({iceFuelLabel}) vs {model.brand} {model.modelName}
          </div>
        </div>
      </div>

      {/* 월 비용 비교 카드 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">현재차 월비용</div>
          <div className="mt-1 text-lg font-bold text-rose-600">{formatWon(iceMonthly)}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">전기차 월비용</div>
          <div className="mt-1 text-lg font-bold text-emerald-600">{formatWon(evMonthly)}</div>
        </div>
      </div>

      {/* 손익분기점 핵심 카드 */}
      <div className="rounded-2xl bg-slate-900 p-5 text-white">
        {months != null ? (
          <>
            <div className="text-xs text-slate-400">전환 후 회수까지</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-sky-300">{formatMonths(months)}</span>
              <span className="text-sm text-slate-400">뒤 손익분기</span>
            </div>
            <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-sm">
              <Row label="월 절감액" value={`${formatWon(monthlySaving)} / 월`} accent="emerald" />
              <Row
                label="전환 순비용 (실구매가 − 처분가)"
                value={formatWon(switchingCost)}
              />
            </div>
          </>
        ) : (
          <>
            <div className="text-xs text-slate-400">손익분기점</div>
            <div className="mt-1 text-2xl font-extrabold text-rose-300">회수 불가</div>
            <p className="mt-2 text-sm text-slate-300">
              전기차 월비용이 현재차보다 높아(월{' '}
              {formatWon(Math.abs(monthlySaving))} 추가) 누적비용이 좁혀지지 않습니다. 충전 환경(완속
              비율)·차종을 바꿔 다시 계산해 보세요.
            </p>
          </>
        )}
      </div>

      {/* 누적비용 차트 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-2 text-sm font-semibold text-slate-700">연도별 누적비용</div>
        <div className="h-64">
          <Line data={chartData} options={chartOptions} />
        </div>
        {beYears != null && (
          <p className="mt-2 text-center text-xs text-slate-400">
            🔵 두 선이 만나는 지점이 손익분기점({formatMonths(months as number)})입니다.
          </p>
        )}
      </div>

      {/* 전환 순비용 분해 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <Row2 label="전기차 실구매가" value={formatWon(net)} />
        <Row2 label="현재차 예상 처분가" value={`− ${formatWon(resaleWon)}`} muted />
        <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2.5">
          <span className="font-semibold text-slate-800">전환 순비용</span>
          <span className="text-lg font-bold text-brand-700">{formatWon(switchingCost)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onShare}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
      >
        <span aria-hidden>🔗</span> 결과 공유하기
      </button>

      <button
        type="button"
        onClick={onReset}
        className="rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
      >
        다시 계산
      </button>

      {toast && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}

function Row({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: 'emerald'
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-400">{label}</span>
      <span className={accent === 'emerald' ? 'font-semibold text-emerald-300' : 'font-medium'}>
        {value}
      </span>
    </div>
  )
}

function Row2({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between py-0.5 text-sm">
      <span className={muted ? 'text-slate-500' : 'text-slate-700'}>{label}</span>
      <span className={muted ? 'text-slate-500' : 'font-medium text-slate-900'}>{value}</span>
    </div>
  )
}
