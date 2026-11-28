import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

/** 2.5D 픽셀 무대: 하늘 · 산 · 막사 · 원근 바닥 그리드 */
export function Scene({ children, moving = true }: { children?: ReactNode; moving?: boolean }) {
  return (
    <div className="scene">
      <div className="sky" />
      <div className="sun" />
      <svg className="mountains" viewBox="0 0 160 40" preserveAspectRatio="none" shapeRendering="crispEdges">
        <path d="M0 40 V28 H8 V24 H16 V18 H24 V14 H32 V18 H40 V22 H52 V16 H60 V10 H68 V14 H76 V20 H88 V24 H100 V18 H108 V12 H116 V8 H124 V12 H132 V20 H144 V24 H152 V28 H160 V40 Z" fill="#6f7a4a" />
        <path d="M0 40 V32 H12 V30 H28 V26 H44 V30 H64 V28 H80 V24 H96 V28 H116 V26 H136 V30 H160 V40 Z" fill="#4b5320" />
      </svg>
      <div className="barracks">
        <div className="roof" />
        <div className="wall"><i /><i /><i /><span className="door" /><i /><i /><i /></div>
        <div className="flag"><b /></div>
      </div>
      <div className="ground-wrap">
        <div className={`ground ${moving ? 'moving' : ''}`} />
      </div>
      <motion.div className="actors" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
        {children}
      </motion.div>
      <div className="scanlines" />
    </div>
  )
}
