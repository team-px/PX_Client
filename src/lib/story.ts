import { GOALS, LIMIT_2025, SERVICE_MONTHS, currentIndex, manwon, type Choices, type Goal, type Result, type Settings, type SpendCat } from './simulate'
import type { Rank } from '../data/salary'

export type Place = 'field' | 'px' | 'barracks' | 'leave' | 'gate'
export type Avatar = 'sergeant' | 'buddy' | 'clerk' | 'mom' | 'junior'

export const PLACE_NAME: Record<Place, string> = {
  field: '연병장', px: 'PX', barracks: '생활관', leave: '휴가 중', gate: '위병소',
}

export interface StoryOption {
  label: string
  apply: (c: Choices, p: number) => Choices
}
export interface Ctx { s: Settings; c: Choices; r: Result; p: number; now: number; n: number; rank: Rank }
interface EventDef {
  id: string
  slot: number // 0~1: 남은 기간 중 어디쯤 열리는지
  place: Place
  speaker: string
  avatar: Avatar
  only?: 'before' | 'after'
  cond?: (x: Ctx) => boolean
  lines: (x: Ctx) => string[]
  options: (x: Ctx) => StoryOption[]
}
export type StoryEvent = Omit<EventDef, 'lines' | 'options' | 'cond' | 'slot'> & { lines: string[]; options: StoryOption[] }

const once = (cat: SpendCat, amount: number, label: string) => (c: Choices, p: number): Choices =>
  amount ? { ...c, oneTime: [...c.oneTime, { i: p, amount, cat, label }] } : c
const flag = (f: string) => (c: Choices): Choices => ({ ...c, flags: [...c.flags, f] })
const joined = (x: Ctx) => x.c.joinMonth !== null || (x.s.mode === 'after' && x.s.pastDeposit > 0)
const left = (x: Ctx) => x.n - x.p

// 순서대로 열린다. 결과는 오직 사용자의 선택으로만 갈린다 (무작위 요소 없음).
const EVENTS: EventDef[] = [
  {
    id: 'status', slot: 0, place: 'barracks', speaker: 'PX 행보관', avatar: 'sergeant', only: 'after',
    lines: (x) => [
      `${x.rank} 동지, 지금 복무 ${x.p + 1}개월째다. 전역까지 ${left(x)}개월 남았다.`,
      `통장에 ${manwon(x.s.startCash)}, 적금은 ${x.s.pastDeposit ? `월 ${manwon(x.s.pastDeposit)}씩` : '아직 없음'}. PX엔 한 달에 ${manwon(x.s.pastSpend)} 정도 썼다고?`,
      '지나간 건 못 바꾼다. 남은 기간을 어떻게 살지 같이 정해 보자.',
    ],
    options: () => [{ label: '남은 기간, 제대로 살아보겠습니다!', apply: (c) => c }],
  },
  {
    id: 'join', slot: 0, place: 'barracks', speaker: 'PX 행보관', avatar: 'sergeant',
    cond: (x) => !joined(x),
    lines: (x) => [
      x.s.mode === 'before' ? '어이 신병, 입대 축하한다! 생활관은 마음에 드나?' : '그런데 아직 적금이 없다고? 지금이라도 늦지 않았다.',
      '장병내일준비적금은 넣은 원금만큼 나라가 전역할 때 한 번 더 얹어 준다.',
      '한도는 개인 월 55만 원, 은행 하나에 30만 원까지다. 어떻게 할래?',
    ],
    options: (x) => [
      { label: '은행 두 곳에 나눠서 월 55만 원 꽉!', apply: (c, p) => ({ ...c, joinMonth: p, joinAmount: LIMIT_2025 }) },
      { label: '은행 한 곳만, 월 30만 원', apply: (c, p) => ({ ...c, joinMonth: p, joinAmount: 300000 }) },
      { label: '일단 좀 써 보고 3개월 뒤에 30만 원', apply: (c, p) => ({ ...c, joinMonth: Math.min(p + 3, x.n - 1), joinAmount: 300000 }) },
      { label: '적금? 안 해요', apply: (c) => ({ ...c, joinMonth: null, joinAmount: 0 }) },
    ],
  },
  {
    id: 'px_habit', slot: 0.04, place: 'px', speaker: 'PX 판매병', avatar: 'clerk',
    lines: (x) => [
      x.s.mode === 'before' ? '어서 오십시오! PX는 처음이십니까?' : `또 오셨습니까, ${x.rank}님!`,
      '냉동, 음료, 과자, 화장품까지 다 있습니다. 한 달에 얼마 정도 쓰실 생각이십니까?',
    ],
    options: () => ([[50000, '알뜰하게 월 5만 원'], [100000, '적당히 월 10만 원'], [200000, '먹고 싶은 건 먹자, 월 20만 원'], [300000, 'PX가 제2의 집, 월 30만 원']] as const)
      .map(([amt, label]) => ({ label, apply: (c: Choices, p: number) => ({ ...c, spendFrom: [...c.spendFrom, { from: p, amount: amt }] }) })),
  },
  {
    id: 'raise', slot: 0.12, place: 'field', speaker: 'PX 행보관', avatar: 'sergeant',
    cond: (x) => (x.r.months[x.p]?.deposit ?? 0) < LIMIT_2025 && x.c.cancelMonth === null,
    lines: (x) => [
      x.rank === '일병' ? '일병 진급 축하한다! 봉급 올랐지?' : '봉급 들어왔다. 통장 한번 봐라.',
      joined(x) ? `지금 월 ${manwon(x.r.months[x.p]?.deposit ?? 0)} 넣고 있네. 한도까지 아직 남았다.` : '아직 적금이 없네. 지금 들면 남은 기간만큼은 챙긴다.',
      '한도 변경은 복무 중 딱 한 번이다. 올릴래?',
    ],
    options: (x) => [
      {
        label: joined(x) ? '월 55만 원으로 올린다' : '지금 가입, 월 55만 원',
        apply: (c, p) => (c.joinMonth !== null && c.joinMonth <= p) || (x.s.mode === 'after' && x.s.pastDeposit > 0)
          ? { ...c, raiseMonth: p } : { ...c, joinMonth: p, joinAmount: LIMIT_2025 },
      },
      { label: '지금이 딱 좋아요', apply: (c) => c },
    ],
  },
  {
    id: 'leave1', slot: 0.24, place: 'leave', speaker: '엄마', avatar: 'mom',
    lines: () => ['왔어? 얼굴 많이 탔네… 밥은 잘 먹고?', '이번 휴가 동안 뭐 할 거야?'],
    options: () => [
      { label: '집에서 푹 쉰다 (5만 원)', apply: once('휴가', 50000, '휴가: 집에서 휴식') },
      { label: '친구들 만나서 논다 (20만 원)', apply: once('휴가', 200000, '휴가: 친구들과') },
      { label: '여행 간다 (50만 원)', apply: once('휴가', 500000, '휴가: 여행') },
    ],
  },
  {
    id: 'selfdev', slot: 0.33, place: 'barracks', speaker: 'PX 행보관', avatar: 'sergeant',
    lines: () => ['개인정비 시간이다. 요즘 저녁에 뭐 하냐?', '군대에서 보내는 시간도 전역하면 다 이력이 된다.'],
    options: () => [
      { label: '자격증 공부를 시작한다', apply: flag('study') },
      { label: '체력단련, 특급전사 노린다', apply: flag('fitness') },
      { label: '폰 게임… 과금도 좀 (월 3만 원)', apply: (c, p) => ({ ...c, flags: [...c.flags, 'game'], extraFrom: [...c.extraFrom, { from: p, amount: 30000, cat: '게임 과금' }] }) },
    ],
  },
  {
    id: 'birthday', slot: 0.42, place: 'barracks', speaker: '동기 김일병', avatar: 'buddy',
    lines: () => ['야, 오늘 내 생일인 거 알지?', '생활관 다 같이 냉동 파티 하면 좋겠는데…'],
    options: () => [
      { label: '생활관 냉동 파티 쏜다 (5만 원)', apply: once('선물·경조사', 50000, '동기 생일 파티') },
      { label: '반반 내서 같이 먹자 (2만 원)', apply: once('선물·경조사', 20000, '동기 생일 반반') },
      { label: '손편지로 대신한다 (0원)', apply: (c) => c },
    ],
  },
  {
    id: 'temptation', slot: 0.5, place: 'leave', speaker: '동기 김일병', avatar: 'buddy',
    cond: (x) => (x.r.months[x.p]?.principal ?? 0) > 0 && x.c.cancelMonth === null,
    lines: () => ['야, 이번 휴가 때 폰 바꾸자. 신형 나왔더라.', '적금 깨면 되잖아? 어차피 내 돈인데.'],
    options: () => [
      { label: '참는다. 전역까지 간다', apply: (c) => c },
      { label: '깬다. 지금 쓰자', apply: (c, p) => ({ ...c, cancelMonth: p }) },
    ],
  },
  {
    id: 'px_new', slot: 0.58, place: 'px', speaker: 'PX 판매병', avatar: 'clerk',
    lines: () => ['신상 들어왔습니다! 무선 이어폰, 이번 달만 25만 원입니다.', '동기분들도 벌써 몇 개 사 가셨습니다.'],
    options: () => [
      { label: '산다! (25만 원)', apply: once('PX 쇼핑', 250000, '무선 이어폰') },
      { label: '로션이랑 선크림만 산다 (3만 원)', apply: once('PX 쇼핑', 30000, '화장품') },
      { label: '구경만 하고 나간다', apply: (c) => c },
    ],
  },
  {
    id: 'px_review', slot: 0.66, place: 'px', speaker: 'PX 판매병', avatar: 'clerk',
    cond: (x) => x.c.spendFrom.length > 0,
    lines: (x) => [`${x.rank}님, 요즘도 자주 오십니다!`, '혹시 이번 달부터 PX 쓰는 돈 다시 정해 보시겠습니까?'],
    options: (x) => {
      const cur = [...x.c.spendFrom].reverse()[0]?.amount ?? 100000
      return [
        { label: `지금처럼 월 ${manwon(cur)}`, apply: (c: Choices) => c },
        { label: '줄인다, 월 5만 원', apply: (c: Choices, p: number) => ({ ...c, spendFrom: [...c.spendFrom, { from: p, amount: 50000 }] }) },
        { label: '병장 되면 좀 쓰자, 월 20만 원', apply: (c: Choices, p: number) => ({ ...c, spendFrom: [...c.spendFrom, { from: p, amount: 200000 }] }) },
      ]
    },
  },
  {
    id: 'leave2', slot: 0.74, place: 'leave', speaker: '고등학교 친구', avatar: 'junior',
    lines: () => ['오 휴가 나왔네! 군인 월급 요즘 많이 받는다며?', '오늘 너가 쏘는 거지?'],
    options: () => [
      { label: '오랜만인데 내가 쏜다 (15만 원)', apply: once('휴가', 150000, '휴가: 친구들에게 한턱') },
      { label: '각자 계산하자 (5만 원)', apply: once('휴가', 50000, '휴가: 각자 계산') },
      { label: '부모님 선물 사러 간다 (10만 원)', apply: once('선물·경조사', 100000, '부모님 선물') },
    ],
  },
  {
    id: 'junior', slot: 0.82, place: 'px', speaker: '후임 이이병', avatar: 'junior',
    lines: (x) => [`${x.rank}님! 저희 이번 주 너무 고생했습니다…`, '혹시 냉동 한 번만 사 주실 수 있으십니까?'],
    options: () => [
      { label: '생활관 전원 쏜다 (10만 원)', apply: once('선물·경조사', 100000, '후임들 냉동') },
      { label: '고생한 애들만 (3만 원)', apply: once('선물·경조사', 30000, '후임 몇 명 냉동') },
      { label: '다음에 쏜다', apply: (c) => c },
    ],
  },
  {
    id: 'goal', slot: 0.9, place: 'field', speaker: 'PX 행보관', avatar: 'sergeant',
    lines: () => ['곧 전역이네. 나가면 뭐부터 할 거냐?', '목표를 정해 두면 엔딩에서 달성했는지 알려 주지.'],
    options: () => (Object.keys(GOALS) as Goal[]).map((g) => ({
      label: GOALS[g].amount ? `${GOALS[g].label} (${GOALS[g].amount / 10000}만 원)` : GOALS[g].label,
      apply: (c: Choices) => ({ ...c, goal: g }),
    })),
  },
  {
    id: 'discharge', slot: 1, place: 'gate', speaker: 'PX 행보관', avatar: 'sergeant',
    lines: (x) => [
      '마지막 달이다. 고생 많았다.',
      x.c.cancelMonth === null && (x.r.months[x.p]?.principal ?? 0) > 0
        ? '적금은 전역 후 만기 해지해야 매칭지원금이 붙는다. 은행 앱부터 확인해라.'
        : '적금이 없으니 받을 매칭지원금도 없다. 후임들한테는 꼭 말해 줘라.',
    ],
    options: () => [{ label: '충성! 전역하겠습니다', apply: (c) => c }],
  },
]

function targetOf(e: EventDef, now: number, n: number) {
  return now + Math.round(e.slot * (n - 1 - now))
}

/** 이번 달 보여 줄 이벤트와, 조건이 안 맞아 건너뛸 이벤트 */
export function dueEvent(p: number, s: Settings, c: Choices, r: Result, done: Set<string>, rank: Rank): { show: StoryEvent | null; skip: string[] } {
  const n = SERVICE_MONTHS[s.branch]
  const now = currentIndex(s)
  const x: Ctx = { s, c, r, p, now, n, rank }
  const skip: string[] = []
  for (const e of EVENTS) {
    if (done.has(e.id) || p < now) continue
    if (e.only && e.only !== s.mode) { skip.push(e.id); continue }
    if (targetOf(e, now, n) > p) continue
    if (e.cond && !e.cond(x)) { skip.push(e.id); continue }
    const { id, place, speaker, avatar } = e
    return { show: { id, place, speaker, avatar, lines: e.lines(x), options: e.options(x) }, skip }
  }
  return { show: null, skip }
}
