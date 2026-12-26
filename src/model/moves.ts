import * as T from 'three'
import type { Rig } from './loft'

export const moves = [
  { id: 'base', label: 'الأساسية', duration: 4, poster: [0, 0] },
  { id: 'walk', label: 'المشي', duration: 1.2, poster: [-0.78, 0.02] },
  { id: 'run', label: 'الركض', duration: 0.8, poster: [-0.93, 0.385] },
  { id: 'jump', label: 'القفز', duration: 2, poster: [-0.18, 0.46] },
  { id: 'wave', label: 'التلويح', duration: 3, poster: [-0.12, 0.4] },
  { id: 'salute', label: 'التحية', duration: 3, poster: [-0.25, 0.5] },
] as const

export type Move = typeof moves[number]['id']
export const duration = (move: Move) => moves.find(m => m.id === move)!.duration
export const fps = 30

const rad = Math.PI / 180
const tau = Math.PI * 2
const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b)
const pulse = (a: number, b: number, c: number, d: number, x: number) => smooth(a, b, x) - smooth(c, d, x)
const rx = new T.Vector3(1, 0, 0)
const rz = new T.Vector3(0, 0, 1)

// Angles are in the chest frame. Convert them to parent-local transforms after blending.
function swing(side: number, drop: number, forward: number, twist: number) {
  return new T.Quaternion().setFromAxisAngle(rx, -forward * rad)
    .multiply(new T.Quaternion().setFromAxisAngle(rz, -side * drop * rad))
    .multiply(new T.Quaternion().setFromAxisAngle(rx, -side * twist * rad))
}

function gesture(turn: number, toward: number, roll: number) {
  return new T.Quaternion().setFromEuler(new T.Euler(roll * rad, toward * rad, turn * rad, 'ZYX'))
}

function footfall(u: number, running: boolean) {
  if (running) {
    const keys = [
      [0, 71, -0.12, 0], [0.12, 15, 0, 0], [0.23, -43, 0.048, 0],
      [0.36, -88, 0.55, 4], [0.46, -111, 1, 31], [0.55, -96, 1.08, 57],
      [0.66, -25, 0.66, 49], [0.79, 52, 0.22, 56], [0.91, 89, -0.16, 27],
      [1, 71, -0.12, 0],
    ]
    const i = keys.findIndex(k => k[0] > u) - 1
    const [a, b, c, d] = [keys[i - 1] || keys[0], keys[i], keys[i + 1], keys[i + 2] || keys[i + 1]]
    const t = (u - b[0]) / (c[0] - b[0])
    const at = (j: number) => {
      const m0 = (c[j] - a[j]) * 0.5, m1 = (d[j] - b[j]) * 0.5
      const v = c[j] - b[j]
      return b[j] + t * (m0 + t * (3 * v - 2 * m0 - m1 + t * (m0 + m1 - 2 * v)))
    }
    return [at(1), at(2), Math.max(0, at(3))]
  }
  if (u < 0.57) {
    const k = u / 0.57
    return [57 - 114 * k, -0.12 * (1 - smooth(0, 0.24, k)) + 0.29 * smooth(0.76, 1, k), 0]
  }
  const x = (u - 0.57) / 0.43
  return [-57 * Math.cos(Math.PI * x), 0.085 + 0.205 * Math.cos(Math.PI * x), 32 * Math.sin(Math.PI * x) ** 1.4]
}

// Two-link leg IK targets the ankle above the contact plane, including the heel/toe rocker.
function leg(rig: Rig, limb: string, height: number, stride: number, pitch: number, lift: number) {
  const { joints } = rig
  const toe = pitch < 0 ? -11 : 84
  const ground = Math.max(0, 97 * (Math.cos(pitch) - 1) + toe * Math.sin(pitch))
  const down = 159 + height - lift - ground
  const knee = Math.acos(T.MathUtils.clamp((down * down + stride * stride - 74 ** 2 - 85 ** 2) / (2 * 74 * 85), -1, 1))
  const hip = -Math.atan2(stride, down) - Math.atan2(85 * Math.sin(knee), 74 + 85 * Math.cos(knee))
  joints[`Thigh_${limb}`].bone.rotation.x = hip
  joints[`Shin_${limb}`].bone.rotation.x = knee
  joints[`Boot_${limb}`].bone.rotation.x = pitch - hip - knee
}

export function pose(rig: Rig, move: Move, phase: number) {
  const { joints } = rig
  for (const j of Object.values(joints)) {
    j.bone.position.copy(j.rest)
    j.bone.quaternion.identity()
    j.bone.scale.set(1, 1, 1)
  }
  const hips = joints.Pelvis.bone, chest = joints.Chest.bone, head = joints.Head.bone
  const t = phase % 1, a = tau * t, breath = (1 - Math.cos(a)) * 0.5
  const run = move === 'run', march = run || move === 'walk'
  const leap = move === 'jump'
  const squat = pulse(0.026, 0.172, 0.172, 0.28, t) + 0.84 * pulse(0.65, 0.72, 0.72, 0.945, t)
  const flight = Math.max(0, 1 - ((t - 0.465) / 0.194) ** 2)
  const greet = pulse(0.035, 0.24, 0.78, 0.97, t)
  const wave = Math.sin(3 * a - 0.5)
  let floor = 0
  if (move === 'base') {
    chest.position.y += 3.25 * breath
    head.rotation.set(-0.011 * breath, 0.025 * Math.sin(a), 0.007 * breath)
  } else if (march) {
    const beat = Math.cos(2 * a - (run ? 1.99 : 0.37))
    floor = run ? -20 - 18.5 * beat : -14.3 - 6 * beat
    hips.position.y += floor
    hips.position.x -= (run ? 6.5 : 9.5) * Math.sin(a)
    chest.rotation.set(run ? 0.17 : 0.05, -(run ? 0.21 : 0.14) * Math.cos(a), 0.037 * Math.sin(a))
    head.rotation.set(run ? -0.092 + beat * 0.034 : -0.045 + beat * 0.016, -chest.rotation.y * 0.81, -chest.rotation.z * 0.8)
  } else if (leap) {
    floor = -48 * squat
    hips.position.y += floor + 126 * flight
    chest.rotation.x = 0.24 * squat - 0.095 * flight
    head.rotation.x = -0.1 * squat - 0.08 * flight + 0.085 * pulse(0.59, 0.68, 0.68, 0.93, t)
  } else {
    chest.position.y += 3.8 * breath
    chest.rotation.y = greet * (move === 'wave' ? 0.086 : 0.125)
    chest.rotation.z = greet * (move === 'wave' ? -0.032 : -0.012)
    head.rotation.set(-0.04 * greet + 0.054 * pulse(0.27, 0.36, 0.4, 0.54, t), -0.17 * greet, move === 'wave' ? 0.065 * greet : 0)
  }

  for (const limb of ['R', 'L']) {
    const side = limb === 'R' ? -1 : 1
    const arm = joints[`Arm_${limb}`].bone, elbow = joints[`Forearm_${limb}`].bone, hand = joints[`Hand_${limb}`].bone
    const u = (t + (side > 0 ? 0.5 : 0)) % 1
    const swingPhase = u * tau
    let upper: T.Quaternion, lower: T.Quaternion, palm: T.Quaternion
    if (move === 'base') {
      upper = swing(side, 0.74 * breath, 0.46 * breath, 0)
      lower = swing(side, 1.1 * breath, 0.73 * breath, 0)
      palm = swing(side, 1.6 * breath, 1.8 * breath, 0)
    } else {
      arm.position.x += side * 13
      if (march) {
        const [stride, pitch, lift] = footfall(u, run)
        leg(rig, limb, floor, stride, pitch, lift)
        const forward = -(run ? 44 : 29) * Math.cos(swingPhase + 0.06) - (run ? 34 : 9)
        const bend = run ? 68 - 12 * Math.cos(swingPhase) : 17 - 8 * Math.cos(swingPhase)
        upper = swing(side, run ? 75 : 78, forward, 12)
        lower = swing(side, run ? 88 : 86, forward + bend, 22)
        palm = swing(side, 91, forward + bend - 4 * Math.sin(swingPhase), 57)
      } else if (leap) {
        const reach = pulse(0.15, 0.38, 0.51, 0.73, t)
        const wind = pulse(0.01, 0.159, 0.159, 0.34, t) + 0.48 * pulse(0.57, 0.72, 0.72, 0.93, t)
        leg(rig, limb, floor, -39 * flight, 0.52 * flight, 46 * flight)
        upper = swing(side, 76 - 122 * reach, -47 * wind, 12 - 12 * reach)
        lower = swing(side, 87 - 150 * reach, 8 - 41 * wind, 24 - 22 * reach)
        palm = swing(side, 90 - 162 * reach, 10 - 50 * wind, 82 - 82 * reach)
      } else {
        upper = swing(side, 78 - 1.6 * breath, -6, 8)
        lower = swing(side, 88 - 1.5 * breath, 9, 16)
        palm = swing(side, 91, 11, 46)
        if (limb === 'R' && move === 'wave') {
          upper.slerp(gesture(-10 + 5 * wave, 18, 14), greet)
          lower.slerp(gesture(-71 + 14 * wave, 12, 3), pulse(0.06, 0.28, 0.78, 0.95, t))
          palm.slerp(gesture(-88 + 30 * Math.sin(3 * a - 1.06), 4, 0), pulse(0.088, 0.297, 0.76, 0.96, t))
        } else if (limb === 'R' && move === 'salute') {
          upper.slerp(gesture(-23, 30, -42), greet)
          lower.slerp(gesture(-117, 25, -63), pulse(0.055, 0.245, 0.79, 0.955, t))
          palm.slerp(gesture(-129, 21, -70), pulse(0.06, 0.25, 0.79, 0.96, t))
        }
      }
    }
    arm.quaternion.copy(upper)
    elbow.quaternion.copy(upper).invert().multiply(lower)
    hand.quaternion.copy(lower).invert().multiply(palm)
  }
  // Keep the bottom of the tunic around the moving thighs, not rigidly attached to
  // the chest. The buttons share this short corrective bone's weights.
  if (march || leap) {
    const hem = joints.Hem.bone
    const flex = Math.max(-joints.Thigh_L.bone.rotation.x, -joints.Thigh_R.bone.rotation.x)
    const flare = smooth(0.4, 1.43, flex)
    hem.quaternion.copy(chest.quaternion).invert()
    hem.position.set(0, 12 * flare, 22 * flare).applyQuaternion(hem.quaternion)
    hem.scale.set(1 + 0.07 * flare, 1, 1 + 0.30 * flare)
  }
  rig.root.updateMatrixWorld(true)
}

export function bake(rig: Rig) {
  // Sample exactly the same functions as the preview, including the closing frame.
  const clips = moves.map(({ id, duration }) => {
    const frames = Math.round(duration * fps)
    const times = Array.from({ length: frames + 1 }, (_, i) => i / fps)
    const nodes = Object.values(rig.joints).map(({ bone }) => ({
      bone, positions: [] as number[], rotations: [] as number[], scales: [] as number[],
    }))
    for (let i = 0; i <= frames; i++) {
      pose(rig, id, i / frames)
      nodes.forEach(({ bone, positions, rotations, scales }) => {
        positions.push(...bone.position.toArray())
        rotations.push(...bone.quaternion.toArray())
        scales.push(...bone.scale.toArray())
      })
    }
    const tracks: T.KeyframeTrack[] = []
    nodes.forEach(({ bone, positions, rotations, scales }) => {
      if (positions.some((v, i) => Math.abs(v - rig.joints[bone.name].rest.getComponent(i % 3)) > 1e-6)) {
        tracks.push(new T.VectorKeyframeTrack(`${bone.name}.position`, times, positions))
      }
      if (rotations.some((v, i) => Math.abs(v - (i % 4 === 3 ? 1 : 0)) > 1e-6)) {
        tracks.push(new T.QuaternionKeyframeTrack(`${bone.name}.quaternion`, times, rotations))
      }
      if (scales.some(v => Math.abs(v - 1) > 1e-6)) {
        tracks.push(new T.VectorKeyframeTrack(`${bone.name}.scale`, times, scales))
      }
    })
    return new T.AnimationClip(id, duration, tracks).optimize()
  })
  pose(rig, 'base', 0)
  return clips
}