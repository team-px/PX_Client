// AI 중계 서버 — API 키는 여기(서버)에서만 쓴다. 프론트 코드나 레포에 키를 넣지 말 것.
// 요청: POST /api/ai  { messages: [{ role, content }], tools?: [{ name, description, input_schema }] }
// 응답: { text, content, stop_reason }  (도구 호출이 필요하면 stop_reason === 'tool_use')
//
// - 로컬: vite.config.ts 의 devApi 플러그인이 이 함수를 /api/ai 로 연결한다 (npm run dev).
// - Vercel: 이 파일이 그대로 서버리스 함수가 된다. 환경변수 ANTHROPIC_API_KEY 설정.

export async function callAI(body, env = process.env) {
  const key = env.ANTHROPIC_API_KEY
  if (!key) return { status: 500, json: { error: 'ANTHROPIC_API_KEY 가 설정되지 않았습니다 (.env.local 확인)' } }
  const { messages, tools } = body ?? {}
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 40) {
    return { status: 400, json: { error: 'messages required' } }
  }
  const clean = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
    .map((m) => ({ role: m.role, content: typeof m.content === 'string' ? m.content.slice(0, 8000) : m.content }))
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: env.AI_MODEL || 'claude-haiku-5-5',
      max_tokens: 800,
      messages: clean,
      ...(Array.isArray(tools) && tools.length ? { tools: tools.slice(0, 5) } : {}),
    }),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) return { status: 502, json: { error: data?.error?.message || 'ai_failed' } }
  const text = (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('')
  return { status: 200, json: { text, content: data.content, stop_reason: data.stop_reason } }
}

// Vercel 서버리스 함수 진입점
export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json({ ready: !!process.env.ANTHROPIC_API_KEY })
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const out = await callAI(req.body)
  return res.status(out.status).json(out.json)
}
