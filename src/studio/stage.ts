import * as T from 'three'
import { createCharacter } from '../model/people'
import { duration, fps, pose, type Move } from '../model/moves'
import { ModelRenderer, pointCamera, drawBones, type Mode } from './render'
import { Rasterizer } from './software'
import { drawFloor } from './floor'

export type Settings = {
  move: Move; mode: Mode; playing: boolean; loop: boolean; speed: number
  tool: 'orbit' | 'pan'; grid: boolean; light: boolean; spin: boolean
}

export const initialSettings: Settings = {
  move: 'base', mode: 'model', playing: true, loop: true, speed: 1,
  tool: 'orbit', grid: true, light: false, spin: false,
}

export const views = {
  front: { label: 'أمامي', yaw: 0, pitch: 0 },
  right: { label: 'يمين', yaw: Math.PI / 2, pitch: 0 },
  left: { label: 'يسار', yaw: -Math.PI / 2, pitch: 0 },
  back: { label: 'خلفي', yaw: Math.PI, pitch: 0 },
  top: { label: 'علوي', yaw: 0, pitch: Math.PI * 0.5 - 0.001 },
}
export type View = keyof typeof views
type Location = { yaw: number; pitch: number; zoom: number; x: number; y: number; lift: number }
type Events = {
  progress: (t: number) => void
  stop: () => void
  manual: () => void
  rotate: (yaw: number, pitch: number) => void
}
type StageElements = {
  model: HTMLCanvasElement; quick: HTMLCanvasElement; floor: HTMLCanvasElement; overlay: HTMLCanvasElement; framing: HTMLDivElement
}
type Vec2 = { x: number; y: number }

const home: Location = { yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0, lift: 0 }
const axes = Object.keys(home) as (keyof Location)[]
const delta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

export class Studio {
  private rig = createCharacter('soldier')
  character = 'soldier'
  private painter: ModelRenderer
  private quick?: Rasterizer
  private missedFrames = 0
  private camera = new T.OrthographicCamera(-432, 432, 576, -576, 1, 4000)
  private floor: CanvasRenderingContext2D
  private overlay: CanvasRenderingContext2D
  private config: Settings = initialSettings
  private target = { ...home }
  private current = { ...home }
  private measure = { w: 0, h: 0, ratio: 1, fit: 1, cx: 0, cy: 0 }
  private lastFloor = ''
  private fingers = new Map<number, Vec2>()
  private resize: ResizeObserver
  private events = new AbortController()
  private last = 0
  private frame = 0
  private phase = 0
  private dirty = true
  private scrubbing = false
  private blend?: { start: number; from: { p: T.Vector3; q: T.Quaternion; s: T.Vector3; b: T.Bone }[] }

  constructor(private el: StageElements, private callbacks: Events) {
    this.painter = new ModelRenderer(el.model, this.rig)
    this.floor = el.floor.getContext('2d')!
    this.overlay = el.overlay.getContext('2d')!
    this.resize = new ResizeObserver(this.layout)
    this.resize.observe(el.model.parentElement!)
    this.resize.observe(el.framing)
    this.layout()
    this.bindInput()
    this.frame = requestAnimationFrame(this.tick)
  }

  get snapshot() {
    return { ...this.config, character: this.character, phase: this.phase, yaw: this.current.yaw, pitch: this.current.pitch }
  }

  selectCharacter(id: string) {
    if (id === this.character) return
    const next = createCharacter(id)
    this.painter.replaceRig(next)
    this.rig = next
    this.character = id
    this.phase = 0
    this.blend = undefined
    this.lastFloor = ''
    this.dirty = true
  }

  configure(settings: Settings) {
    if (this.config.move !== settings.move) {
      this.blend = {
        start: performance.now(),
        from: Object.values(this.rig.joints).map(({ bone }) => ({
          p: bone.position.clone(), q: bone.quaternion.clone(), s: bone.scale.clone(), b: bone,
        })),
      }
      this.target.lift = settings.move === 'jump' ? 1 : 0
      this.phase = 0
    }
    if (settings.playing && !this.config.playing && this.phase >= 1) this.phase = 0
    const changedMode = settings.mode !== this.config.mode
    this.config = settings
    if (changedMode) this.layout()
    this.dirty = true
  }

  seek(t: number) {
    this.phase = T.MathUtils.clamp(t, 0, 1)
    this.dirty = true
    this.blend = undefined
    this.callbacks.progress(this.phase)
  }

  scrub(active: boolean) { this.scrubbing = active }

  step(frames: number) {
    this.seek(this.phase + frames / (fps * duration(this.config.move)))
  }

  aim(view: View) {
    this.callbacks.manual()
    const { yaw, pitch } = views[view]
    this.target.yaw = this.current.yaw + delta(yaw, this.current.yaw)
    this.target.pitch = pitch
    this.target.x = this.target.y = 0
    this.target.zoom = 1
    this.dirty = true
  }

  zoom(by: number) {
    const oldZoom = this.target.zoom
    this.target.zoom = T.MathUtils.clamp(oldZoom * by, 0.46, 3.6)
    this.pan(this.target.x * (this.target.zoom / oldZoom - 1), this.target.y * (this.target.zoom / oldZoom - 1))
  }

  private pan(dx: number, dy: number) {
    const extent = 355 * this.target.zoom * this.measure.fit
    this.target.x = T.MathUtils.clamp(this.target.x + dx, -extent, extent)
    this.target.y = T.MathUtils.clamp(this.target.y + dy, -extent, extent)
    this.dirty = true
  }

  private layout = () => {
    const frame = this.el.framing.getBoundingClientRect(), rect = this.el.model.parentElement!.getBoundingClientRect()
    const w = rect.width || 1, h = rect.height || 1
    const ratio = Math.max(1, Math.min(Math.max(1.32, devicePixelRatio), 2, Math.sqrt(2450000 / (w * h))))
    const fit = Math.max(0.12, Math.min(frame.width / 819, frame.height / 789))
    this.measure = { w, h, ratio, fit, cx: frame.left - rect.left + frame.width / 2, cy: frame.top - rect.top + frame.height / 2 }
    for (const ctx of [this.floor, this.overlay]) {
      if (ctx === this.overlay && this.config.mode !== 'skeleton') continue
      ctx.canvas.width = Math.round(w * ratio)
      ctx.canvas.height = Math.round(h * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    this.lastFloor = ''
    this.dirty = true
  }

  private bindInput() {
    const el = this.el.model.parentElement!, signal = this.events.signal
    const point = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY })
    const stop = (e: PointerEvent) => {
      this.fingers.delete(e.pointerId)
      if (this.fingers.size === 0) el.classList.remove('dragging')
    }
    el.addEventListener('pointerdown', e => {
      this.fingers.set(e.pointerId, point(e))
      el.setPointerCapture(e.pointerId)
      el.classList.add('dragging')
      if (this.config.spin) this.callbacks.manual()
    }, { signal })
    el.addEventListener('pointermove', e => {
      const start = this.fingers.get(e.pointerId)
      if (!start) return
      const now = point(e)
      this.fingers.set(e.pointerId, now)
      const dx = now.x - start.x, dy = now.y - start.y
      if (this.fingers.size === 2) {
        const other = Array.from(this.fingers.values()).find(f => f !== now)!
        const before = Math.hypot(other.x - start.x, other.y - start.y)
        if (before > 2) this.zoom(Math.hypot(other.x - now.x, other.y - now.y) / before)
        this.pan(dx / 2, dy / 2)
      } else if (this.config.tool === 'pan' || e.shiftKey || (e.buttons & 6)) {
        this.pan(dx, dy)
      } else {
        this.target.yaw -= dx * 0.009
        this.target.pitch = T.MathUtils.clamp(this.target.pitch + dy * 0.008, -1.561, 1.5698)
      }
      this.dirty = true
    }, { signal })
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(name, stop, { signal })
    el.addEventListener('contextmenu', e => e.preventDefault(), { signal })
    el.addEventListener('wheel', e => {
      e.preventDefault()
      this.zoom(Math.exp(-T.MathUtils.clamp(e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.00135), -0.42, 0.42)))
    }, { passive: false, signal })
    el.addEventListener('dblclick', () => this.aim('front'), { signal })
    this.el.model.addEventListener('webglcontextrestored', () => { this.dirty = true }, { signal })
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick)
    const { playing, speed, move, loop, spin } = this.config
    const elapsed = now - this.last
    const moving = this.dirty || this.blend || spin
    if (!moving && (!playing || this.scrubbing)) { this.last = now; return }
    if (!moving && elapsed < 1000 / fps - 1.5) return
    // On machines emulating a GPU, the CPU z-buffer can beat multi-sampled WebGL.
    // Switch only after sustained misses, and keep the high quality pass when paused.
    if (!this.quick && !this.painter.software && playing && !this.scrubbing && this.last) {
      this.missedFrames = elapsed > 77 && elapsed < 450 ? this.missedFrames + 1 : Math.max(0, this.missedFrames - 1)
      if (this.missedFrames >= 8) this.quick = new Rasterizer(this.el.quick)
    }
    const dt = this.last ? Math.min(0.15, Math.max(0, elapsed / 1000)) : 0
    this.last = now
    this.dirty = false
    if (playing && !this.scrubbing) {
      this.phase += dt * speed / duration(move)
      if (this.phase >= 1) {
        if (loop) this.phase %= 1
        else { this.phase = 1; this.callbacks.stop() }
      }
    }
    if (spin) this.target.yaw += 0.55 * dt
    const drag = this.fingers.size ? 31 : 15
    const alpha = 1 - Math.exp(-drag * dt)
    for (const key of axes) {
      const diff = this.target[key] - this.current[key]
      if (Math.abs(diff) < 0.00012) this.current[key] = this.target[key]
      else {
        this.current[key] += diff * alpha
        this.dirty = true
      }
    }
    pose(this.rig, move, this.phase)
    if (this.blend) {
      const fade = T.MathUtils.smootherstep(now - this.blend.start, 0, 340)
      this.blend.from.forEach(({ p, q, s, b }) => {
        b.position.lerp(p, 1 - fade)
        b.quaternion.slerp(q, 1 - fade)
        b.scale.lerp(s, 1 - fade)
      })
      this.rig.root.updateMatrixWorld(true)
      if (fade === 1) this.blend = undefined
    }
    this.draw()
    this.callbacks.progress(this.phase)
    this.callbacks.rotate(this.current.yaw, this.current.pitch)
  }

  private draw() {
    const { light, grid, mode } = this.config
    const { w, h, fit, cx, cy, ratio } = this.measure, { x, y, zoom, yaw, pitch, lift } = this.current
    const scale = fit * zoom / (1 + lift * 0.171)
    const camera = this.camera
    camera.left = -(cx + x) / scale
    camera.right = (w - cx - x) / scale
    camera.top = (cy + y) / scale
    camera.bottom = (cy + y - h) / scale
    pointCamera(camera, yaw, pitch, 394 + 67 * lift)
    const key = [x, y, scale, yaw, pitch, grid, light].join(':')
    if (this.lastFloor !== key || this.blend || this.config.move !== 'base') {
      drawFloor(this.floor, camera, this.rig, { w, h, scale, yaw, pitch, grid, light })
      this.lastFloor = key
    }
    if (mode === 'skeleton') {
      this.overlay.clearRect(0, 0, w, h)
      drawBones(this.overlay, this.rig, camera, w, h, scale)
    }
    // Limit the multisample/color buffers to the swept bounds of the rig. A large
    // desktop viewport otherwise spends most of its work resolving empty pixels.
    const limit = zoom > 1.09 || this.target.zoom > 1.09 ? Infinity : Math.ceil(fit * 1040)
    const cw = Math.min(w, limit), ch = Math.min(h, limit)
    const left = T.MathUtils.clamp(Math.round(cx + x - cw / 2), 0, w - cw)
    const top = T.MathUtils.clamp(Math.round(cy + y - ch / 2), 0, h - ch)
    const fast = this.quick && mode !== 'mesh' && mode !== 'pixels' && (this.config.playing || this.dirty || this.config.spin)
    this.el.model.hidden = !!fast
    this.el.quick.hidden = !fast
    const canvas = fast ? this.el.quick : this.el.model
    const style = canvas.style
    style.width = `${cw}px`
    style.height = `${ch}px`
    style.left = `${left}px`
    style.top = `${top}px`
    camera.left += left / scale
    camera.right = camera.left + cw / scale
    camera.top -= top / scale
    camera.bottom = camera.top - ch / scale
    camera.updateProjectionMatrix()
    const resolution = mode === 'pixels' ? 1 / Math.max(2, Math.round(fit * 4))
      : this.painter.software || fast ? Math.min(2, Math.sqrt(2750000 / (cw * ch))) : ratio
    const width = Math.round(cw * resolution), height = Math.round(ch * resolution)
    if (this.quick && fast) {
      if (canvas.width !== width || canvas.height !== height) this.quick.resize(width, height)
      this.quick.render(this.rig, camera, false)
    } else {
      this.painter.resize(width, height)
      this.painter.render(camera, mode)
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    this.events.abort()
    this.resize.disconnect()
    this.painter.dispose()
  }
}