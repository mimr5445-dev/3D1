import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { CircleHelp, Maximize, Minimize, Moon, Pause, Pencil, Play, Sun } from 'lucide-react'
import mark from './assets/mark.svg?inline'
import { moves, type Move } from './model/moves'
import { person } from './model/cast'
import { Studio, initialSettings, type Settings } from './studio/stage'
import { Compass, IconButton, Modes, Player, Toolbox, type Popover } from './ui/controls'
import { Library } from './ui/library'
import { ExportButton, Guide } from './ui/dialogs'

export default function App() {
  const studio = useRef<Studio | null>(null)
  const model = useRef<HTMLCanvasElement>(null), floor = useRef<HTMLCanvasElement>(null)
  const quick = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null), framing = useRef<HTMLDivElement>(null)
  const player = useRef<React.ComponentRef<typeof Player>>(null), compass = useRef<React.ComponentRef<typeof Compass>>(null)
  const guide = useRef<HTMLDialogElement>(null)
  const [menu, setMenu] = useState<Popover>(null)
  const [name, setName] = useState('الجندي الأصلي')
  const [character, setCharacter] = useState('soldier')
  const [editing, setEditing] = useState(false)
  const [full, setFull] = useState(false)
  const [settings, update] = useState(() => ({ ...initialSettings, playing: !matchMedia('(prefers-reduced-motion: reduce)').matches }))
  const set = useCallback((patch: Partial<Settings>) => update(prev => ({ ...prev, ...patch })), [])
  const toggle = (target: Popover) => setMenu(current => current === target ? null : target)
  const controls = { settings, set, studio, menu, toggle }

  useLayoutEffect(() => {
    const scene = new Studio({
      model: model.current!, floor: floor.current!, overlay: overlay.current!, framing: framing.current!, quick: quick.current!,
    }, {
      progress: t => player.current?.time(t),
      rotate: (yaw, pitch) => compass.current?.turn(yaw, pitch),
      stop: () => set({ playing: false }),
      manual: () => set({ spin: false }),
    })
    studio.current = scene
    return () => {
      studio.current = null
      scene.dispose()
    }
  }, [set])

  useLayoutEffect(() => { studio.current?.configure(settings) }, [settings])

  const selectMove = useCallback((move: Move) => {
    if (settings.move === move) studio.current?.seek(0)
    set({ move, playing: true })
  }, [set, settings.move])

  const selectCharacter = useCallback((id: string) => {
    studio.current?.selectCharacter(id)
    setCharacter(id)
    setName(person(id).name)
  }, [])

  const fullscreen = useCallback(() => {
    if (full) {
      setFull(false)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    } else {
      setMenu(null)
      setFull(true)
      // Keep the distraction-free viewport available even in embedded browsers.
      void document.documentElement.requestFullscreen?.().catch(() => {})
    }
  }, [full])

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (guide.current?.open || e.ctrlKey || e.metaKey || e.altKey || editing) return
      const target = e.target as HTMLElement
      if (e.code === 'Escape') {
        if (menu) setMenu(null)
        else if (full) fullscreen()
        return
      }
      if (e.code === 'Space') {
        if (target.closest('button, [role="button"]') && target.matches(':focus-visible')) return
        e.preventDefault()
        set({ playing: !settings.playing })
      }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault()
        set({ playing: false })
        studio.current?.step(e.code === 'ArrowLeft' ? -1 : 1)
      }
      if (e.code === 'KeyR') studio.current?.aim('front')
      if (e.code === 'KeyG') set({ grid: !settings.grid })
      if (e.code === 'KeyF') fullscreen()
      if (e.code === 'Equal' || e.code === 'NumpadAdd') studio.current?.zoom(1.2)
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') studio.current?.zoom(1 / 1.2)
      if (/^Digit[1-6]$/.test(e.code)) selectMove(moves[Number(e.code.slice(-1)) - 1].id)
    }
    const sync = () => setFull(!!document.fullscreenElement)
    const outside = (e: Event) => {
      if (menu && !(e.target as Element).closest(`[data-menu="${menu}"]`)) setMenu(null)
    }
    document.addEventListener('keydown', keys)
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', keys)
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('pointerdown', outside)
    }
  }, [editing, full, fullscreen, menu, selectMove, set, settings.grid, settings.playing])

  return <MotionConfig reducedMotion="user">
    <main className={`studio ${settings.light ? 'light' : ''} ${full ? 'presentation' : ''}`}>
      <header className="topbar flex items-center justify-between">
        <div className="identity flex items-center">
          <div className="brand flex items-center"><img src={mark} alt=""/><h1>مجسّم</h1></div>
          <span className="divide"/>
          {editing ? <input className="title-input" aria-label="اسم المشروع" defaultValue={name} autoFocus maxLength={30}
            onFocus={e => e.target.select()} onBlur={e => { setName(e.target.value.trim() || name); setEditing(false) }}
            onKeyDown={e => {
              if (e.key === 'Escape') e.currentTarget.value = name
              if (e.key === 'Escape' || e.key === 'Enter') e.currentTarget.blur()
            }}/>
            : <button className="file-name flex items-center min-w-0" onClick={() => setEditing(true)} title="تعديل اسم المشروع">
              <span className="truncate">{name}</span><Pencil size={14} className="shrink-0"/>
            </button>}
        </div>
        <Modes selected={settings.mode} onSelect={mode => set({ mode })}/>
        <div className="actions flex items-center" dir="ltr">
          <ExportButton name={name} menu={menu} toggle={toggle} studio={studio}/>
          <IconButton label="ملء الشاشة" onClick={fullscreen}><Maximize/></IconButton>
          <IconButton label={settings.light ? 'خلفية داكنة' : 'خلفية فاتحة'} onClick={() => set({ light: !settings.light })}>
            {settings.light ? <Moon/> : <Sun/>}
          </IconButton>
        </div>
      </header>
      <div className="viewport" data-mode={settings.mode} data-tool={settings.tool}>
        <div className="current-person"><span>{person(character).role === 'military' ? 'عسكري' : 'مدني'}</span>{person(character).name}</div>
        <div ref={framing} className="framing"/>
        <canvas className="floor" ref={floor} aria-hidden="true"/>
        <canvas ref={model} className="character" aria-label="الجندي ثلاثي الأبعاد. اسحب للتدوير واستخدم عجلة الفأرة للتقريب."/>
        <canvas ref={quick} className="character" hidden aria-label="الجندي ثلاثي الأبعاد. اسحب للتدوير واستخدم عجلة الفأرة للتقريب."/>
        <canvas className="skeleton" ref={overlay} aria-hidden="true"/>
      </div>
      <div className="controls">
        <Compass ref={compass} {...controls}/>
        <div className="tool-anchor"><Toolbox {...controls}/></div>
        <div className="motion-anchor"><Library character={character} onCharacter={selectCharacter} move={settings.move} onMove={selectMove}/></div>
        <div className="player-anchor"><Player ref={player} {...controls}/></div>
        <IconButton label="دليل المجسّم والاختصارات" tip="right" className="help" onClick={() => guide.current?.showModal()}>
          <CircleHelp/>
        </IconButton>
      </div>
      {full && <div className="exit-fullscreen flex items-center" dir="ltr">
        <IconButton label="الخروج من ملء الشاشة" onClick={fullscreen}><Minimize/></IconButton>
        <IconButton label={settings.playing ? 'إيقاف مؤقت' : 'تشغيل'} onClick={() => set({ playing: !settings.playing })}>
          {settings.playing ? <Pause/> : <Play/>}
        </IconButton>
      </div>}
      <Guide ref={guide} onSelect={mode => set({ mode })}/>
    </main>
  </MotionConfig>
}
