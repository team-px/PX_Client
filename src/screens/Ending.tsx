import { animate, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Soldier } from '../components/Pixel'
import { BRANCH } from '../lib/branch'
import { AskMentor } from '../components/AskMentor'
import { SALARY_TABLE } from '../data/salary'
import { WELFARE_SOURCE, aiReport, buildChecklist, optimalSteps, reportFacts, verifyNumbers, welfareItems } from '../lib/report'
import { downloadReport, reportText, type ReportData } from '../lib/download'
import {
  BANK_LIMIT, BANK_RATE, LIMIT_2025, LIMIT_OLD, RANK_MONTHS, SERVICE_MONTHS,
  fmtYM, manwon, optimalChoices, simulate, won, type Choices, type Settings,
} from '../lib/simulate'

function CountUp({ value }: { value: number }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const c = animate(0, value, { duration: 1.2, ease: 'easeOut', onUpdate: setV })
    return () => c.stop()
  }, [value])
  return <>{won(v)}</>
}

export function Ending({ settings, choices, onRetry, onHome }: { settings: Settings; choices: Choices; onRetry: () => void; onHome: () => void }) {
  const r = useMemo(() => simulate(settings, choices), [settings, choices])
  const opt = useMemo(() => simulate(settings, optimalChoices(settings, choices)), [settings, choices])
  const facts = useMemo(() => reportFacts(settings, choices, r, opt), [settings, choices, r, opt])
  const checklist = useMemo(() => buildChecklist(settings, choices, r), [settings, choices, r])
  const [report, setReport] = useState<{ lines: string[]; byAI: boolean } | null>(null)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const steps = useMemo(() => optimalSteps(settings, choices), [settings, choices])
  const welfare = useMemo(() => welfareItems(choices), [choices])
  const mine = r.payout + r.cash
  const best = opt.payout + opt.cash
  const cats = Object.entries(r.spentByCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
  const maxCat = Math.max(1, ...cats.map(([, v]) => v))
  const gap = Math.max(0, best - mine)
  const usedRows = SALARY_TABLE.filter((row) => r.months.some((m) => m.ym >= row.start && m.ym <= row.end))

  useEffect(() => { aiReport(facts, BRANCH[settings.branch].mentor).then(setReport) }, [facts, settings.branch])
  const data: ReportData = { settings, r, bank: mine, best, reportLines: report?.lines ?? [], steps, checklist, welfare, oneTime: choices.oneTime }
  const copy = async () => {
    try { await navigator.clipboard.writeText(reportText(data)); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* 복사 거부 */ }
  }
  const verify = report ? verifyNumbers(report.lines, facts) : null

  return (
    <div className="ending">
      <motion.div className="ending-banner" initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
        <span>{BRANCH[settings.branch].salute}! 전역을 축하합니다</span>
        <small>{settings.branch} · {fmtYM(r.months[0].ym)} ~ {fmtYM(r.months[r.months.length - 1].ym)}</small>
      </motion.div>

      <div className="ending-grid">
        <motion.section className="panel" initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
          <h3>전역 후 통장 잔고 <em className="sub">적금 만기 입금 후</em></h3>
          <div className="big-num"><CountUp value={mine} /></div>
          <ul className="breakdown">
            <li>복무 중 모은 통장 잔고 <b className={r.cash < 0 ? 'neg' : ''}>{won(r.cash)}</b></li>
            <li>+ 적금 수령액 <b>{won(r.payout)}</b></li>
            <li className="sub">└ 납입 원금 <b>{won(r.principal)}</b></li>
            <li className="sub">└ 매칭지원금 (원금 100%) <b className="gold">{won(r.matching)}</b></li>
            <li className="sub">└ 은행 이자 (연 {BANK_RATE * 100}% 근사) <b>{won(r.interest)}</b></li>
            <li>복무 중 받은 봉급 합계 <b>{won(r.totalPay)}</b></li>
          </ul>
          <h3>{settings.mode === 'after' ? '남은 기간' : '복무 기간'} 지출 {won(r.totalSpent)}</h3>
          <div className="spend-bars">
            {cats.map(([k, v], i) => (
              <div key={k}><span>{k}</span><motion.i initial={{ width: 0 }} animate={{ width: `${(v / maxCat) * 100}%` }} transition={{ delay: 0.4 + i * 0.08 }} /><b>{manwon(v)}</b></div>
            ))}
          </div>
          {choices.oneTime.length > 0 && (
            <ul className="events-log">{choices.oneTime.map((o, i) => <li key={i}><span>{fmtYM(r.months[o.i]?.ym ?? 0)}</span>{o.label}<b>−{won(o.amount)}</b></li>)}</ul>
          )}
          <h3>최적 루트와 비교</h3>
          <div className="compare">
            <div><span>내 루트</span><motion.i initial={{ width: 0 }} animate={{ width: `${(mine / best) * 100}%` }} transition={{ delay: 0.5, duration: 0.8 }} /><b>{manwon(mine)}</b></div>
            <div><span>최적 루트</span><motion.i className="best" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ delay: 0.5, duration: 0.8 }} /><b>{manwon(best)}</b></div>
          </div>
          <motion.p className={`verdict ${gap > 10000 ? 'bad' : 'good'}`} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.3, type: 'spring' }}>
            {gap > 10000 ? `최적 루트보다 ${manwon(gap)} 덜 받았습니다` : '최적 루트 달성! 완벽한 군생활'}
          </motion.p>
          {steps.length > 0 && (
            <div className="route">
              <h3>최적 루트로 가려면</h3>
              {steps.map((st, i) => (
                <motion.div key={st.title} className="route-step" initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 1.5 + i * 0.15 }}>
                  <div className="rs-head"><kbd>{i + 1}</kbd><b>{st.title}</b><span>+{manwon(st.gain)}</span></div>
                  <p>{st.detail}</p>
                </motion.div>
              ))}
            </div>
          )}
          <button className="btn tiny ghost" onClick={() => setOpen(!open)}>{open ? '▲' : '▼'} 이 금액은 어떻게 나왔나</button>
          {open && (
            <div className="basis">
              <p><b>봉급:</b> 국방부_병사 봉급 정보(공공데이터포털, 2023년까지). 2024~2026년은 국방부 군인 봉급표로 보충, 그 이후는 2026년 금액 유지로 가정.</p>
              <table><thead><tr><th>기간</th><th>이병</th><th>일병</th><th>상병</th><th>병장</th><th>출처</th></tr></thead>
                <tbody>{usedRows.map((row) => (
                  <tr key={row.start}><td>{fmtYM(row.start)}~{fmtYM(row.end)}</td><td>{won(row.이병)}</td><td>{won(row.일병)}</td><td>{won(row.상병)}</td><td>{won(row.병장)}</td><td>{row.source === 'public-data' ? '공공데이터' : '봉급표 보충'}</td></tr>
                ))}</tbody></table>
              <p><b>진급(가정):</b> 이병 {RANK_MONTHS.이병}개월 → 일병 {RANK_MONTHS.일병}개월 → 상병 {RANK_MONTHS.상병}개월 → 병장 나머지. 복무기간 {settings.branch} {SERVICE_MONTHS[settings.branch]}개월.</p>
              <p><b>적금:</b> 개인 월 한도 {won(LIMIT_2025)}(2025.01~, 이전 {won(LIMIT_OLD)}), 은행별 {won(BANK_LIMIT)}. 만기 시 납입 원금 100% 매칭지원금. 이자는 연 {BANK_RATE * 100}% 단리 근사. 중도해지 시 원금만 돌려받는다고 단순화. — 정책브리핑(2025.01) 기준</p>
              <p><b>최적 루트:</b> 지출 선택은 그대로 두고, 적금만 {settings.mode === 'before' ? '입대 첫 달부터' : '지금부터'} 월 55만 원 납입·해지 없음으로 바꾼 경우.</p>
              <p><b>지출:</b> PX 생활비·휴가비·선물 등은 시뮬레이션에서 고른 예시 금액이며 실제 가격 자료가 아닙니다. {settings.mode === 'after' ? '통장 잔고는 입력한 현재 잔고에서 출발합니다.' : '선택 전 PX 생활비는 월 10만 원으로 가정합니다.'}</p>
            </div>
          )}
        </motion.section>

        <motion.section className="panel" initial={{ x: 80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.35 }}>
          <div className="report-head">
            <Soldier variant="sergeant" size={4} rank="병장" branch={settings.branch} />
            <div>
              <h3>당신의 군생활 리포트</h3>
              <small>{report?.byAI ? 'AI 작성 · 숫자는 계산값만 사용' : `${BRANCH[settings.branch].mentor} (규칙 기반)`}</small>
            </div>
          </div>
          {report ? report.lines.map((l, i) => (
            <motion.p key={i} className="report-line" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.25 }}>{l}</motion.p>
          )) : <p className="report-line">리포트 작성 중…</p>}
          {verify && (
            <div className={`verify ${verify.mismatches.length ? 'warn' : 'ok'}`}>
              {verify.mismatches.length ? `⚠ 계산값과 다른 숫자 ${verify.mismatches.length}개 발견 — 계산 근거를 확인하세요` : `✓ 리포트 속 금액 ${verify.checked}개를 계산값과 대조했습니다`}
            </div>
          )}

          <AskMentor settings={settings} choices={choices} />

          <h3 className="mt">지금 할 일 체크리스트</h3>
          <ul className="checklist">
            {checklist.map((c, i) => (
              <motion.li key={c.text} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 + i * 0.12 }}>
                <label><input type="checkbox" /> <span>{c.text}</span></label>
                <details><summary>이게 뭐예요?</summary><p>{c.why}</p><small>출처: {c.source}</small></details>
              </motion.li>
            ))}
          </ul>

          <h3 className="mt">챙길 복지 혜택</h3>
          <div className="welfare">
            {welfare.map((w) => (
              <details key={w.name} className={w.hot ? 'hot' : ''}>
                <summary>{w.hot && <i>추천</i>}{w.name}</summary>
                <p>{w.what}</p><small>{w.tip}</small>
              </details>
            ))}
          </div>
          <p className="src-note">출처: {WELFARE_SOURCE}</p>
        </motion.section>
      </div>

      <div className="row center">
        <button className="btn" onClick={() => downloadReport(data)} disabled={!report}>⬇ 리포트 다운로드</button>
        <button className="btn ghost" onClick={copy} disabled={!report}>{copied ? '✓ 복사됨' : '리포트 텍스트 복사'}</button>
        <button className="btn ghost" onClick={onRetry}>↻ 다른 선택으로 다시 살아보기</button>
        <button className="btn ghost" onClick={onHome}>처음으로</button>
      </div>
      <p className="footnote">본 결과는 공공데이터와 공개된 제도 안내를 바탕으로 한 시뮬레이션이며 금융 자문이 아닙니다. 제도는 바뀔 수 있으니 은행·국방부 안내를 확인하세요.</p>
    </div>
  )
}
