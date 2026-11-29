import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Dialogue } from '../components/Dialogue'
import { Coin, RankBadge, Soldier } from '../components/Pixel'
import { Scene } from '../components/Scene'
import { EMPTY_CHOICES, SERVICE_MONTHS, currentIndex, fmtYM, simulate, won, type Choices, type Settings } from '../lib/simulate'
import { dueEvent, placeName } from '../lib/story'

export function Play({ settings, onEnd }: { settings: Settings; onEnd: (c: Choices) => void }) {
  const n = SERVICE_MONTHS[settings.branch]
  const now = currentIndex(settings)
  const [p, setP] = useState(0)
  const [choices, setChoices] = useState<Choices>(EMPTY_CHOICES)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [speed, setSpeed] = useState(1)
  const result = useMemo(() => simulate(settings, choices), [settings, choices])
  const m = result.months[Math.min(p, n - 1)]
  const due = p < n ? dueEvent(p, settings, choices, result, done, m.rank) : { show: null, skip: [] }
  const event = due.show
  const fastForward = settings.mode === 'after' && p < now
  const place = event?.place ?? 'field'

  useEffect(() => {
    if (due.skip.length) setDone((d) => { const x = new Set(d); due.skip.forEach((id) => x.add(id)); return x })
  }, [due.skip.join()])

  useEffect(() => {
    if (event) return
    if (p >= n) {
      const t = setTimeout(() => onEnd(choices), 700)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setP(p + 1), (fastForward ? 160 : 950) / speed)
    return () => clearTimeout(t)
  }, [p, event, speed, fastForward, n, choices, onEnd])

  const pick = (i: number, value?: number) => {
    if (!event) return
    setChoices(event.options[i].apply(choices, p, value))
    setDone(new Set(done).add(event.id))
  }

  return (
    <Scene moving={!event} place={place} branch={settings.branch}>
      <AnimatePresence>
        {event && <motion.div key={place} className="place-tag" initial={{ x: -120 }} animate={{ x: 0 }} exit={{ x: -160 }}>{placeName(place, settings.branch)}</motion.div>}
      </AnimatePresence>
      {/* HUD */}
      <div className="hud top">
        <div className="hud-box"><small>날짜</small><b>{fmtYM(m.ym)}</b></div>
        <div className="hud-box"><RankBadge rank={m.rank} /></div>
        <div className="hud-box grow">
          <small>{fastForward ? '⏩ 지난 기록 빨리감기' : `복무 ${Math.min(p + 1, n)} / ${n}개월`}</small>
          <div className="bar"><motion.i animate={{ width: `${(Math.min(p + 1, n) / n) * 100}%` }} /></div>
        </div>
        <button className="btn tiny" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : 1)}>▶ x{speed}</button>
        <button className="btn tiny ghost" onClick={() => onEnd(choices)} title="바로 엔딩">⏭</button>
      </div>

      <div className="stage">
        <motion.div key={m.rank} className="hero" initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }}>
          <motion.div animate={event ? {} : { y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.5 }}>
            <Soldier rank={m.rank} size={8} branch={settings.branch} />
          </motion.div>
          <div className="shadow" />
        </motion.div>

        <AnimatePresence mode="popLayout">
          <motion.div key={p} className="month-card" initial={{ x: 260, rotateY: -60, opacity: 0 }} animate={{ x: 0, rotateY: 0, opacity: 1 }} exit={{ x: -260, rotateY: 60, opacity: 0 }} transition={{ duration: 0.28 }}>
            <div className="mc-date">{fmtYM(m.ym)} · {m.rank}</div>
            <div className="mc-pay">+{won(m.pay)}</div>
            {m.payAssumed && <div className="mc-tag">가정: 최신 봉급 유지</div>}
            {m.paySource === 'supplement' && !m.payAssumed && <div className="mc-tag">국방부 봉급표 보충</div>}
            {m.deposit > 0 && <div className="mc-dep">적금 −{won(m.deposit)}</div>}
            {m.spent > 0 && <div className="mc-spend">지출 −{won(m.spent)}</div>}
            {m.cancelledNow && <div className="mc-cancel">적금 해지! 매칭지원금 소멸</div>}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {m.deposit > 0 && !event && (
            <motion.div key={`coin-${p}`} className="coins" initial={{ y: 0, opacity: 1 }} animate={{ y: -90, opacity: 0 }} transition={{ duration: 0.8 }}>
              <Coin /><Coin /><Coin />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="hud bottom">
        <div className="hud-box"><small>적금 원금</small><b>{won(m.principal)}</b></div>
        <div className="hud-box gold"><small>매칭지원금 (전역 시)</small><b>+{won(m.matching)}</b></div>
        <div className="hud-box cash"><small>{fastForward ? '통장 잔고 (지난 기록)' : '통장 잔고'}</small><b className={m.cash < 0 ? 'neg' : ''}>{fastForward ? '—' : won(m.cash)}</b></div>
      </div>

      <AnimatePresence>
        {event && <Dialogue key={event.id} {...event} branch={settings.branch} onPick={pick} />}
      </AnimatePresence>
    </Scene>
  )
}
