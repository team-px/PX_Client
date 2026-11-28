import react from '@vitejs/plugin-react'
import type { Connect } from 'vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
// @ts-expect-error — 순수 JS 서버 모듈
import { callAI } from './api/ai.js'

/** 로컬에서 /api/ai 를 서버 쪽에서 처리한다. API 키는 브라우저로 나가지 않는다. */
function devApi(env: Record<string, string>): Plugin {
  const mw: Connect.NextHandleFunction = (req, res, next) => {
    if (req.url !== '/api/ai') return next()
    if (req.method === 'GET') {
      res.setHeader('Content-Type', 'application/json')
      return res.end(JSON.stringify({ ready: !!env.ANTHROPIC_API_KEY }))
    }
    if (req.method !== 'POST') return next()
    let raw = ''
    req.on('data', (ch) => { raw += ch })
    req.on('end', async () => {
      let out
      try { out = await callAI(JSON.parse(raw || '{}'), env) } catch { out = { status: 500, json: { error: 'server_error' } } }
      res.statusCode = out.status
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(out.json))
    })
  }
  return {
    name: 'px-dev-api',
    configureServer: (s) => { s.middlewares.use(mw) },
    configurePreviewServer: (s) => { s.middlewares.use(mw) },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '') // VITE_ 가 아닌 값(ANTHROPIC_API_KEY)은 서버에서만 쓰인다
  return {
    base: './',
    plugins: [react(), devApi(env)],
  }
})
