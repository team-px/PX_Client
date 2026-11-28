import { motion } from 'framer-motion'
import { Scene } from '../components/Scene'
import { Soldier } from '../components/Pixel'
import type { Mode } from '../lib/simulate'

export function Title({ onStart }: { onStart: (m: Mode) => void }) {
  return (
    <Scene>
      <div className="title-wrap">
        <motion.h1 className="logo" initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
          PX
        </motion.h1>
        <motion.p className="tagline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
          입대 전 5분, 18개월 군생활을 미리 살아보고<br />놓칠 뻔한 수백만 원을 지금 챙기는 시뮬레이션
        </motion.p>
        <div className="title-hero"><Soldier size={9} /></div>
        <div className="mode-buttons">
          <motion.button className="btn big" whileHover={{ y: -4 }} whileTap={{ scale: 0.94 }} onClick={() => onStart('before')}>
            <small>MODE 1</small>입대 전<span>처음부터 살아보기</span>
          </motion.button>
          <motion.button className="btn big alt" whileHover={{ y: -4 }} whileTap={{ scale: 0.94 }} onClick={() => onStart('after')}>
            <small>MODE 2</small>입대 후<span>남은 기간 다시 살아보기</span>
          </motion.button>
        </div>
        <p className="footnote">데이터: 국방부_병사 봉급 정보(공공데이터포털) · 공공누리 제3유형 · 금융 자문이 아닙니다</p>
      </div>
    </Scene>
  )
}
