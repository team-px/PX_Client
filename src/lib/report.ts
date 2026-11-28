import { getAsker } from './ai'
import { GOALS, LIMIT_2025, currentIndex, manwon, simulate, type Choices, type Result, type Settings } from './simulate'

export interface CheckItem {
  text: string
  why: string
  source: string
}

/** 놓친 선택을 바탕으로 '지금 할 일'을 만든다. 각 항목에 출처와 기준일을 단다. */
export function buildChecklist(s: Settings, c: Choices, r: Result): CheckItem[] {
  const items: CheckItem[] = []
  const firstDeposit = r.months.find((m) => m.deposit > 0)
  const maxDeposit = Math.max(0, ...r.months.map((m) => m.deposit))

  if (!firstDeposit || firstDeposit.i > (s.mode === 'before' ? 0 : r.months.length)) {
    items.push({
      text: s.mode === 'before' ? '입대 직후 장병내일준비적금 가입하기' : '오늘 바로 장병내일준비적금 가입하기',
      why: '납입 원금의 100%가 매칭지원금으로 붙어요. 늦게 가입할수록 그만큼 덜 받아요.',
      source: '정책브리핑 장병내일준비적금 안내 (2025.01 기준)',
    })
  }
  if (maxDeposit < LIMIT_2025) {
    items.push({
      text: '은행 두 곳에 나눠 월 55만 원 한도 채우기',
      why: '개인 한도는 월 55만 원이지만 은행 하나는 월 30만 원까지라 두 곳에 나눠야 해요.',
      source: '정책브리핑 납입한도 상향 안내 (2025.01 기준)',
    })
  }
  if (r.cancelled) {
    items.push({
      text: '비상금 통장을 따로 만들고 적금은 끝까지 유지하기',
      why: '중도해지하면 매칭지원금을 받지 못해요.',
      source: '국방부 병 내일준비지원 안내',
    })
  }
  const px = r.spentByCat['PX 생활비'] ?? 0
  const months = s.mode === 'after' ? r.months.length - currentIndex(s) : r.months.length
  if (px / Math.max(1, months) >= 200000) {
    items.push({
      text: 'PX 지출 상한을 정하고 체크카드 사용 알림 켜기',
      why: `남은 기간 PX 생활비로만 ${manwon(px)}을 쓰는 루트였어요. 한 달 상한을 정해 두면 적금 유지가 쉬워져요.`,
      source: 'PX 시뮬레이션 결과',
    })
  }
  if (c.flags.includes('game')) {
    items.push({ text: '게임 과금 정기결제 점검하기', why: '매달 나가는 작은 돈이 전역 때 목돈 차이를 만들어요.', source: 'PX 시뮬레이션 결과' })
  }
  if (c.flags.includes('study')) {
    items.push({ text: '복무 중 국가기술자격 취득 지원 제도 확인하기', why: '군 복무 중 자격증 취득을 지원하는 제도가 있어요. 신청 조건은 부대·국방부 안내로 확인하세요.', source: '국방부 병 복지 안내 책자 (2022년판 — 최신판 확인 필요)' })
  }
  if (c.flags.includes('fitness')) {
    items.push({ text: '체력검정 등급 기준 미리 확인하기', why: '나이대·종목별 등급 기준이 정해져 있어요. 목표 등급까지 남은 기록을 알면 준비가 쉬워요.', source: '국방부 연도별 장병 체력검정 기준 정보 (공공데이터)' })
  }
  items.push({
    text: '적금 한도 변경은 복무 중 1회 — 처음 금액을 신중히',
    why: '기존 가입자는 5만 원 단위로 한 번만 바꿀 수 있어요. (가입 시기별 조건은 은행 상품설명서로 확인)',
    source: '정책브리핑 납입한도 상향 안내 (2025.01 기준)',
  })
  return items
}

/** AI 리포트용 입력 — 숫자는 모두 코드가 계산한 값만 넘긴다. */
export function reportFacts(s: Settings, c: Choices, r: Result, opt: Result) {
  const gap = opt.payout + opt.cash - (r.payout + r.cash)
  return {
    mode: s.mode, branch: s.branch, months: r.months.length,
    totalPay: r.totalPay, payout: r.payout, principal: r.principal, matching: r.matching, interest: r.interest,
    cancelled: r.cancelled, gapToOptimal: Math.max(0, gap), goal: c.goal ? GOALS[c.goal] : null,
    cash: r.cash, totalSpent: r.totalSpent, spentByCat: r.spentByCat,
  }
}

/** AI 엔드포인트가 없을 때 쓰는 규칙 기반 리포트 (행보관 말투) */
export function templateReport(f: ReturnType<typeof reportFacts>): string[] {
  const lines: string[] = []
  lines.push(`${f.months}개월 동안 봉급으로 총 ${manwon(f.totalPay)}을 받았다.`)
  if (f.principal > 0) lines.push(`적금에 ${manwon(f.principal)}을 넣어서 전역할 때 ${manwon(f.payout)}을 받는다. 그중 나라가 얹어 준 매칭지원금이 ${manwon(f.matching)}이다.`)
  else if (!f.cancelled) lines.push('적금을 하나도 안 넣었으니 매칭지원금은 0원이다.')
  const top = Object.entries(f.spentByCat).sort((a, b) => b[1] - a[1])[0]
  if (f.totalSpent > 0 && top) lines.push(`${f.mode === 'after' ? '남은 기간' : '복무 기간'} 동안 ${manwon(f.totalSpent)}을 썼고, 제일 많이 쓴 곳은 ${top[0]}(${manwon(top[1])})다.`)
  lines.push(f.cash >= 0 ? `전역할 때 통장에는 ${manwon(f.cash)}이 남는다.` : `통장이 ${manwon(-f.cash)} 마이너스다. 지출을 줄여야 한다.`)
  if (f.cancelled) lines.push('중간에 적금을 깬 게 제일 아프다. 매칭지원금이 통째로 날아갔다.')
  if (f.gapToOptimal > 10000) lines.push(`최선의 루트보다 ${manwon(f.gapToOptimal)} 덜 받았다. 아래 체크리스트부터 챙겨라.`)
  else lines.push('최선의 루트 그대로다. 잘했다!')
  if (f.goal && f.goal.amount > 0) {
    lines.push(f.payout >= f.goal.amount
      ? `목표였던 ${f.goal.label} ${manwon(f.goal.amount)}, 적금만으로 달성이다.`
      : f.payout + f.cash >= f.goal.amount ? `목표였던 ${f.goal.label} ${manwon(f.goal.amount)}, 적금에 통장 잔고를 보태면 달성이다.`
      : `목표였던 ${f.goal.label}까지 ${manwon(f.goal.amount - f.payout)} 모자란다.`)
  }
  return lines
}

/** AI가 연결돼 있으면 계산 결과를 근거로 리포트를 받는다. 실패하면 규칙 기반 리포트로 대체. */
export async function aiReport(f: ReturnType<typeof reportFacts>, mentor = '행보관'): Promise<{ lines: string[]; byAI: boolean }> {
  const asker = await getAsker()
  if (!asker) return { lines: templateReport(f), byAI: false }
  try {
    const text = await asker.ask(
      `너는 한국 군부대의 ${mentor}이다. 아래 FACTS의 숫자만 근거로 병사의 군생활 돈 관리 리포트를 써라.\n` +
      '- 4~6문장, 한 문장에 한 줄, 반말이지만 따뜻하게.\n- 금액은 "123만 원"처럼 만 원 단위로 쓰고, FACTS에 없는 숫자는 절대 만들지 마라.\n' +
      '- 잘한 점 1개, 아쉬운 점 1개, 전역 후 목표와의 관계를 말해라.\n- 투자 상품·대출은 추천하지 마라.\n- 머리말 없이 문장만 출력.\n\n' +
      `FACTS(JSON, 단위 원): ${JSON.stringify(f)}`,
    )
    const lines = text.split('\n').map((l) => l.replace(/^[-•\d.)\s]+/, '').trim()).filter(Boolean)
    if (!lines.length) throw new Error('empty')
    return { lines, byAI: true }
  } catch {
    return { lines: templateReport(f), byAI: false }
  }
}

/** AI가 쓴 문장 속 금액이 계산값과 맞는지 검사 (만 원 단위) */
export function verifyNumbers(lines: string[], f: ReturnType<typeof reportFacts>) {
  const known = [f.totalPay, f.payout, f.principal, f.matching, f.interest, f.gapToOptimal, f.goal?.amount ?? 0, (f.goal?.amount ?? 0) - f.payout,
    f.cash, -f.cash, f.totalSpent, ...Object.values(f.spentByCat)]
    .map((n) => Math.round(n / 10000))
  const found = lines.join(' ').match(/[\d,]+(?=만 ?원)/g) ?? []
  const bad = found.map((x) => Number(x.replace(/,/g, ''))).filter((v) => !known.some((k) => Math.abs(k - v) <= 1))
  return { checked: found.length, mismatches: bad }
}

export interface Step { title: string; detail: string; gain: number }

/** 내 선택에서 최적 루트까지: 하나씩 고쳤을 때 늘어나는 금액(전역 시 총자산 기준) */
export function optimalSteps(s: Settings, c: Choices): Step[] {
  const now = currentIndex(s)
  const total = (x: Choices) => { const r = simulate(s, x); return r.cash + r.payout }
  const steps: Step[] = []
  let cur = c
  const push = (next: Choices, title: string, detail: string) => {
    const gain = total(next) - total(cur)
    if (gain > 5000) steps.push({ title, detail, gain })
    cur = next
  }
  if (c.cancelMonth !== null) {
    push({ ...cur, cancelMonth: null }, '적금은 끝까지 유지하기',
      '중도해지하면 매칭지원금(원금 100%)이 사라져요. 급한 돈은 적금을 깨지 말고 비상금 통장에서 쓰세요.')
  }
  const startedLate = s.mode === 'before'
    ? (c.joinMonth === null || c.joinMonth > now)
    : (s.pastDeposit === 0 && (c.joinMonth === null || c.joinMonth > now))
  if (startedLate) {
    push({ ...cur, joinMonth: now, joinAmount: Math.max(cur.joinAmount, 300000) },
      s.mode === 'before' ? '입대 첫 달에 바로 가입하기' : '오늘 바로 가입하기',
      '가입이 한 달 늦어질 때마다 그달 넣었을 원금만큼 매칭지원금도 줄어요. 은행 앱의 "장병내일준비적금" 메뉴에서 가입해요.')
  }
  push({ ...cur, joinMonth: now, joinAmount: LIMIT_2025, raiseMonth: null, cancelMonth: null },
    '은행 두 곳에 나눠 월 55만 원 채우기',
    `개인 한도는 월 55만 원, 은행 하나는 월 30만 원까지예요. 예: A은행 30만 원 + B은행 25만 원. ${s.mode === 'after' ? '이미 가입했다면 한도 변경(복무 중 1회)과 다른 은행 추가 가입으로 채워요.' : ''}`)
  return steps
}

export interface Welfare { name: string; what: string; tip: string; hot?: boolean }

/** 국방부 병 복지 안내 책자(2022년판) 항목. 세부 조건은 최신판으로 확인해야 한다. */
export function welfareItems(c: Choices): Welfare[] {
  return [
    { name: '장병내일준비적금', what: '복무 중 적금을 넣으면 전역할 때 원금만큼 매칭지원금을 더해 주는 제도예요.', tip: '은행 앱에서 가입 · 개인 월 55만 원 / 은행별 30만 원', hot: true },
    { name: '국가기술자격 취득 지원', what: '복무 중에 국가기술자격을 딸 수 있도록 지원하는 제도예요.', tip: '응시 방법·지원 범위는 부대 담당자와 최신 안내로 확인', hot: c.flags.includes('study') },
    { name: '현역병 학자금 대출이자 면제', what: '현역병으로 복무하는 동안 학자금 대출 이자 부담을 덜어 주는 제도예요.', tip: '대학 재학 중 대출이 있다면 신청 대상인지 확인' },
    { name: '나라사랑카드', what: '병사 봉급을 받는 카드로, 군 장병용 할인·우대 혜택이 붙어 있어요.', tip: '카드사별 혜택이 다르니 발급 은행 안내 확인' },
    { name: '문화·스포츠 할인 혜택', what: '영화·공연·스포츠 관람 등에서 장병 할인을 받을 수 있어요.', tip: '휴가·외출 전에 할인처를 확인하면 휴가비를 줄일 수 있어요', hot: c.oneTime.some((o) => o.cat === '휴가') },
  ]
}
export const WELFARE_SOURCE = '국방부 병 복지 안내 책자 (2022년판) — 제도가 바뀌었을 수 있으니 최신판으로 확인하세요'
