import type { Branch } from './simulate'

export interface BranchTheme {
  mentor: string // 상황을 안내하는 간부
  home: string // 'field' 장소 이름
  salute: string
  intro: string
  accent: string
  /** 픽셀 캐릭터 팔레트: H 모자 · h 모자 띠 · U/u 전투복 · R 가슴(계급장·명찰) · P/p 바지 */
  uniform: Record<string, string>
}

export const BRANCH: Record<Branch, BranchTheme> = {
  육군: {
    mentor: '행보관', home: '연병장', salute: '충성', accent: '#e0a526',
    intro: '육군은 18개월. 연병장과 훈련장에서 보내는 시간이 많다.',
    uniform: { H: '#4b5320', h: '#2f3a1f', U: '#5d6b32', u: '#3e4a22', P: '#4a5528', p: '#36401d' },
  },
  해군: {
    mentor: '갑판장', home: '함정 갑판', salute: '필승', accent: '#e8dcb5',
    intro: '해군은 20개월. 출항하면 바다 위에서 몇 주씩 지낸다.',
    uniform: { H: '#f2f2ea', h: '#1f3550', U: '#1f3550', u: '#16283d', P: '#1f3550', p: '#16283d' },
  },
  공군: {
    mentor: '주임원사', home: '비행장', salute: '필승', accent: '#8fb3cf',
    intro: '공군은 21개월. 복무는 가장 길지만 그만큼 봉급도 더 받는다.',
    uniform: { H: '#4a6378', h: '#2e4152', U: '#5b7489', u: '#3d5468', P: '#4a6378', p: '#34495c' },
  },
  해병대: {
    mentor: '중대 행정관', home: '해안 훈련장', salute: '필승', accent: '#c0392b',
    intro: '해병대는 18개월. 빨간 명찰을 받기까지 훈련이 혹독하다.',
    uniform: { H: '#5f5a3c', h: '#3f3b26', U: '#6e6a4a', u: '#4e4a32', P: '#5f5a3c', p: '#46422c' },
  },
}
