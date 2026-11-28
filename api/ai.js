// Vercel 서버리스 함수 예시: POST /api/ai  { messages: [{role, content}] } → { text }
// API 키는 서버 환경변수(ANTHROPIC_API_KEY)에만 둔다. 프론트 코드에 키를 넣지 말 것.
// 배포 후 프론트 .env 에 VITE_AI_ENDPOINT=/api/ai 를 넣는다.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const { messages } = req.body ?? {}
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 30) {
    return res.status(400).json({ error: 'messages required' })
  }
  const clean = messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 6000) }))
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 600, messages: clean }),
  })
  if (!r.ok) return res.status(502).json({ error: 'ai_failed' })
  const data = await r.json()
  const text = (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('')
  return res.status(200).json({ text })
}
