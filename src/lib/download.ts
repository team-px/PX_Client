import { WELFARE_SOURCE, type CheckItem, type Step, type Welfare } from './report'
import { fmtYM, won, type Result, type Settings, type OneTime } from './simulate'

const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!))

export interface ReportData {
  settings: Settings
  r: Result
  bank: number
  best: number
  reportLines: string[]
  steps: Step[]
  checklist: CheckItem[]
  welfare: Welfare[]
  oneTime: OneTime[]
}

export function reportText(d: ReportData) {
  const L: string[] = []
  L.push('[PX 군생활 리포트]')
  L.push(`${d.settings.branch} · ${fmtYM(d.r.months[0].ym)} ~ ${fmtYM(d.r.months[d.r.months.length - 1].ym)} · ${d.settings.mode === 'before' ? '입대 전 시뮬레이션' : '입대 후 남은 기간 시뮬레이션'}`)
  L.push('')
  L.push(`전역 후 통장 잔고: ${won(d.bank)} (복무 중 모은 잔고 ${won(d.r.cash)} + 적금 수령액 ${won(d.r.payout)})`)
  L.push(`최적 루트: ${won(d.best)} / 차이 ${won(Math.max(0, d.best - d.bank))}`)
  L.push('')
  L.push('■ 리포트'); d.reportLines.forEach((l) => L.push(`- ${l}`))
  if (d.steps.length) { L.push(''); L.push('■ 최적 루트로 가려면'); d.steps.forEach((s, i) => L.push(`${i + 1}. ${s.title} (+${won(s.gain)}) — ${s.detail}`)) }
  L.push(''); L.push('■ 지금 할 일'); d.checklist.forEach((c) => L.push(`[ ] ${c.text} (출처: ${c.source})`))
  L.push(''); L.push('■ 챙길 복지 혜택'); d.welfare.forEach((w) => L.push(`- ${w.name}: ${w.what} ${w.tip}`))
  L.push(`  출처: ${WELFARE_SOURCE}`)
  L.push(''); L.push('본 결과는 공공데이터(국방부_병사 봉급 정보)와 공개된 제도 안내를 바탕으로 한 시뮬레이션이며 금융 자문이 아닙니다.')
  return L.join('\n')
}

export function reportHtml(d: ReportData) {
  const rows = (arr: string[]) => arr.join('')
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PX 군생활 리포트</title><style>
body{margin:0;background:#e8dcb5;color:#141a0e;font:15px/1.6 'Galmuri11','Apple SD Gothic Neo','Malgun Gothic',sans-serif}
.wrap{max-width:760px;margin:0 auto;padding:32px 20px}
h1{margin:0;background:#4b5320;color:#f2c94c;padding:14px 18px;font-size:26px}
.meta{background:#2f3a1f;color:#e8dcb5;padding:8px 18px;font-size:13px}
.hero{background:#1c2413;color:#f2c94c;padding:20px 18px;margin-top:16px}
.hero small{color:#c3b091;display:block}.hero b{font-size:36px}
h2{font-size:17px;border-bottom:3px solid #4b5320;padding-bottom:4px;margin-top:26px}
table{width:100%;border-collapse:collapse}td{padding:6px 4px;border-bottom:1px dashed #a08a5c}td:last-child{text-align:right;white-space:nowrap}
.step{background:#fff8e0;border-left:6px solid #e0a526;padding:8px 12px;margin:8px 0}.step b{color:#4b5320}
.gain{float:right;color:#a63d2f;font-weight:700}
li{margin:4px 0}.src{font-size:12px;color:#5a4632}
footer{margin-top:28px;font-size:12px;color:#5a4632}
@media print{body{background:#fff}}
</style></head><body><div class="wrap">
<h1>PX 군생활 리포트</h1>
<div class="meta">${esc(d.settings.branch)} · ${esc(fmtYM(d.r.months[0].ym))} ~ ${esc(fmtYM(d.r.months[d.r.months.length - 1].ym))} · ${d.settings.mode === 'before' ? '입대 전 시뮬레이션' : '입대 후 남은 기간 시뮬레이션'}</div>
<div class="hero"><small>전역 후 통장 잔고 (적금 만기 입금 후)</small><b>${esc(won(d.bank))}</b></div>
<table>
<tr><td>복무 중 모은 통장 잔고</td><td>${esc(won(d.r.cash))}</td></tr>
<tr><td>적금 수령액 (원금 ${esc(won(d.r.principal))} + 매칭 ${esc(won(d.r.matching))} + 이자 ${esc(won(d.r.interest))})</td><td>${esc(won(d.r.payout))}</td></tr>
<tr><td>봉급 합계</td><td>${esc(won(d.r.totalPay))}</td></tr>
<tr><td>지출 합계</td><td>${esc(won(d.r.totalSpent))}</td></tr>
<tr><td>최적 루트였다면</td><td>${esc(won(d.best))}</td></tr>
</table>
<h2>리포트</h2><ul>${rows(d.reportLines.map((l) => `<li>${esc(l)}</li>`))}</ul>
${d.steps.length ? `<h2>최적 루트로 가려면</h2>${rows(d.steps.map((s, i) => `<div class="step"><span class="gain">+${esc(won(s.gain))}</span><b>${i + 1}. ${esc(s.title)}</b><br>${esc(s.detail)}</div>`))}` : '<h2>최적 루트</h2><p>이미 최적 루트입니다.</p>'}
${d.oneTime.length ? `<h2>지출 기록</h2><table>${rows(d.oneTime.map((o) => `<tr><td>${esc(fmtYM(d.r.months[o.i]?.ym ?? 0))} ${esc(o.label)}</td><td>−${esc(won(o.amount))}</td></tr>`))}</table>` : ''}
<h2>지금 할 일</h2><ul>${rows(d.checklist.map((c) => `<li>☐ ${esc(c.text)}<br><span class="src">${esc(c.why)} · 출처: ${esc(c.source)}</span></li>`))}</ul>
<h2>챙길 복지 혜택</h2><ul>${rows(d.welfare.map((w) => `<li><b>${esc(w.name)}</b> — ${esc(w.what)}<br><span class="src">${esc(w.tip)}</span></li>`))}</ul>
<p class="src">출처: ${esc(WELFARE_SOURCE)}</p>
<footer>데이터: 국방부_병사 봉급 정보(공공데이터포털, 공공누리 제3유형). 2024년 이후 봉급은 국방부 군인 봉급표로 보충. 본 결과는 시뮬레이션이며 금융 자문이 아닙니다.</footer>
</div></body></html>`
}

export function downloadReport(d: ReportData) {
  const blob = new Blob([reportHtml(d)], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `PX_군생활리포트_${d.settings.branch}_${d.r.months[0].ym}.html`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
