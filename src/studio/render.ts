import * as T from 'three'
import type { Rig } from '../model/loft'
import { Rasterizer } from './software'

export type Mode = 'model' | 'mesh' | 'skeleton' | 'pixels'

// Show the fitted ring topology rather than diagonal tessellation edges. Screen derivatives
// keep the lines a constant width as the model turns or the camera zooms in.
function gridMaterial(source: T.MeshBasicMaterial) {
  const material = source.clone()
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec2 topology; varying vec2 vNet;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNet = topology;')
    shader.fragmentShader = 'varying vec2 vNet;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 dx = max(fwidth(vNet), vec2(0.0001));
        vec2 dist = abs(fract(vNet - 0.5) - 0.5) / dx;
        vec2 lines = (1.0 - smoothstep(vec2(0.08), vec2(1.06), dist))
                    * (1.0 - smoothstep(vec2(0.36), vec2(1.05), dx));
        vec3 undercoat = diffuseColor.rgb * 0.27 + vec3(0.024,0.014,0.063);
        diffuseColor.rgb = mix(undercoat, vec3(0.54,0.38,1.0), max(lines.x, lines.y));
      `)
  }
  return material
}

export class ModelRenderer {
  readonly scene = new T.Scene()
  private gl?: T.WebGLRenderer
  private cpu?: Rasterizer
  private net = new Map<T.MeshBasicMaterial, T.MeshBasicMaterial>()
  private pixels = new Map<T.MeshBasicMaterial, T.MeshBasicMaterial>()
  private mode?: Mode

  constructor(readonly canvas: HTMLCanvasElement, private rig: Rig) {
    this.scene.add(rig.root)
    const attributes = { alpha: true, antialias: true, preserveDrawingBuffer: !canvas.isConnected }
    const context = canvas.getContext('webgl2', attributes) as WebGL2RenderingContext | null
    if (context) {
      context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, 0)
      context.pixelStorei(context.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0)
      this.gl = new T.WebGLRenderer({ canvas, context, ...attributes })
    } else this.cpu = new Rasterizer(canvas)
  }

  get software() { return !!this.cpu }

  replaceRig(next: Rig) {
    this.scene.remove(this.rig.root)
    this.rig.dispose()
    this.net.forEach(m => m.dispose())
    this.pixels.forEach(m => { m.map?.dispose(); m.dispose() })
    this.net.clear()
    this.pixels.clear()
    this.rig = next
    this.scene.add(next.root)
    this.mode = undefined
  }

  resize(width: number, height: number) {
    const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height))
    if (this.canvas.width === w && this.canvas.height === h) return
    this.gl?.setSize(w, h, false)
    this.cpu?.resize(w, h)
  }

  render(camera: T.OrthographicCamera, mode: Mode) {
    if (this.cpu) {
      this.cpu.render(this.rig, camera, mode === 'mesh')
      return
    }
    if (mode !== this.mode) {
      this.mode = mode
      for (const { mesh, fabric, outline } of this.rig.parts) {
        if (outline) continue
        if (mode === 'mesh' && !this.net.has(fabric)) this.net.set(fabric, gridMaterial(fabric))
        if (mode === 'pixels' && fabric.map && !this.pixels.has(fabric)) {
          const pixel = fabric.clone()
          pixel.map = fabric.map.clone()
          pixel.map.anisotropy = 1
          pixel.map.minFilter = pixel.map.magFilter = T.NearestFilter
          pixel.map.generateMipmaps = false
          this.pixels.set(fabric, pixel)
        }
        if (mode === 'mesh') mesh.material = this.net.get(fabric)!
        else if (mode === 'pixels') mesh.material = this.pixels.get(fabric) ?? fabric
        else mesh.material = fabric
      }
    }
    this.gl!.render(this.scene, camera)
  }

  dispose() {
    this.net.forEach(m => m.dispose())
    this.pixels.forEach(m => { m.map?.dispose(); m.dispose() })
    this.rig.dispose()
    this.gl?.dispose()
    if (!this.canvas.isConnected) this.gl?.forceContextLoss()
  }
}

export function pointCamera(camera: T.OrthographicCamera, yaw: number, pitch: number, center = 394) {
  const radius = Math.cos(pitch) * 1800
  camera.position.set(Math.sin(yaw) * radius, center + Math.sin(pitch) * 1800, Math.cos(yaw) * radius)
  camera.lookAt(0, center, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export function project(point: T.Vector3, camera: T.Camera, width: number, height: number) {
  point.project(camera)
  return { x: (point.x + 1) * width / 2, y: (1 - point.y) * height / 2 }
}

export function drawBones(
  ctx: CanvasRenderingContext2D, rig: Rig, camera: T.Camera, w: number, h: number, r: number,
) {
  const points: Record<string, { x: number; y: number }> = {}
  for (const { bone } of Object.values(rig.joints)) {
    if (bone.name === 'Hem') continue
    points[bone.name] = project(new T.Vector3().setFromMatrixPosition(bone.matrixWorld), camera, w, h)
  }
  const rArm = points.Arm_R, lArm = points.Arm_L
  points.Chest = { x: (rArm.x + lArm.x) / 2, y: (rArm.y + lArm.y) / 2 }
  const node = Math.max(4, 6.7 * r)
  ctx.save()
  ctx.lineJoin = 'round'
  for (const { bone } of Object.values(rig.joints)) {
    const end = points[bone.name], start = points[bone.parent!.name]
    if (!start || !end) continue
    const dx = end.x - start.x, dy = end.y - start.y
    const d = Math.hypot(dx, dy)
    if (d < 3) continue
    ctx.save()
    ctx.translate(start.x, start.y)
    ctx.rotate(Math.atan2(dy, dx))
    ctx.fillStyle = '#9873ff'
    ctx.strokeStyle = '#e3daff'
    ctx.lineWidth = node * 0.23
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(d * 0.26, node * 0.83)
    ctx.lineTo(d, 0)
    ctx.lineTo(d * 0.26, -node * 0.83)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  for (const { x, y } of Object.values(points)) {
    ctx.beginPath()
    ctx.arc(x, y, node, 0, Math.PI * 2)
    ctx.lineWidth = node * 0.42
    ctx.fillStyle = '#fcfaff'
    ctx.strokeStyle = '#7952e2'
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}