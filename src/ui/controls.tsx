import { forwardRef, useImperativeHandle, useState, type ComponentProps, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Box, Check, ChevronDown, Clapperboard, Focus, Hand, Minus, Pause, Play, Plus,
  Repeat2, Rotate3d, RotateCw, StepBack, StepForward,
} from 'lucide-react'
import { moves, duration, type Move } from '../model/moves'
import { views, type View, type Studio, type Settings } from '../studio/stage'
import type { Mode } from '../studio/render'
import base from '../assets/base.png'
import walk from '../assets/walk.png'
import run from '../assets/run.png'
import jump from '../assets/jump.png'
import wave from '../assets/wave.png'
import salute from '../assets/salute.png'

const posters = { base, walk, run, jump, wave, salute }
const stroke = { stroke: 'currentColor', strokeWidth: 1.7, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Net() {
  return <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M12 2 21 7v10l-9 5-9-5V7L12 2ZM3 7l9 5 9-5M12 12v10" />
    <path d="m7.5 4.5 9 5v10m-9 0v-10l9-5M3 12l9 5 9-5" strokeWidth="1.3" />
  </svg>
}

function Skeleton() {
  return <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <circle cx="12" cy="4" r="2.1"/><circle cx="4" cy="8.7" r="1.5"/><circle cx="20" cy="8.7" r="1.5"/>
    <circle cx="12" cy="14" r="1.5"/><circle cx="6.8" cy="20.7" r="1.45"/><circle cx="17.2" cy="20.7" r="1.45"/>
    <path d="M5.6 8.7h12.8M12 6.1v6.4m-1 2.7-3.2 4.2m5.2-4.2 3.2 4.2" />
  </svg>
}

function Pixels() {
  return <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <rect x="3" y="4" width="7" height="7" rx=".9"/><rect x="3" y="14" width="7" height="7" rx=".9"/>
    <rect x="13" y="14" width="7" height="7" rx=".9"/>
    <path d="M14 3h2v2h-2zm5 5h2v2h-2zM14 9h1v1h-1z" />
  </svg>
}

function GridPlane() {
  return <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M5.7 5h12.6l4.2 14h-21l4.2-14ZM10 5 8.5 19M14 5l1.5 14M4.7 9h14.6M3.2 13.6h17.6"/>
  </svg>
}

export const modes = [
  { id: 'model', label: 'المجسّم', icon: Box },
  { id: 'mesh', label: 'الشبكة', icon: Net },
  { id: 'skeleton', label: 'الهيكل', icon: Skeleton },
  { id: 'pixels', label: 'البكسل', icon: Pixels },
] as const

export type Popover = 'export' | 'speed' | 'view' | null
type MenuProps = { menu: Popover; toggle: (target: Popover) => void }
type ControlProps = {
  settings: Settings
  set: (patch: Partial<Settings>) => void
  studio: React.RefObject<Studio | null>
}

export function Menu({ show, className, children }: { show: boolean; className: string; children: ReactNode }) {
  return <AnimatePresence>
    {show && <motion.div className={'menu ' + className} initial={{ opacity: 0, scale: 0.96, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 3 }} transition={{ duration: 0.15 }}>
      {children}
    </motion.div>}
  </AnimatePresence>
}

export function IconButton({ label, className = '', tip = 'bottom', ...props }:
  ComponentProps<'button'> & { label: string; tip?: 'bottom' | 'right' | 'top' }) {
  return <button type="button" aria-label={label} data-tip={label} data-side={tip} className={'icon-button ' + className} {...props} />
}

export function Modes({ selected, onSelect }: { selected: Mode; onSelect: (mode: Mode) => void }) {
  return <nav className="modes flex items-center" aria-label="طريقة العرض">
    {modes.map(({ id, label, icon: Icon }) => <button key={id} aria-pressed={selected === id}
      aria-label={label} onClick={() => onSelect(id)}>
      {selected === id && <motion.span layoutId="mode-selection" className="mode-selection" transition={{ type: 'spring', bounce: 0.12, duration: 0.35 }}/>}
      <Icon/><span>{label}</span>
    </button>)}
  </nav>
}

export function MotionRail({ selected, onSelect }: { selected: Move; onSelect: (move: Move) => void }) {
  return <motion.aside className="motions" aria-label="الحركات" initial={{ opacity: 0, x: 12 }}
    animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.44, ease: 'easeOut' }}>
    <h2 className="flex items-center"><Clapperboard size={18} />الحركات</h2>
    <div className="choices flex">
      {moves.map(({ id, label }) => <button key={id} aria-pressed={selected === id}
        onClick={() => onSelect(id)} className="move-choice">
        <img src={posters[id]} draggable={false} alt="" />
        <span>{label}</span>
      </button>)}
    </div>
  </motion.aside>
}

export function Toolbox({ settings, set, studio }: ControlProps) {
  return <motion.div className="toolbox" role="group" aria-label="أدوات المشهد" dir="ltr"
    initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.44 }}>
    <IconButton label="تدوير" tip="right" aria-pressed={settings.tool === 'orbit'} onClick={() => set({ tool: 'orbit' })}><Rotate3d/></IconButton>
    <IconButton label="تحريك المشهد" tip="right" aria-pressed={settings.tool === 'pan'} onClick={() => set({ tool: 'pan' })}><Hand/></IconButton>
    <span className="tool-divide"/>
    <IconButton label="تكبير" tip="right" onClick={() => studio.current?.zoom(1.2)}><Plus/></IconButton>
    <IconButton label="تصغير" tip="right" onClick={() => studio.current?.zoom(1 / 1.2)}><Minus/></IconButton>
    <IconButton label="إعادة ضبط العرض" tip="right" onClick={() => studio.current?.aim('front')}><Focus/></IconButton>
    <span className="tool-divide"/>
    <IconButton label="شبكة الأرضية" tip="right" className="grid-button" aria-pressed={settings.grid}
      onClick={() => set({ grid: !settings.grid })}><GridPlane/></IconButton>
  </motion.div>
}

type CompassAPI = { turn: (yaw: number, pitch: number) => void }

export const Compass = forwardRef<CompassAPI, MenuProps & ControlProps>(function Compass({ menu, toggle, settings, set, studio }, ref) {
  const [angle, setAngle] = useState({ yaw: 0, pitch: 0 })
  useImperativeHandle(ref, () => ({ turn: (yaw, pitch) => {
    if (yaw !== angle.yaw || pitch !== angle.pitch) setAngle({ yaw, pitch })
  } }))
  const yaw = angle.yaw + 0.63, pitch = angle.pitch + 0.47
  const axes = [
    { name: 'X', color: '#ff6b77', dx: Math.cos(yaw), dy: Math.sin(yaw) * Math.sin(pitch), view: 'right' },
    { name: 'Z', color: '#65a7ff', dx: -Math.sin(yaw), dy: Math.cos(yaw) * Math.sin(pitch), view: 'front' },
    { name: 'Y', color: '#63d8a1', dx: 0, dy: -Math.cos(pitch), view: 'top' },
  ] as const
  const match = (Object.keys(views) as View[]).find(key => {
    const view = views[key]
    return Math.cos(angle.yaw - view.yaw) > 0.999 && Math.abs(angle.pitch - view.pitch) < 0.04
  })
  function aim(view: View) { studio.current?.aim(view); toggle(null) }
  return <div className="compass" data-menu="view">
    <svg className="axes" width="94" height="92" viewBox="-47 -46 94 92" aria-label="محاور العرض" direction="ltr">
      {axes.map(({ name, color, dx, dy }) => <g key={name} stroke={color}>
        <path strokeWidth="1.5" opacity=".32" d={`M0 0L${-dx * 32} ${-dy * 32}`}/>
        <circle cx={-dx * 32} cy={-dy * 32} r="3.6" fill={color} opacity=".5"/>
        <path strokeWidth="1.8" d={`M0 0L${dx * 37} ${dy * 37}`}/>
      </g>)}
      <circle cx="0" cy="0" r="3.2" fill="currentColor"/>
      {axes.map(({ name, color, dx, dy, view }) => <g key={name} transform={`translate(${dx * 37} ${dy * 37})`}
        tabIndex={0} role="button" aria-label={views[view].label} className="axis" onClick={() => aim(view)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') aim(view) }}>
        <circle r="9.3" fill={color}/>
        <text textAnchor="middle" fill="#171923" fontSize="11" fontWeight="750" y="3.9">{name}</text>
      </g>)}
    </svg>
    <button className="camera-name flex items-center" aria-label="زاوية العرض" aria-expanded={menu === 'view'} onClick={() => toggle('view')}>
      {settings.spin ? 'تلقائي' : match ? views[match].label : 'حر'}<ChevronDown size={14}/>
    </button>
    <Menu show={menu === 'view'} className="view-menu">
      {(Object.entries(views) as [View, typeof views[View]][]).map(([id, { label }]) => <button key={id} onClick={() => aim(id)}>
        {label}{!settings.spin && match === id && <Check size={16} />}
      </button>)}
      <hr/>
      <button aria-pressed={settings.spin} onClick={() => { set({ spin: !settings.spin }); toggle(null) }}>
        دوران تلقائي<RotateCw size={15}/>
      </button>
    </Menu>
  </div>
})

const speeds = [0.25, 0.5, 0.75, 1, 1.5, 2]
const clock = (seconds: number) => `0:${seconds.toFixed(2).padStart(5, '0')}`

type ClockAPI = { time: (t: number) => void }
export const Player = forwardRef<ClockAPI, ControlProps & MenuProps>(function Player({ settings, set, studio, menu, toggle }, ref) {
  const [time, setTime] = useState(0)
  useImperativeHandle(ref, () => ({ time: setTime }), [])
  const { playing, speed, loop, move } = settings
  const end = duration(move)
  const step = (sign: number) => {
    set({ playing: false })
    studio.current?.step(sign)
  }
  return <motion.section className="player flex items-center" aria-label="تشغيل الحركة" dir="ltr"
    initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42, ease: 'easeOut' }}>
    <div className="transport flex items-center">
      <IconButton label="الإطار السابق" tip="top" onClick={() => step(-1)}><StepBack fill="currentColor"/></IconButton>
      <IconButton label={playing ? 'إيقاف مؤقت' : 'تشغيل'} tip="top" className="play" onClick={() => set({ playing: !playing })}>
        {playing ? <Pause fill="currentColor"/> : <Play className="ml-0.5" fill="currentColor"/>}
      </IconButton>
      <IconButton label="الإطار التالي" tip="top" onClick={() => step(1)}><StepForward fill="currentColor"/></IconButton>
    </div>
    <div className="scrubber flex items-center grow min-w-0">
      <span className="clock current-time">{clock(end * time)}</span>
      <div className="track relative grow" style={{ '--progress': `${100 * time}%` } as React.CSSProperties}>
        <div className="groove"><div><span className="thumb" /></div></div>
        <input type="range" min={0} max={1} step={0.001} value={time} aria-label="الخط الزمني" aria-valuetext={clock(end * time)}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); studio.current?.scrub(true) }}
          onLostPointerCapture={() => studio.current?.scrub(false)}
          onChange={e => studio.current?.seek(+e.target.value)}/>
      </div>
      <span className="clock end-time">{clock(end)}</span>
    </div>
    <span className="divide" />
    <div className="timing flex items-center">
      <IconButton label="تكرار الحركة" tip="top" className="repeat" aria-pressed={loop} onClick={() => set({ loop: !loop })}>
        <Repeat2/>
      </IconButton>
      <div className="speed-control relative" data-menu="speed">
        <button className="speed flex items-center justify-center" aria-label="سرعة الحركة" aria-expanded={menu === 'speed'} onClick={() => toggle('speed')}>
          {speed}x<ChevronDown size={15}/>
        </button>
        <Menu show={menu === 'speed'} className="speed-menu">
          {speeds.map(s => <button key={s} onClick={() => { set({ speed: s }); toggle(null) }} aria-pressed={speed === s}>
            {s}x{speed === s && <Check size={16}/>}
          </button>)}
        </Menu>
      </div>
    </div>
  </motion.section>
})