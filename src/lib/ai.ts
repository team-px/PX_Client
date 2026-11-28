/**
 * AI 연결 계층.
 * 1) claude.ai에 올린 페이지: 페이지 기능(sample)으로 Claude에게 묻는다. API 키가 필요 없다.
 * 2) 직접 배포: VITE_AI_ENDPOINT(서버리스 함수 등, API 키는 서버에만)로 묻는다.
 * 3) 둘 다 없으면 null → 화면은 규칙 기반으로 동작한다.
 * 원칙: 숫자는 코드가 계산하고, AI는 그 숫자를 받아 설명만 한다.
 */

export interface AiTool {
  name: string
  description: string
  inputSchema?: object
  execute: (input: any) => unknown
}
export type Msg = { role: 'user' | 'assistant'; content: string }
export interface Asker {
  kind: 'claude' | 'endpoint'
  ask: (input: string | Msg[], opts?: { tools?: AiTool[]; onText?: (t: string) => void }) => Promise<string>
}

declare global {
  interface Window { claude?: { use: (name: string) => Promise<any> } }
}

let cached: Promise<Asker | null> | null = null

export function getAsker(): Promise<Asker | null> {
  if (cached) return cached
  cached = (async () => {
    try {
      const sample = window.claude ? await window.claude.use('sample') : null
      if (sample) {
        return {
          kind: 'claude' as const,
          ask: async (input, opts) => {
            const res = await sample(input, {
              tools: opts?.tools,
              cache: false,
              modelTier: 'quick',
              onText: opts?.onText ? ({ text }: { text: string }) => opts.onText!(text) : undefined,
            })
            return res.text as string
          },
        }
      }
    } catch { /* 페이지 기능이 없으면 다음 방법으로 */ }
    const endpoint = (import.meta.env.VITE_AI_ENDPOINT as string | undefined) || (import.meta.env.DEV ? '/api/ai' : undefined)
    if (endpoint) {
      try {
        const st = await fetch(endpoint).then((r) => r.json())
        if (!st.ready) return null
      } catch { return null }
      return {
        kind: 'endpoint' as const,
        ask: async (input, opts) => {
          // Anthropic 메시지 형식으로 대화를 이어 가며, 도구 호출이 오면 페이지에서 실행해 결과를 돌려준다.
          const messages: any[] = typeof input === 'string' ? [{ role: 'user', content: input }] : [...input]
          const tools = opts?.tools?.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema ?? { type: 'object', properties: {} } }))
          for (let turn = 0; turn < 4; turn++) {
            const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, tools }) })
            const data = await res.json()
            if (!res.ok) throw Object.assign(new Error(data.error || 'ai_failed'), { code: res.status === 429 ? 'rate_limited' : 'failed' })
            if (data.stop_reason !== 'tool_use' || !opts?.tools) {
              opts?.onText?.(data.text)
              return data.text as string
            }
            messages.push({ role: 'assistant', content: data.content })
            const results = (data.content as any[]).filter((b) => b.type === 'tool_use').map((b) => {
              const tool = opts!.tools!.find((t) => t.name === b.name)
              let out: unknown
              try { out = tool ? tool.execute(b.input) : { error: 'unknown tool' } } catch (e) { out = { error: String(e) } }
              return { type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(out) }
            })
            messages.push({ role: 'user', content: results })
          }
          throw new Error('too_many_tool_calls')
        },
      }
    }
    return null
  })()
  return cached
}
