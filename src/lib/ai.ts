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
    const endpoint = import.meta.env.VITE_AI_ENDPOINT as string | undefined
    if (endpoint) {
      return {
        kind: 'endpoint' as const,
        ask: async (input) => {
          const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) })
          const data = await res.json()
          return (data.text ?? data.output ?? '') as string
        },
      }
    }
    return null
  })()
  return cached
}
