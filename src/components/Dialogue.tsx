import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Soldier, type Variant } from './Pixel'
import type { Branch } from '../lib/simulate'

interface Props {
  speaker: string
  avatar: Variant
  lines: string[]
  options: { label: string; picker?: { min: number; max: number; step: number; initial: number } }[]
  onPick: (index: number, value?: number) => void
  branch?: Branch
}

/** 타자기 효과 대사창 + 선택지. Space/Enter로 넘기고 1~4로 고른다. */
export function Dialogue({ speaker, avatar, lines, options, onPick, branch }: Props) {
  const [li, setLi] = useState(0)
  const [chars, setChars] = useState(0)
  const [vals, setVals] = useState<Record<number, number>>({})
  const line = lines[li] ?? ''
  const typing = chars < line.length
  const last = li >= lines.length - 1

  useEffect(() => {
    if (!typing) return
    const t = setTimeout(() => setChars((c) => c + 1), 22)
    return () => clearTimeout(t)
  }, [chars, typing])

  const next = () => {
    if (typing) return setChars(line.length)
    if (!last) {
      setLi(li + 1)
      setChars(0)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next() }
      const n = Number(e.key)
      if (last && !typing && n >= 1 && n <= options.length) onPick(n - 1, vals[n - 1] ?? options[n - 1].picker?.initial)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <motion.div className="dialogue" initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
      <div className="portrait"><Soldier variant={avatar} branch={branch} size={5} rank={avatar === 'buddy' ? '일병' : avatar === 'junior' ? '이병' : '병장'} /></div>
      <div className="speech" onClick={next}>
        <div className="speaker">{speaker}</div>
        <p>{line.slice(0, chars)}<span className="caret">{typing ? '▌' : last ? '' : '▼'}</span></p>
        <AnimatePresence>
          {last && !typing && (
            <motion.div className="options" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.06 } } }}>
              {options.map((o, i) => o.picker ? (
                <motion.div key={o.label} className="opt picker" variants={{ h: { x: -20, opacity: 0 }, s: { x: 0, opacity: 1 } }} onClick={(e) => e.stopPropagation()}>
                  <kbd>{i + 1}</kbd> <span>{o.label}</span>
                  <input type="range" min={o.picker.min} max={o.picker.max} step={o.picker.step}
                    value={vals[i] ?? o.picker.initial} onChange={(e) => setVals({ ...vals, [i]: Number(e.target.value) })} aria-label="월 납입액" />
                  <b>{Math.round((vals[i] ?? o.picker.initial) / 10000)}만 원</b>
                  <button className="btn tiny" onClick={() => onPick(i, vals[i] ?? o.picker!.initial)}>확인</button>
                </motion.div>
              ) : (
                <motion.button key={o.label} className="opt" variants={{ h: { x: -20, opacity: 0 }, s: { x: 0, opacity: 1 } }}
                  onClick={(e) => { e.stopPropagation(); onPick(i) }}>
                  <kbd>{i + 1}</kbd> {o.label}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
