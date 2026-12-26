import * as T from 'three'
import type { Rig } from '../model/loft'

// Orthographic z-buffer fallback for browsers where WebGL2 is disabled. It consumes
// the same skinned vertices, face winding and paint maps as the hardware renderer.
export class Rasterizer {
  private ctx: CanvasRenderingContext2D
  private frame!: ImageData
  private depth!: Float32Array
  private pixels!: Uint32Array
  private maps = new WeakMap<T.Texture, Uint32Array>()
  private transformed = new Float32Array(0)

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
    this.resize(canvas.width, canvas.height)
  }

  resize(w: number, h: number) {
    this.ctx.canvas.width = w
    this.ctx.canvas.height = h
    this.frame = this.ctx.createImageData(w, h)
    this.pixels = new Uint32Array(this.frame.data.buffer)
    this.depth = new Float32Array(w * h)
  }

  render(rig: Rig, camera: T.Camera, grid: boolean) {
    const { width, height } = this.frame
    const { depth, pixels } = this
    pixels.fill(0)
    depth.fill(Infinity)
    const m = new T.Matrix4(), v = new T.Vector3()
    const view = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    for (const { mesh, fabric, outline } of rig.parts) {
      const geo = mesh.geometry, index = geo.index!.array, n = geo.attributes.position.count
      const uv = geo.attributes.uv?.array, net = geo.attributes.topology?.array
      if (n * 3 > this.transformed.length) this.transformed = new Float32Array(n * 3)
      const xyz = this.transformed
      m.multiplyMatrices(view, mesh.matrixWorld)
      for (let i = 0; i < n; i++) {
        mesh.getVertexPosition(i, v).applyMatrix4(m)
        xyz[i * 3] = (v.x + 1) * width * 0.5 - 0.5
        xyz[i * 3 + 1] = (1 - v.y) * height * 0.5 - 0.5
        xyz[i * 3 + 2] = v.z
      }
      const tex = fabric.map, source = tex?.image as HTMLCanvasElement | undefined
      const tw = source?.width ?? 0, th = source?.height ?? 0
      if (tex && source && !this.maps.has(tex)) {
        const data = source.getContext('2d')!.getImageData(0, 0, tw, th).data
        this.maps.set(tex, new Uint32Array(data.buffer))
      }
      const bitmap = tex && this.maps.get(tex)
      const color = fabric.color.getHex()
      const solid = 0xff000000 | ((color & 255) << 16) | (color & 0xff00) | (color >> 16)
      for (let k = 0; k < index.length; k += 3) {
        const a = index[k], b = index[k + 1], c = index[k + 2]
        const ax = xyz[3*a], ay = xyz[3*a+1], az = xyz[3*a+2]
        const bx = xyz[3*b], by = xyz[3*b+1], bz = xyz[3*b+2]
        const cx = xyz[3*c], cy = xyz[3*c+1], cz = xyz[3*c+2]
        const area = (bx-ax)*(cy-ay) - (by-ay)*(cx-ax)
        if (area >= -1e-6) continue
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx)))
        const x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)))
        const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy)))
        const y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)))
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const f = ((cy-ay)*(x-ax) - (cx-ax)*(y-ay)) / area
            const g = ((bx-ax)*(y-ay) - (by-ay)*(x-ax)) / area
            const h = 1 - f - g
            if (f < -1e-6 || g < -1e-6 || h < -1e-6) continue
            const off = y * width + x, z = az*h + bz*f + cz*g
            if (z >= depth[off]) continue
            depth[off] = z
            let rgba = solid
            if (bitmap) {
              const u = (uv[2*a]*h + uv[2*b]*f + uv[2*c]*g) * tw
              const t = (1 - uv[2*a+1]*h - uv[2*b+1]*f - uv[2*c+1]*g) * th
              rgba = bitmap[Math.floor(t)*tw + Math.floor(u)] ?? solid
            }
            if (grid && !outline) {
              const u = net[2*a]*h + net[2*b]*f + net[2*c]*g
              const t = net[2*a+1]*h + net[2*b+1]*f + net[2*c+1]*g
              rgba = Math.min(Math.abs(u - Math.round(u)), Math.abs(t - Math.round(t))) < 0.052
                ? 0xffffabc3 : 0xff301526 + ((rgba >> 1) & 0x7f7f7f)
            }
            pixels[off] = rgba
          }
        }
      }
    }
    this.ctx.putImageData(this.frame, 0, 0)
  }
}