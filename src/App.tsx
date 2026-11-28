import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useState } from 'react'
import type { Choices, Mode, Settings } from './lib/simulate'
import { Ending } from './screens/Ending'
import { Play } from './screens/Play'
import { Setup } from './screens/Setup'
import { Title } from './screens/Title'

type Screen =
  | { name: 'title' }
  | { name: 'setup'; mode: Mode }
  | { name: 'play'; settings: Settings; run: number }
  | { name: 'ending'; settings: Settings; choices: Choices }

// 화면 전환: 픽셀 와이프로 휙휙 넘어간다
const wipe = {
  initial: { clipPath: 'inset(0 0 0 100%)', filter: 'brightness(2)' },
  animate: { clipPath: 'inset(0 0 0 0%)', filter: 'brightness(1)', transition: { duration: 0.35, ease: [0.7, 0, 0.3, 1] as const } },
  exit: { clipPath: 'inset(0 100% 0 0)', transition: { duration: 0.25 } },
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'title' })
  const key = screen.name === 'play' ? `play-${screen.run}` : screen.name
  const onEnd = useCallback((choices: Choices) => {
    setScreen((s) => (s.name === 'play' ? { name: 'ending', settings: s.settings, choices } : s))
  }, [])

  return (
    <main className="app">
      <AnimatePresence mode="wait">
        <motion.div key={key} className="screen" {...wipe}>
          {screen.name === 'title' && <Title onStart={(mode) => setScreen({ name: 'setup', mode })} />}
          {screen.name === 'setup' && (
            <Setup mode={screen.mode} onBack={() => setScreen({ name: 'title' })} onDone={(settings) => setScreen({ name: 'play', settings, run: Date.now() })} />
          )}
          {screen.name === 'play' && <Play settings={screen.settings} onEnd={onEnd} />}
          {screen.name === 'ending' && (
            <Ending settings={screen.settings} choices={screen.choices}
              onRetry={() => setScreen({ name: 'play', settings: screen.settings, run: Date.now() })}
              onHome={() => setScreen({ name: 'title' })} />
          )}
        </motion.div>
      </AnimatePresence>
    </main>
  )
}
