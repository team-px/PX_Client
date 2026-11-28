import { motion } from 'framer-motion'
import { useState } from 'react'
import { Soldier } from '../components/Pixel'
import { NOW_YM, SERVICE_MONTHS, addMonths, fmtYM, type Branch, type Mode, type Settings } from '../lib/simulate'

const BRANCHES: Branch[] = ['육군', '해병대', '해군', '공군']

export function Setup({ mode, onDone, onBack }: { mode: Mode; onDone: (s: Settings) => void; onBack: () => void }) {
  const [branch, setBranch] = useState<Branch>('육군')
  const defaultYM = mode === 'before' ? addMonths(NOW_YM, 2) : addMonths(NOW_YM, -8)
  const [year, setYear] = useState(Math.floor(defaultYM / 100))
  const [month, setMonth] = useState(defaultYM % 100)
  const [pastDeposit, setPastDeposit] = useState(300000)
  const [pastJoin, setPastJoin] = useState(0)
  const enlistYM = year * 100 + month
  const years = mode === 'before' ? [2026, 2027, 2028] : [2024, 2025, 2026]

  return (
    <div className="setup">
      <motion.div className="setup-card" initial={{ rotateX: 70, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
        <div className="setup-head">
          <Soldier variant="sergeant" size={5} rank="병장" />
          <div>
            <div className="speaker">PX 행보관</div>
            <p>{mode === 'before' ? '입대 서류부터 보자. 언제, 어디로 가나?' : '이미 들어와 있구먼. 지금까지 어떻게 지냈는지 말해 봐.'}</p>
          </div>
        </div>

        <label className="field-label">군종 <em>복무기간 결정</em></label>
        <div className="chips">
          {BRANCHES.map((b) => (
            <button key={b} className={`chip ${b === branch ? 'on' : ''}`} onClick={() => setBranch(b)}>
              {b}<small>{SERVICE_MONTHS[b]}개월</small>
            </button>
          ))}
        </div>

        <label className="field-label">{mode === 'before' ? '입대 예정 연월' : '입대한 연월'}</label>
        <div className="row">
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y}>{y}</option>)}</select>
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}월</option>)}</select>
          <span className="hint">전역 예정 {fmtYM(addMonths(enlistYM, SERVICE_MONTHS[branch] - 1))}</span>
        </div>

        {mode === 'after' && (
          <>
            <label className="field-label">지금 장병내일준비적금에 매달 넣는 돈</label>
            <div className="chips">
              {[0, 100000, 200000, 300000, 400000, 550000].map((v) => (
                <button key={v} className={`chip ${v === pastDeposit ? 'on' : ''}`} onClick={() => setPastDeposit(v)}>{v ? `${v / 10000}만 원` : '미가입'}</button>
              ))}
            </div>
            {pastDeposit > 0 && (
              <>
                <label className="field-label">입대 몇 개월째부터 넣었나</label>
                <select value={pastJoin} onChange={(e) => setPastJoin(Number(e.target.value))}>
                  {Array.from({ length: 12 }, (_, i) => <option key={i} value={i}>{i + 1}개월째</option>)}
                </select>
              </>
            )}
          </>
        )}

        <div className="row end">
          <button className="btn ghost" onClick={onBack}>◀ 뒤로</button>
          <motion.button className="btn" whileTap={{ scale: 0.92 }} disabled={mode === 'after' && enlistYM > NOW_YM}
            onClick={() => onDone({ mode, branch, enlistYM, pastDeposit, pastJoinIndex: pastJoin })}>
            {mode === 'before' ? '입대한다! ▶' : '이어서 살아보기 ▶'}
          </motion.button>
        </div>
      </motion.div>
    </div>
  )
}
