import * as T from 'three'

// All profiles and paint paths share the 864 x 1152 reference coordinate system.
export type Point = [number, number, number]
export const world = ([x, y, z]: Point) => new T.Vector3(x - 432, 970 - y, z)
export const black = '#060407'
export const cloth = '#704f2a'

type Color = string | CanvasGradient
export class Brush {
  constructor(readonly ctx: CanvasRenderingContext2D) {}

  fill(color: Color, path: string) {
    this.ctx.fillStyle = color
    this.ctx.fill(new Path2D(path))
  }

  stroke(color: Color, width: number, path: string) {
    this.ctx.strokeStyle = color
    this.ctx.lineWidth = width
    this.ctx.stroke(new Path2D(path))
  }

  oval(color: Color, x: number, y: number, w: number, h: number, tilt = 0) {
    const ctx = this.ctx
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, tilt, 0, 2 * Math.PI)
    ctx.fillStyle = color
    ctx.fill()
  }

  gradient(x: number, y: number, x2: number, y2: number, ...colors: string[]) {
    const g = this.ctx.createLinearGradient(x, y, x2, y2)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }
}

type Painter = (brush: Brush) => void
type Fabric = {
  material: T.MeshBasicMaterial
  project?: (p: Point, rear: boolean) => [number, number]
}

export const plain = (color: string): Fabric => ({ material: new T.MeshBasicMaterial({ color }) })

// Front and back have independent planar UV islands. This keeps the drawing undistorted
// under an orthographic front camera, even on strongly curved volumes.
export function paint(
  bounds: [number, number, number, number],
  base: string,
  draw: Painter,
  rear?: Painter,
  scale = 3,
): Fabric {
  const [x, y, width, height] = bounds
  const canvas = document.createElement('canvas')
  const total = rear ? width * 2 : width
  canvas.width = total * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.fillStyle = base
  ctx.fillRect(0, 0, total, height)
  const brush = new Brush(ctx)
  for (const [index, fn] of [draw, rear].entries()) {
    if (!fn) continue
    ctx.save()
    ctx.translate(width * index - x, -y)
    ctx.beginPath()
    ctx.rect(x, y, width, height)
    ctx.clip()
    fn(brush)
    ctx.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return {
    material: new T.MeshBasicMaterial({ map: texture }),
    project: ([px, py], back) => [
      (px - x + (rear && back ? width : 0)) / total,
      1 - (py - y) / height,
    ],
  }
}

type Joint = {
  bone: T.Bone
  rest: T.Vector3
  origin: T.Vector3
  index: number
}

// Each row describes [axis position, near edge, far edge, depth radius, depth offset, ...].
type Profile = number[][]
type SurfaceOptions = {
  axis?: 'x' | 'y'
  mirror?: number
  exponent?: number
  outline?: number
  steps?: number
  segments?: number
  grid?: [number, number]
  shape?: (p: Point, row: number[], sin: number, cos: number) => void
  bend?: {
    to: string
    weight: (p: Point) => number
    anchor?: { name: string; weight: (p: Point) => number }
  }
}

function refine(rows: Profile, steps: number) {
  const result = []
  for (let i = 0; i < rows.length - 1; ++i) {
    const a = rows[i - 1] ?? rows[i], b = rows[i]
    const c = rows[i + 1], d = rows[i + 2] ?? c
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      result.push(b.map((v, j) => {
        const x = c[j] - v
        const left = (v - a[j]) * x > 0 ? (c[j] - a[j]) * 0.5 : 0
        const right = (d[j] - c[j]) * x > 0 ? (d[j] - v) * 0.5 : 0
        return v + t * (left + t * (3 * x - 2 * left - right + t * (left + right - 2 * x)))
      }))
    }
  }
  result.push(rows[rows.length - 1])
  return result
}

function power(n: number, exp: number) {
  return Math.abs(n) < 1e-8 ? 0 : Math.sign(n) * (Math.abs(n) ** exp)
}

export type Piece = { mesh: T.Mesh; fabric: T.MeshBasicMaterial; outline: boolean }

export class Rig {
  readonly root = new T.Group()
  readonly joints: Record<string, Joint> = {}
  readonly parts: Piece[] = []
  readonly ink = plain(black)
  skeleton!: T.Skeleton

  joint(name: string, parent: string | null, at: Point) {
    const bone = new T.Bone()
    bone.name = name
    const ancestor = parent && this.joints[parent]
    const origin = world(at)
    const rest = origin.clone()
    if (ancestor) rest.sub(ancestor.origin)
    bone.position.copy(rest)
    const parentNode = ancestor ? ancestor.bone : this.root
    parentNode.add(bone)
    this.joints[name] = { bone, rest, origin, index: Object.keys(this.joints).length }
  }

  bindPose() {
    this.root.name = 'Soldier'
    this.root.updateMatrixWorld(true)
    this.skeleton = new T.Skeleton(Object.values(this.joints).map(j => j.bone))
  }

  loft(name: string, jointName: string, fabric: Fabric, rows: Profile, opt: SurfaceOptions = {}) {
    const {
      segments = 32, steps = 2, outline = 3.9, exponent = 1,
      grid = [segments / 2, rows.length - 1], mirror, bend,
    } = opt
    const horizontal = opt.axis === 'x'
    const flip = horizontal !== (mirror !== undefined)
    const joint = this.joints[jointName]
    const profile = refine(rows, steps)
    const positions: number[] = [], uv: number[] = [], topology: number[] = []
    const skin: number[] = [], weights: number[] = [], indices: number[] = []
    const half = segments / 2
    const stride = segments + 2
    profile.forEach((row, r) => {
      const [at, lo, hi, depth, shift = 0] = row
      for (let h = 0; h < 2; ++h) {
        for (let j = 0; j <= half; ++j) {
          const t = (h * half + j) / segments
          const a = t * Math.PI * 2 - Math.PI / 2
          const sin = power(Math.sin(a), exponent), cos = power(Math.cos(a), exponent)
          const span = (hi + lo + (hi - lo) * sin) * 0.5
          const pos: Point = horizontal ? [at, span, shift + depth * cos] : [span, at, shift + depth * cos]
          opt.shape?.(pos, row, sin, cos)
          if (fabric.project) uv.push(...fabric.project(pos, h === 1))
          if (bend) {
            const f = T.MathUtils.clamp(bend.weight(pos), 0, 1)
            const g = bend.anchor ? T.MathUtils.clamp(bend.anchor.weight(pos), 0, 1 - f) : 0
            weights.push(1 - f - g, f, g, 0)
            skin.push(1 - f - g > 0 ? joint.index : 0, f > 0 ? this.joints[bend.to].index : 0,
              g > 0 && bend.anchor ? this.joints[bend.anchor.name].index : 0, 0)
          }
          if (mirror !== undefined) pos[0] = 2 * mirror - pos[0]
          const v = world(pos)
          if (!bend) v.sub(joint.origin)
          const id = positions.length / 3
          positions.push(v.x, v.y, v.z)
          topology.push(t * grid[0], r / (profile.length - 1) * grid[1])
          if (r && j) {
            const b = id - stride
            if (flip) indices.push(b - 1, b, id - 1, b, id, id - 1)
            else indices.push(b - 1, id - 1, b, b, id - 1, id)
          }
        }
      }
    })
    const geometry = new T.BufferGeometry()
    geometry.setIndex(indices)
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('topology', new T.Float32BufferAttribute(topology, 2))
    if (uv.length) geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    if (bend) {
      geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4))
      geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    }
    geometry.computeVertexNormals()
    const normal = geometry.getAttribute('normal')
    const align = (start: number, end: number, step: number) => {
      const n = new T.Vector3(), p = new T.Vector3()
      for (let i = start; i <= end; i += step) n.add(p.fromBufferAttribute(normal, i))
      n.normalize()
      for (let i = start; i <= end; i += step) normal.setXYZ(i, n.x, n.y, n.z)
    }
    // Weld the UV seams and both poles before inflating the reverse-wound ink shell.
    profile.forEach((row, r) => {
      const i = r * stride
      if (row[1] === row[2] && !row[3]) align(i, i + stride - 1, 1)
      else {
        align(i, i + stride - 1, stride - 1)
        align(i + half, i + half + 1, 1)
      }
    })
    const add = (geo: T.BufferGeometry, material: T.MeshBasicMaterial, border: boolean) => {
      let mesh: T.Mesh
      if (bend) {
        const animated = new T.SkinnedMesh(geo, material)
        this.root.add(animated)
        animated.bind(this.skeleton)
        animated.frustumCulled = false
        mesh = animated
      } else {
        mesh = new T.Mesh(geo, material)
        joint.bone.add(mesh)
      }
      mesh.name = name + (border ? '_Ink' : '')
      this.parts.push({ mesh, fabric: material, outline: border })
    }
    add(geometry, fabric.material, false)
    if (!outline) return
    const shell = geometry.clone()
    const pp = shell.getAttribute('position'), nn = shell.getAttribute('normal')
    for (let i = 0; i < pp.array.length; ++i) {
      pp.array[i] += nn.array[i] * outline
      nn.array[i] *= -1
    }
    shell.setIndex(indices.reverse())
    shell.deleteAttribute('uv')
    shell.deleteAttribute('topology')
    add(shell, this.ink.material, true)
  }

  globe(name: string, bone: string, fabric: Fabric, center: Point, radii: Point, opt: SurfaceOptions = {}) {
    const [x, y, z] = center, [rx, ry, rz] = radii
    const count = (opt.segments ?? 32) / 2
    const rows = Array.from({ length: count + 1 }, (_, i) => {
      const rad = Math.PI * i / count
      const r = i === count ? 0 : Math.sin(rad)
      return [y - ry * Math.cos(rad), x - r * rx, x + r * rx, r * rz, z]
    })
    this.loft(name, bone, fabric, rows, { steps: 1, ...opt })
  }

  dispose() {
    this.skeleton.dispose()
    const materials = new Set<T.MeshBasicMaterial>()
    this.parts.forEach(({ mesh, fabric }) => {
      mesh.geometry.dispose()
      materials.add(fabric)
    })
    materials.forEach(m => {
      m.map?.dispose()
      m.dispose()
    })
  }
}