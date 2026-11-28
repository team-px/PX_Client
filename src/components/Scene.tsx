import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import type { Place } from '../lib/story'
import { BRANCH } from '../lib/branch'
import type { Branch } from '../lib/simulate'

function Field() {
  return (
    <>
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
    </>
  )
}

const ITEMS = ['#a63d2f', '#e0a526', '#e8dcb5', '#6b7a3a', '#3b6e8f', '#c3b091', '#f2c94c', '#8a3226']
function PX() {
  return (
    <div className="bg px-bg">
      <div className="px-sign">PX<small>국군복지단</small></div>
      <div className="shelves">
        {[0, 1, 2].map((r) => (
          <div key={r} className="shelf">
            {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ background: ITEMS[(i * 3 + r * 5) % ITEMS.length], height: 18 + ((i + r) % 3) * 8 }} />)}
          </div>
        ))}
      </div>
      <div className="fridge">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ background: ITEMS[(i * 5) % ITEMS.length] }} />)}</div>
      <div className="counter"><span>계산대</span></div>
      <div className="floor tiles" />
    </div>
  )
}

function Barracks() {
  return (
    <div className="bg bk-bg">
      <div className="window"><span /></div>
      <div className="lockers">{Array.from({ length: 6 }, (_, i) => <i key={i}><b /></i>)}</div>
      <div className="bunks">
        {[0, 1, 2].map((i) => <div key={i} className="bunk"><span className="blanket" /><span className="pillow" /></div>)}
      </div>
      <div className="floor wood" />
    </div>
  )
}

function Leave() {
  return (
    <div className="bg lv-bg">
      <div className="dusk-sun" />
      <div className="skyline">{[60, 110, 80, 140, 95, 125, 70, 150, 90, 115, 75].map((h, i) => <i key={i} style={{ height: h }}><b /><b /><b /></i>)}</div>
      <div className="bus"><span>시외버스</span><i /><i /></div>
      <div className="floor road" />
    </div>
  )
}

/** 해군: 바다 위 함정 갑판 */
function NavyHome({ moving }: { moving: boolean }) {
  return (
    <div className="bg navy-bg">
      <div className="sky sea-sky" />
      <div className="sun" />
      <div className={`sea ${moving ? 'moving' : ''}`} />
      <div className="ship-far" />
      <div className="deck">
        <div className="bridge"><i /><i /><i /></div>
        <div className="mast" />
        <div className="rail" />
      </div>
    </div>
  )
}

/** 공군: 활주로와 격납고 */
function AirHome({ moving }: { moving: boolean }) {
  return (
    <div className="bg air-bg">
      <div className="sky air-sky" />
      <div className={`jet ${moving ? 'flying' : ''}`}><b /><i /></div>
      <div className="hangar"><span /></div>
      <div className="tower"><i /></div>
      <div className={`floor runway ${moving ? 'moving' : ''}`} />
    </div>
  )
}

/** 해병대: 해안 훈련장 */
function MarineHome({ moving }: { moving: boolean }) {
  return (
    <div className="bg mc-bg">
      <div className="sky" />
      <div className="sun" />
      <div className={`sea far ${moving ? 'moving' : ''}`} />
      <div className="kaav" />
      <div className="mc-sign">해병대</div>
      <div className="floor beach" />
    </div>
  )
}

function Gate({ salute }: { salute: string }) {
  return (
    <div className="bg gt-bg">
      <div className="sky" />
      <div className="gate-arch"><span>{salute.split('').join(' ')}</span></div>
      <div className="guardbox" />
      <div className="floor field-floor" />
    </div>
  )
}

/** 2.5D 픽셀 무대. 장소가 바뀌면 배경이 휙 넘어간다. */
export function Scene({ children, moving = true, place = 'field', branch = '육군' }: { children?: ReactNode; moving?: boolean; place?: Place; branch?: Branch }) {
  return (
    <div className="scene">
      <AnimatePresence mode="sync">
        <motion.div key={place} className="backdrop" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.4, ease: [0.7, 0, 0.3, 1] }}>
          {place === 'field' && branch === '해군' && <NavyHome moving={moving} />}
          {place === 'field' && branch === '공군' && <AirHome moving={moving} />}
          {place === 'field' && branch === '해병대' && <MarineHome moving={moving} />}
          {place === 'field' && branch === '육군' && (
            <>
              <Field />
              <div className="ground-wrap"><div className={`ground ${moving ? 'moving' : ''}`} /></div>
            </>
          )}
          {place === 'px' && <PX />}
          {place === 'barracks' && <Barracks />}
          {place === 'leave' && <Leave />}
          {place === 'gate' && <Gate salute={BRANCH[branch].salute} />}
        </motion.div>
      </AnimatePresence>
      <motion.div className="actors" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
        {children}
      </motion.div>
      <div className="scanlines" />
    </div>
  )
}
