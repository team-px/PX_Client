import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { getAsker, type Asker, type Msg } from '../lib/ai'
import { BRANCH } from '../lib/branch'
import { LIMIT_2025, SERVICE_MONTHS, currentIndex, simulate, type Branch, type Choices, type Settings } from '../lib/simulate'
import { Soldier } from './Pixel'

const SUGGEST = [
  '적금 안 깼으면 얼마 더 받았어?',
  'PX를 월 5만 원으로 줄이면 전역 때 얼마야?',
  '공군으로 갔으면 얼마 받았을까?',
  '매칭지원금이 정확히 뭐야?',
]

function summarize(s: Settings, c: Choices) {
  const r = simulate(s, c)
  return { 전역후통장잔고: r.cash + r.payout, 통장: r.cash, 적금수령액: r.payout, 원금: r.principal, 매칭지원금: r.matching, 이자: Math.round(r.interest), 봉급합계: r.totalPay, 지출합계: r.totalSpent, 지출항목: r.spentByCat, 복무개월: r.months.length }
}

/** 엔딩에서 간부에게 자유롭게 묻는다. 가정 계산은 AI가 아니라 시뮬레이터(도구)가 한다. */
export function AskMentor({ settings, choices }: { settings: Settings; choices: Choices }) {
  const [asker, setAsker] = useState<Asker | null | undefined>(undefined)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState('')
  const [err, setErr] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const mentor = BRANCH[settings.branch].mentor

  useEffect(() => { getAsker().then(setAsker) }, [])
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight) }, [msgs, live])

  const tools = [
    {
      name: 'what_if',
      description: '사용자의 실제 선택에서 일부만 바꿔 다시 시뮬레이션하고 결과(원)를 돌려준다. 바꾸지 않을 항목은 비워 둔다.',
      inputSchema: {
        type: 'object',
        properties: {
          monthlySaving: { type: 'number', description: '지금부터 적금 월 납입액(원, 0~550000)' },
          keepSaving: { type: 'boolean', description: 'true면 중도해지하지 않은 것으로 계산' },
          pxMonthly: { type: 'number', description: '지금부터 월 PX 생활비(원)' },
          branch: { type: 'string', enum: Object.keys(SERVICE_MONTHS), description: '다른 군종이었다면' },
        },
      },
      execute: (inp: { monthlySaving?: number; keepSaving?: boolean; pxMonthly?: number; branch?: Branch }) => {
        const s2: Settings = inp.branch ? { ...settings, branch: inp.branch } : settings
        const now = currentIndex(s2)
        let c2: Choices = { ...choices }
        if (inp.monthlySaving !== undefined) c2 = { ...c2, joinMonth: now, joinAmount: Math.max(0, Math.min(LIMIT_2025, inp.monthlySaving)), raiseMonth: null }
        if (inp.keepSaving) c2 = { ...c2, cancelMonth: null }
        if (inp.pxMonthly !== undefined) c2 = { ...c2, spendFrom: [{ from: now, amount: Math.max(0, inp.pxMonthly) }] }
        return { 바꾼뒤: summarize(s2, c2), 지금: summarize(settings, choices) }
      },
    },
  ]

  const send = async (q: string) => {
    if (!asker || busy || !q.trim()) return
    const next: Msg[] = [...msgs, { role: 'user', content: q.trim() }]
    setMsgs(next); setDraft(''); setBusy(true); setErr(''); setLive('')
    const system = `너는 한국 ${settings.branch}의 ${mentor}이다. 병사의 군생활 돈 관리 질문에 반말로 짧고 따뜻하게(3~5문장) 답한다.
규칙: 금액은 반드시 아래 현재결과나 what_if 도구 결과에서만 가져오고 직접 계산하거나 지어내지 마라. "~했다면" 질문은 what_if 도구를 불러라. 금액은 "123만 원"처럼 쓴다.
제도 설명: 장병내일준비적금은 개인 월 55만 원·은행별 30만 원 한도, 만기 시 원금 100% 매칭지원금(국방부·정책브리핑 안내 기준). 그 밖의 제도 세부 조건은 모른다고 하고 부대·국방부 최신 안내를 확인하라고 말해라. 투자·대출은 추천하지 않는다.
현재결과(원): ${JSON.stringify(summarize(settings, choices))}`
    try {
      const input: Msg[] = [{ role: 'user', content: system }, { role: 'assistant', content: '알겠다. 질문해라.' }, ...next]
      const text = await asker.ask(input, { tools: asker.kind === 'claude' ? tools : undefined, onText: setLive })
      setMsgs([...next, { role: 'assistant', content: text }])
    } catch (e: any) {
      setErr(e?.code === 'rate_limited' ? '질문이 너무 많아. 잠시 뒤에 다시 물어봐.' : '지금은 답할 수 없어. 잠시 뒤에 다시 해 봐.')
      setMsgs(next)
    } finally { setBusy(false); setLive('') }
  }

  if (asker === undefined) return null
  if (asker === null) {
    return <p className="ask-off">AI가 연결되면 여기서 {mentor}에게 직접 물어볼 수 있어요. (claude.ai에 올린 페이지 또는 VITE_AI_ENDPOINT 설정 시)</p>
  }
  return (
    <div className="ask">
      <div className="ask-head"><Soldier variant="sergeant" branch={settings.branch} rank="병장" size={4} /><div><h3>{mentor}에게 묻기</h3><small>AI 답변 · 금액은 시뮬레이터가 계산</small></div></div>
      <div className="ask-log" ref={box}>
        {msgs.length === 0 && <p className="ask-hint">궁금한 걸 물어봐. "~했으면 얼마야?"도 계산해 줄게.</p>}
        {msgs.map((m, i) => (
          <motion.p key={i} className={`bubble ${m.role}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{m.content}</motion.p>
        ))}
        {busy && <p className="bubble assistant">{live || '…'}</p>}
        {err && <p className="bubble err">{err}</p>}
      </div>
      <div className="ask-chips">{SUGGEST.map((q) => <button key={q} className="chip" disabled={busy} onClick={() => send(q)}>{q}</button>)}</div>
      <form className="ask-form" onSubmit={(e) => { e.preventDefault(); send(draft) }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="예: 적금을 30만 원만 넣었으면?" maxLength={200} />
        <button className="btn tiny" disabled={busy || !draft.trim()}>묻기</button>
      </form>
    </div>
  )
}
