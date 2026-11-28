import { salaryFor, type Rank } from '../data/salary'

export type Branch = '육군' | '해병대' | '해군' | '공군'
export type Mode = 'before' | 'after'

// 가정값 — 화면의 "계산 근거"에 그대로 공개한다.
export const SERVICE_MONTHS: Record<Branch, number> = { 육군: 18, 해병대: 18, 해군: 20, 공군: 21 }
export const RANK_MONTHS = { 이병: 2, 일병: 6, 상병: 6 } // 나머지는 병장 (정상 진급 가정)
export const BANK_RATE = 0.05 // 은행 기본금리 연 5% (15개월 이상 가입 기준, 단리 근사)
export const MATCH_RATE = 1.0 // 매칭지원금: 납입 원금의 100% (2024년 이후 납입분)
export const LIMIT_2025 = 550000 // 2025년 1월부터 개인별 월 한도
export const LIMIT_OLD = 400000 // 2024년까지 개인별 월 한도
export const BANK_LIMIT = 300000 // 은행별 월 한도
export const NOW_YM = 202611

export interface Settings {
  mode: Mode
  branch: Branch
  enlistYM: number // YYYYMM
  /** 입대 후 모드: 이미 넣고 있는 월 납입액(0 = 미가입) */
  pastDeposit: number
  /** 입대 후 모드: 몇 개월차부터 넣었는지 (0-base) */
  pastJoinIndex: number
}

export interface Choices {
  joinMonth: number | null
  joinAmount: number
  raiseMonth: number | null
  cancelMonth: number | null
  goal: Goal | null
}

export type Goal = '여행' | '자취' | '학비' | '모으기'
export const GOALS: Record<Goal, { label: string; amount: number }> = {
  여행: { label: '전역 여행', amount: 3000000 },
  자취: { label: '자취 보증금', amount: 5000000 },
  학비: { label: '복학 학비', amount: 4000000 },
  모으기: { label: '그냥 최대한 모으기', amount: 0 },
}

export interface MonthState {
  i: number
  ym: number
  rank: Rank
  pay: number
  payAssumed: boolean
  paySource: 'public-data' | 'supplement'
  deposit: number
  principal: number
  matching: number
  pocket: number // 이번 달 손에 남는 돈
  cancelledNow: boolean
}

export interface Result {
  months: MonthState[]
  totalPay: number
  totalPocket: number
  principal: number
  interest: number
  matching: number
  payout: number // 전역 때 받는 적금 수령액
  cancelled: boolean
}

export function addMonths(ym: number, n: number) {
  const y = Math.floor(ym / 100)
  const m = (ym % 100) - 1 + n
  return (y + Math.floor(m / 12)) * 100 + ((m % 12) + 12) % 12 + 1
}
export function monthsBetween(a: number, b: number) {
  return (Math.floor(b / 100) - Math.floor(a / 100)) * 12 + (b % 100) - (a % 100)
}
export function fmtYM(ym: number) {
  return `${Math.floor(ym / 100)}.${String(ym % 100).padStart(2, '0')}`
}
export function won(n: number) {
  return `${Math.round(n).toLocaleString('ko-KR')}원`
}
export function manwon(n: number) {
  const v = Math.round(n / 10000)
  return `${v.toLocaleString('ko-KR')}만 원`
}

export function rankAt(i: number): Rank {
  if (i < RANK_MONTHS.이병) return '이병'
  if (i < RANK_MONTHS.이병 + RANK_MONTHS.일병) return '일병'
  if (i < RANK_MONTHS.이병 + RANK_MONTHS.일병 + RANK_MONTHS.상병) return '상병'
  return '병장'
}

export function limitFor(ym: number) {
  return ym >= 202501 ? LIMIT_2025 : LIMIT_OLD
}

export function currentIndex(s: Settings) {
  if (s.mode === 'before') return 0
  const n = SERVICE_MONTHS[s.branch]
  return Math.max(0, Math.min(n - 1, monthsBetween(s.enlistYM, NOW_YM)))
}

/** 월별 납입액을 정한다: 입대 후 모드의 과거 기록 → 선택(가입/증액/해지) 순으로 적용 */
function depositAt(i: number, ym: number, s: Settings, c: Choices): number {
  if (c.cancelMonth !== null && i >= c.cancelMonth) return 0
  let amount = 0
  if (s.mode === 'after' && s.pastDeposit > 0 && i >= s.pastJoinIndex) amount = s.pastDeposit
  if (c.joinMonth !== null && i >= c.joinMonth) amount = c.joinAmount
  if (c.raiseMonth !== null && i >= c.raiseMonth) amount = Math.max(amount, LIMIT_2025)
  return Math.min(amount, limitFor(ym))
}

export function simulate(s: Settings, c: Choices): Result {
  const n = SERVICE_MONTHS[s.branch]
  const months: MonthState[] = []
  let principal = 0
  let interest = 0
  let totalPay = 0
  let totalPocket = 0
  let refunded = 0
  const cancelled = c.cancelMonth !== null

  for (let i = 0; i < n; i++) {
    const ym = addMonths(s.enlistYM, i)
    const rank = rankAt(i)
    const { amount: pay, row, assumed } = salaryFor(ym, rank)
    const deposit = Math.min(depositAt(i, ym, s, c), pay)
    const cancelledNow = c.cancelMonth === i
    if (cancelledNow) {
      // 중도해지: 원금만 돌려받고 매칭지원금·이자는 받지 못한다고 단순화
      refunded = principal
      principal = 0
      interest = 0
    }
    principal += deposit
    if (!cancelled) interest += deposit * BANK_RATE * ((n - i) / 12)
    const pocket = pay - deposit + (cancelledNow ? refunded : 0)
    totalPay += pay
    totalPocket += pocket
    months.push({
      i, ym, rank, pay, payAssumed: assumed, paySource: row.source, deposit,
      principal, matching: cancelled && i >= (c.cancelMonth ?? 0) ? 0 : principal * MATCH_RATE,
      pocket, cancelledNow,
    })
  }
  const matching = cancelled ? 0 : principal * MATCH_RATE
  return {
    months, totalPay, totalPocket, principal, interest, matching,
    payout: principal + interest + matching, cancelled,
  }
}

/** 지금 시점부터 최선의 선택을 했을 때 (가입 즉시 한도, 해지 없음) */
export function optimalChoices(s: Settings): Choices {
  const now = currentIndex(s)
  return { joinMonth: now, joinAmount: LIMIT_2025, raiseMonth: null, cancelMonth: null, goal: null }
}

export const EMPTY_CHOICES: Choices = { joinMonth: null, joinAmount: 0, raiseMonth: null, cancelMonth: null, goal: null }
