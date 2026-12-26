import * as T from 'three'
import type { Rig } from '../model/loft'
import { project } from './render'

type Ground = {
  w: number; h: number; scale: number; yaw: number; pitch: number
  light: boolean; grid: boolean
}

export function drawFloor(ctx: CanvasRenderingContext2D, camera: T.Camera, rig: Rig, view: Ground) {
  const { w, h, yaw, pitch, light, scale, grid } = view
  const center = project(new T.Vector3(), camera, w, h)
  ctx.clearRect(0, 0, w, h)
  const elevation = Math.min(1, 0.31 + 0.76 * Math.sin(pitch))
  if (elevation < 0.028) return
  const visible = T.MathUtils.smoothstep(elevation, 0.028, 0.27)
  if (grid) {
    // The model is orthographic to preserve its silhouette. Use a separate, gently
    // converging floor projection so the horizon still reads at zero camera pitch.
    const focal = 1370 + 12000 * Math.max(0, elevation - 0.42)
    const cs = Math.cos(yaw), sn = Math.sin(yaw)
    const near = Math.min(focal * 0.93, (h - center.y) / (scale * elevation) + 300)
    const limit = Math.min(16000, Math.max(w, h) * 2.6 / scale)
    ctx.beginPath()
    function segment(x0: number, z0: number, x1: number, z1: number) {
      if (z1 > near && z0 > near) return
      if (z0 > near) { x0 += (x1 - x0) * (near - z0) / (z1 - z0); z0 = near }
      if (z1 > near) { x1 += (x0 - x1) * (near - z1) / (z0 - z1); z1 = near }
      const a = scale / (1 - z0 / focal), b = scale / (1 - z1 / focal)
      ctx.moveTo(center.x + x0 * a, center.y + z0 * elevation * a)
      ctx.lineTo(center.x + x1 * b, center.y + z1 * elevation * b)
    }
    for (let i = -Math.floor(limit / 114); i <= Math.floor(limit / 114); i++) {
      const x = i * 114
      segment(x*cs + limit*sn, x*sn - limit*cs, x*cs - limit*sn, x*sn + limit*cs)
      segment(-limit*cs - x*sn, x*cs - limit*sn, limit*cs - x*sn, x*cs + limit*sn)
    }
    const fade = ctx.createLinearGradient(0, center.y - 945 * elevation * scale, 0, center.y + 95 * scale)
    const line = light ? '80,75,106' : '178,172,207'
    fade.addColorStop(0, `rgba(${line},0)`)
    fade.addColorStop(0.27, `rgba(${line},0.035)`)
    fade.addColorStop(0.69, `rgba(${line},0.118)`)
    fade.addColorStop(1, `rgba(${line},0.145)`)
    ctx.strokeStyle = fade
    ctx.lineWidth = 0.9
    ctx.globalAlpha = visible
    ctx.stroke()
  }
  function shadow(x: number, y: number, rx: number, ry: number, strength: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx * scale, ry * scale)
    const penumbra = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    penumbra.addColorStop(0, '#03020b')
    penumbra.addColorStop(0.46, 'rgba(3,2,11,0.55)')
    penumbra.addColorStop(1, 'rgba(3,2,11,0)')
    ctx.fillStyle = penumbra
    ctx.globalAlpha = strength * visible * (light ? 0.52 : 1)
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  const height = Math.max(0, rig.joints.Pelvis.bone.position.y - 263)
  shadow(center.x, center.y, 282 + height * 0.24, 99 * elevation, 0.54 - height * 0.0026)
  for (const side of ['L', 'R']) {
    const foot = rig.joints[`Boot_${side}`].bone
    const spot = new T.Vector3(side === 'L' ? 21 : -21, -96, 26).applyMatrix4(foot.matrixWorld)
    const above = T.MathUtils.clamp(spot.y / 86, 0, 1)
    spot.y = 0
    const { x, y } = project(spot, camera, w, h)
    shadow(x, y, 100 + 50 * above, 48 * elevation + 9 * above, 0.76 * (1 - above))
  }
  ctx.globalAlpha = 1
}