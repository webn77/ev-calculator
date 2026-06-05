import { useEffect, useMemo, useState } from 'react'
import { regionLabel, type VehicleCategory } from '../calculator/model'
import { useRegions } from '../calculator/useStep3Data'
import { useEvModels } from '../calculator/useEvModels'
import {
  BUDGET_OPTIONS,
  DISTANCE_OPTIONS,
  PRIORITY_OPTIONS,
  QUESTION_ORDER,
  QUESTION_PROMPTS,
  USAGE_OPTIONS,
  usageToCategory,
  type QuestionId,
  type RecommendAnswers,
} from './model'
import {
  brandsFromModels,
  useRecommendResults,
  useRegionLocalAmounts,
} from './useRecommendData'
import ChoiceSheet, { type SheetOption } from './ChoiceSheet'
import RecommendResult from './RecommendResult'

const TOTAL = QUESTION_ORDER.length

/** 질문 id → RecommendAnswers 필드명. */
const FIELD_OF: Record<QuestionId, keyof RecommendAnswers> = {
  region: 'regionId',
  budget: 'budgetWon',
  distance: 'monthlyDistanceKm',
  usage: 'usage',
  brand: 'brand',
  priority: 'priority',
}

/**
 * 대화형 전기차 추천(EV-016).
 * 봇이 한 문장씩 질문하고(말풍선), 선택지는 하단 바텀시트로 뜨며, 고른 답이 사용자 말풍선으로 누적된다.
 * 누적된 답변을 탭하면 그 질문으로 돌아가 다시 고를 수 있다(이후 답변은 유지).
 * 속은 정해진 질문 시퀀스의 룰 기반 점수화 — LLM·API 없이 DB만으로 동작한다.
 */
export default function ChatRecommend() {
  // answered: 지금까지 답한 질문 수(0..TOTAL). cursor: 시트가 묻는 질문 index(신규 또는 수정 대상).
  const [answered, setAnswered] = useState(0)
  const [cursor, setCursor] = useState(0)
  const [draft, setDraft] = useState<Partial<RecommendAnswers>>({})
  const [sheetOpen, setSheetOpen] = useState(true)

  const done = answered >= TOTAL

  // 용도(4번째 질문)가 정해지면 차종이 결정된다. 그 전엔 승용 기준으로 모델을 미리 받는다.
  const category: VehicleCategory = draft.usage ? usageToCategory(draft.usage) : 'passenger'

  const { regions, loading: regionsLoading } = useRegions()
  const { models, loading: modelsLoading } = useEvModels(category)
  const { amounts } = useRegionLocalAmounts(draft.regionId ?? null)

  const region = useMemo(
    () => regions.find((r) => r.id === draft.regionId) ?? null,
    [regions, draft.regionId],
  )

  const answers: RecommendAnswers | null = done ? (draft as RecommendAnswers) : null
  const results = useRecommendResults(models, region, amounts, answers)

  // 다음 신규 질문(수정이 아닌 진행)일 때만 시트를 자동으로 연다.
  useEffect(() => {
    if (cursor < TOTAL && cursor === answered) setSheetOpen(true)
  }, [cursor, answered])

  const currentQid: QuestionId | null = cursor < TOTAL ? QUESTION_ORDER[cursor] : null

  const brands = useMemo(() => brandsFromModels(models), [models])
  const currentOptions: SheetOption<unknown>[] = useMemo(() => {
    switch (currentQid) {
      case 'region':
        return regions.map((r) => ({ label: regionLabel(r), value: r.id }))
      case 'budget':
        return BUDGET_OPTIONS
      case 'distance':
        return DISTANCE_OPTIONS
      case 'usage':
        return USAGE_OPTIONS
      case 'brand':
        return [{ label: '브랜드 무관', value: null }, ...brands.map((b) => ({ label: b, value: b }))]
      case 'priority':
        return PRIORITY_OPTIONS
      default:
        return []
    }
  }, [currentQid, regions, brands])

  const sheetLoading =
    (currentQid === 'region' && regionsLoading) || (currentQid === 'brand' && modelsLoading)

  // 저장된 답 → 사용자 말풍선 라벨.
  function answerLabel(qid: QuestionId): string {
    switch (qid) {
      case 'region':
        return region ? regionLabel(region) : '-'
      case 'budget':
        return BUDGET_OPTIONS.find((o) => o.value === draft.budgetWon)?.label ?? '-'
      case 'distance':
        return DISTANCE_OPTIONS.find((o) => o.value === draft.monthlyDistanceKm)?.label ?? '-'
      case 'usage':
        return USAGE_OPTIONS.find((o) => o.value === draft.usage)?.label ?? '-'
      case 'brand':
        return draft.brand ?? '브랜드 무관'
      case 'priority':
        return PRIORITY_OPTIONS.find((o) => o.value === draft.priority)?.label ?? '-'
    }
  }

  const onSelect = (value: unknown) => {
    if (currentQid == null) return
    setDraft((d) => ({ ...d, [FIELD_OF[currentQid]]: value }))
    setSheetOpen(false)
    if (cursor === answered) {
      // 진행: 다음 질문으로.
      setAnswered((a) => a + 1)
      setCursor((c) => c + 1)
    } else {
      // 과거 답 수정: 프런티어(원래 진행 지점)로 복귀, 나머지 답은 유지.
      setCursor(answered)
    }
  }

  // 이미 답한 질문을 탭하면 그 질문으로 돌아가 다시 고른다.
  const editQuestion = (i: number) => {
    setCursor(i)
    setSheetOpen(true)
  }

  const restart = () => {
    setDraft({})
    setAnswered(0)
    setCursor(0)
    setSheetOpen(true)
  }

  return (
    <div className="flex flex-col gap-2">
      {/* 누적 대화 */}
      {QUESTION_ORDER.slice(0, Math.min(answered + 1, TOTAL)).map((qid, i) => (
        <div key={qid} className="flex flex-col gap-2">
          <Bubble role="bot" text={QUESTION_PROMPTS[qid]} />
          {i < answered && (
            <button
              type="button"
              onClick={() => editQuestion(i)}
              className="flex justify-end"
              aria-label={`${QUESTION_PROMPTS[qid]} 답변 수정`}
            >
              <span className="group inline-flex max-w-[85%] items-center gap-1 rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-2.5 text-sm leading-relaxed text-white">
                {answerLabel(qid)}
                <span className="text-[11px] text-white/60 group-hover:text-white/90">✎</span>
              </span>
            </button>
          )}
        </div>
      ))}

      {/* 진행 중 + 시트 닫힘 → 다시 열기 */}
      {!done && !sheetOpen && (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="self-start rounded-full border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-100"
        >
          선택지 보기
        </button>
      )}

      {/* 완료: 결과 */}
      {done && (
        <div className="mt-2">
          <Bubble role="bot" text="조건을 바탕으로 추천을 골랐어요 👇 (위 답변을 눌러 수정할 수 있어요)" />
          <div className="mt-3">
            <RecommendResult
              results={results}
              category={category}
              regionLabel={region ? regionLabel(region) : ''}
              onRestart={restart}
            />
          </div>
        </div>
      )}

      {/* 하단 바텀시트 */}
      {currentQid && (
        <ChoiceSheet
          open={sheetOpen}
          title={QUESTION_PROMPTS[currentQid]}
          options={currentOptions}
          loading={sheetLoading}
          onSelect={onSelect}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  )
}

function Bubble({ role, text }: { role: 'bot' | 'user'; text: string }) {
  const isBot = role === 'bot'
  return (
    <div className={isBot ? 'flex justify-start' : 'flex justify-end'}>
      <div
        className={[
          'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
          isBot
            ? 'rounded-tl-sm bg-white text-slate-800 shadow-sm'
            : 'rounded-tr-sm bg-brand-600 text-white',
        ].join(' ')}
      >
        {text}
      </div>
    </div>
  )
}
