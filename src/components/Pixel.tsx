import type { Rank } from '../data/salary'
import { BRANCH } from '../lib/branch'
import type { Branch } from '../lib/simulate'

type Palette = Record<string, string>

export function PixelArt({ map, palette, size = 6, className }: { map: string[]; palette: Palette; size?: number; className?: string }) {
  const w = map[0].length
  const h = map.length
  return (
    <svg className={className} width={w * size} height={h * size} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges">
      {map.flatMap((row, y) =>
        [...row].map((ch, x) => (palette[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={palette[ch]} /> : null)),
      )}
    </svg>
  )
}

const SOLDIER = [
  '....HHHH....',
  '...HHHHHH...',
  '..hhhhhhhh..',
  '...SSSSSS...',
  '...SeSSeS...',
  '...SSSSSS...',
  '....SmmS....',
  '..UuUUuUUu..',
  '.UUuRRUUuUU.',
  '.uUURRUuUUu.',
  '.SUuUUUUUuS.',
  '..UUuUUuUU..',
  '..BBBBbBBB..',
  '..PpP..PpP..',
  '..PPP..PPP..',
  '..KKK..KKK..',
]

const BASE: Palette = {
  H: '#4b5320', h: '#2f3a1f', S: '#e3b98a', e: '#1c2413', m: '#b9835a',
  U: '#5d6b32', u: '#3e4a22', B: '#2a2016', b: '#e0a526', P: '#4a5528', p: '#36401d', K: '#1c1610',
}
const RANK_COLOR: Record<Rank, string> = { 이병: '#c3b091', 일병: '#c3b091', 상병: '#e0a526', 병장: '#f2c94c' }

export type Variant = 'me' | 'sergeant' | 'buddy' | 'clerk' | 'mom' | 'junior'
export function Soldier({ rank = '이병', size = 6, variant = 'me', branch = '육군' }: { rank?: Rank; size?: number; variant?: Variant; branch?: Branch }) {
  const pal: Palette = { ...BASE, R: RANK_COLOR[rank] }
  if (variant !== 'clerk' && variant !== 'mom') Object.assign(pal, BRANCH[branch].uniform)
  // 해병대는 가슴에 빨간 명찰
  if (branch === '해병대' && variant !== 'clerk' && variant !== 'mom') pal.R = '#c0392b'
  if (variant === 'sergeant') Object.assign(pal, { h: '#a63d2f', R: '#e0a526', U: pal.u })
  if (variant === 'buddy') Object.assign(pal, { S: '#d9a878' })
  if (variant === 'junior') Object.assign(pal, { S: '#f0c89a' })
  if (variant === 'clerk') Object.assign(pal, { H: '#2f3a1f', h: '#e0a526', U: '#c3b091', u: '#a08a5c', R: '#a63d2f', B: '#a63d2f' })
  if (variant === 'mom') Object.assign(pal, { H: '#3b2a1c', h: '#3b2a1c', U: '#a63d2f', u: '#8a3226', R: '#e8dcb5', B: '#5a4632', P: '#5a4632', p: '#4a3a2a', K: '#2a2016' })
  return <PixelArt map={SOLDIER} palette={pal} size={size} className="pixel" />
}

/** 계급장: 이병 1줄 ~ 병장 4줄 */
export function RankBadge({ rank }: { rank: Rank }) {
  const n = { 이병: 1, 일병: 2, 상병: 3, 병장: 4 }[rank]
  const rows = ['.......', ...Array.from({ length: 4 }, (_, i) => (i < n ? '.YYYYY.' : '.......')).flatMap((r) => [r, '.......'])]
  return (
    <span className="rank-badge">
      <PixelArt map={rows} palette={{ Y: '#e0a526' }} size={3} />
      <b>{rank}</b>
    </span>
  )
}

const COIN = ['.YYY.', 'YyYyY', 'YYyYY', 'YyYyY', '.YYY.']
export function Coin({ size = 4 }: { size?: number }) {
  return <PixelArt map={COIN} palette={{ Y: '#f2c94c', y: '#c58a12' }} size={size} />
}
