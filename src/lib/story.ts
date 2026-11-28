import { GOALS, LIMIT_2025, SERVICE_MONTHS, currentIndex, type Choices, type Goal, type Result, type Settings } from './simulate'

export interface StoryOption {
  label: string
  apply: (c: Choices, p: number) => Choices
}
export interface StoryEvent {
  id: 'join' | 'raise' | 'temptation' | 'goal'
  speaker: string
  avatar: 'sergeant' | 'buddy'
  lines: string[]
  options: StoryOption[]
}

/** 이 달(p)에 열릴 이벤트. 결과는 오직 사용자 선택으로만 갈린다 (무작위 요소 없음). */
export function eventAt(p: number, s: Settings, c: Choices, r: Result, done: Set<string>): StoryEvent | null {
  const n = SERVICE_MONTHS[s.branch]
  const now = currentIndex(s)
  const dep = r.months[p]?.deposit ?? 0
  const joinedEver = c.joinMonth !== null || (s.mode === 'after' && s.pastDeposit > 0)

  if (!done.has('join') && p === now && !(s.mode === 'after' && s.pastDeposit > 0)) {
    return {
      id: 'join', speaker: 'PX 행보관', avatar: 'sergeant',
      lines: [
        s.mode === 'before' ? '어이 신병, 입대 축하한다!' : '거기 너, 아직 적금 안 들었다며?',
        '장병내일준비적금은 넣은 원금만큼 나라가 전역할 때 한 번 더 얹어 준다.',
        '한도는 개인 월 55만 원, 은행 하나에 30만 원까지다. 어떻게 할래?',
      ],
      options: [
        { label: '은행 두 곳에 나눠서 월 55만 원 꽉!', apply: (c, p) => ({ ...c, joinMonth: p, joinAmount: LIMIT_2025 }) },
        { label: '은행 한 곳만, 월 30만 원', apply: (c, p) => ({ ...c, joinMonth: p, joinAmount: 300000 }) },
        { label: '일단 좀 써 보고 3개월 뒤에 30만 원', apply: (c, p) => ({ ...c, joinMonth: Math.min(p + 3, n - 1), joinAmount: 300000 }) },
        { label: '적금? 안 해요', apply: (c) => ({ ...c, joinMonth: null, joinAmount: 0 }) },
      ],
    }
  }

  const raiseAt = Math.max(2, now + (done.has('join') ? 1 : 0))
  if (!done.has('raise') && p === Math.min(raiseAt, n - 3) && dep < LIMIT_2025 && c.cancelMonth === null) {
    return {
      id: 'raise', speaker: 'PX 행보관', avatar: 'sergeant',
      lines: [
        p === 2 ? '일병 진급 축하한다! 봉급 올랐지?' : '봉급 들어왔다. 통장 한번 봐라.',
        joinedEver ? `지금 월 ${Math.round(dep / 10000)}만 원 넣고 있네. 한도까지 아직 남았다.` : '아직 적금이 없네. 지금이라도 들면 남은 기간만큼은 챙긴다.',
        '한도 변경은 복무 중 딱 한 번이다. 올릴래?',
      ],
      options: [
        {
          label: joinedEver ? '월 55만 원으로 올린다' : '지금 가입, 월 55만 원',
          apply: (c, p) => (joinedEver && c.joinMonth !== null && c.joinMonth <= p) || (s.mode === 'after' && s.pastDeposit > 0)
            ? { ...c, raiseMonth: p }
            : { ...c, joinMonth: p, joinAmount: LIMIT_2025 },
        },
        { label: '지금이 딱 좋아요', apply: (c) => c },
      ],
    }
  }

  const tempAt = Math.min(Math.max(9, now + 2), n - 2)
  if (!done.has('temptation') && p === tempAt && (r.months[p]?.principal ?? 0) > 0) {
    return {
      id: 'temptation', speaker: '동기 김일병', avatar: 'buddy',
      lines: [
        '야, 이번 휴가 때 폰 바꾸자. 신형 나왔더라.',
        '적금 깨면 되잖아? 어차피 내 돈인데.',
      ],
      options: [
        { label: '참는다. 전역까지 간다', apply: (c) => c },
        { label: '깬다. 지금 쓰자', apply: (c, p) => ({ ...c, cancelMonth: p }) },
      ],
    }
  }

  const goalAt = Math.min(Math.max(14, now + 3), n - 1)
  if (!done.has('goal') && p === goalAt) {
    return {
      id: 'goal', speaker: 'PX 행보관', avatar: 'sergeant',
      lines: ['곧 전역이네. 나가면 뭐부터 할 거냐?', '목표를 정해 두면 엔딩에서 달성했는지 알려 주지.'],
      options: (Object.keys(GOALS) as Goal[]).map((g) => ({
        label: GOALS[g].amount ? `${GOALS[g].label} (${GOALS[g].amount / 10000}만 원)` : GOALS[g].label,
        apply: (c: Choices) => ({ ...c, goal: g }),
      })),
    }
  }
  return null
}
