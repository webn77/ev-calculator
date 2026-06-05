/**
 * 입문가이드 도메인 모델 — 충전 커넥터 규격 + 충전 결제 방법(EV-018) + 충전 요금(EV-009).
 * 커넥터·결제는 DB 없이 정확히 보여주려고 코드에서 정적으로 큐레이션한다(이미지·분류·설명 포함).
 */

// ───────────────────────── 충전 속도: 완속/중속/급속 (EV-018) ─────────────────────────

export type ChargerSpeedTone = 'slow' | 'mid' | 'rapid'

/** 충전기 단계별 실용 정보(속도·충전시간·설치 장소). 2026 출력 기준 재분류 반영. */
export type ChargerTier = {
  key: string
  /** 완속/중속/급속. */
  name: string
  /** 충전기 모형 이미지(public/chargers/). */
  image: string
  /** 출력(kW). */
  power: string
  /** 대략 충전시간. */
  time: string
  /** 보통 어디에 있는지. */
  place: string
  tone: ChargerSpeedTone
  note?: string
}

export const CHARGER_TIERS: ChargerTier[] = [
  {
    key: 'slow',
    name: '완속',
    image: '/chargers/slow.png',
    power: '3~7kW',
    time: '완충 4~12시간',
    place: '집·아파트·직장·마트 등 오래 주차하는 곳',
    tone: 'slow',
    note: '요금이 가장 저렴해요.',
  },
  {
    key: 'mid',
    name: '중속',
    image: '/chargers/mid.png',
    power: '30~50kW',
    time: '80%까지 약 1시간 안팎',
    place: '도심 공용주차장·상가 (최근 늘고 있는 단계)',
    tone: 'mid',
  },
  {
    key: 'rapid',
    name: '급속',
    image: '/chargers/fast.png',
    power: '50kW 이상 (초급속 150kW+)',
    time: '80%까지 30~60분 (초급속 15~20분)',
    place: '고속도로 휴게소·공용 충전소',
    tone: 'rapid',
  },
]

// ───────────────────────── 충전 커넥터 규격 (EV-018) ─────────────────────────

export type ConnectorTone = 'slow' | 'rapid' | 'both'

export type Connector = {
  key: string
  /** 표시명(한글). */
  name: string
  /** 영문 표준명. */
  alias: string
  /** 배지 문구(완속·AC 등). */
  badge: string
  /** 색상 톤(완속/급속/겸용). */
  tone: ConnectorTone
  /** 커넥터 단면 도식 이미지 경로(public/). */
  image: string
  description: string
  /** 국내 주력 규격 여부. */
  primary?: boolean
}

export const CONNECTORS: Connector[] = [
  {
    key: 'j1772',
    name: '완속 (Type 1)',
    alias: 'SAE J1772',
    badge: '완속 · AC',
    tone: 'slow',
    image: '/connectors/ac-j1772.png',
    primary: true,
    description:
      '국산 전기차 대부분의 완속(AC) 충전 규격. DC콤보 인렛의 윗부분에 꽂힙니다. 집·직장에서 천천히 충전할 때 써요.',
  },
  {
    key: 'ccs1',
    name: 'DC콤보 (CCS1)',
    alias: 'CCS Combo 1',
    badge: '급속 · DC',
    tone: 'rapid',
    image: '/connectors/dc-ccs1.png',
    primary: true,
    description:
      '국내 급속(DC) 표준. 한 입구에서 윗부분(AC)=완속, 아래 큰 2핀(DC)=급속을 함께 씁니다.',
  },
  {
    key: 'chademo',
    name: '차데모',
    alias: 'CHAdeMO',
    badge: '급속 · DC',
    tone: 'rapid',
    image: '/connectors/dc-chademo.png',
    description: '초기·일본계 급속(DC) 규격. 점차 줄어드는 추세예요.',
  },
  {
    key: 'type2',
    name: 'AC 3상 (Type 2)',
    alias: 'IEC 62196 Type 2',
    badge: '급속 · AC 3상',
    tone: 'rapid',
    image: '/connectors/ac-type2.png',
    description: '유럽 완속·과거 국내 AC 급속 규격. 국내 신차에서는 거의 쓰이지 않아요.',
  },
  {
    key: 'nacs',
    name: 'NACS (테슬라)',
    alias: 'SAE J3400',
    badge: '완속+급속',
    tone: 'both',
    image: '/connectors/nacs-tesla.png',
    description: '테슬라 북미 표준. 한 포트로 완속(AC)·급속(DC)을 모두 처리합니다.',
  },
]

// ───────────────────────── 충전 결제 방법 (EV-018) ─────────────────────────

export type PaymentMethod = {
  key: string
  /** 방법 아이콘(public/payment/). */
  image: string
  title: string
  description: string
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    key: 'card',
    image: '/payment/card-tag.png',
    title: '충전 카드 태그',
    description:
      '충전사업자 카드나 환경부 통합 충전카드(EV이음)를 신청·수령한 뒤, 충전기 리더기에 카드를 갖다 대면(tag) 인증·결제돼요. 아파트 단지 충전기는 그 사업자 카드가 필요할 수 있어요.',
  },
  {
    key: 'nfc',
    image: '/payment/nfc-phone.png',
    title: '휴대폰 NFC',
    description: '카드 없이 휴대폰 NFC를 충전기에 태그해 결제할 수 있어요(앱·간편결제 연동).',
  },
  {
    key: 'qr',
    image: '/payment/qr-scan.png',
    title: 'QR 스캔',
    description: '충전기의 QR을 휴대폰으로 스캔해 앱에서 결제할 수 있어요.',
  },
]

// ───────────────────────── 충전 요금 (EV-009) ─────────────────────────

/** 충전 요금(DB electricity_rates 행). 원/kWh. */
export type ElectricityRate = {
  id: number
  chargeType: string
  pricePerKwh: number
}
