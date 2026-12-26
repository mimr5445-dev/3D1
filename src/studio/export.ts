import { Bone, Float32BufferAttribute, Material, Mesh, MeshBasicMaterial, OrthographicCamera, Scene, SkinnedMesh, Uint16BufferAttribute } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { bake, duration, pose } from '../model/moves'
import { createCharacter } from '../model/people'
import { exportFbx, fromThreeObject, validateFbxBinary } from '@fourthtemple/fbx-exporter'
import { drawBones, ModelRenderer, pointCamera } from './render'
import type { Studio } from './stage'

export type FileKind = 'glb' | 'fbx' | 'gif' | 'png'
type Snapshot = Studio['snapshot']

async function animatedModel(character: string, kind: 'glb' | 'fbx') {
  const rig = createCharacter(character)
  try {
    const animations = bake(rig)
    const scene = new Scene()
    // Use explicit 100% weights for rigid parts as well as blended garments. This
    // avoids FBX importers detaching meshes that were merely parented to a bone.
    rig.root.updateMatrixWorld(true)
    for (const part of rig.parts) {
      if (!(part.mesh instanceof SkinnedMesh)) {
        let bone = part.mesh.parent
        while (bone && !(bone instanceof Bone)) bone = bone.parent
        if (bone) {
          const geometry = part.mesh.geometry.clone().applyMatrix4(bone.matrixWorld)
          const count = geometry.attributes.position.count
          const indices = new Uint16Array(count * 4), weights = new Float32Array(count * 4)
          const joint = rig.skeleton.bones.indexOf(bone)
          for (let i = 0; i < count; i++) { indices[i * 4] = joint; weights[i * 4] = 1 }
          geometry.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4))
          geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4))
          const skinned = new SkinnedMesh(geometry, part.mesh.material)
          skinned.name = part.mesh.name
          skinned.bind(rig.skeleton)
          skinned.frustumCulled = false
          part.mesh.removeFromParent()
          part.mesh.geometry.dispose()
          part.mesh = skinned
        }
      }
      part.fabric.name = `${part.mesh.name}_Color`
      if (part.fabric.map) part.fabric.map.name = `${part.mesh.name}_Texture`
    }
    scene.add(rig.root)
    // glTF skins are scene-space. Bake the drawing-unit conversion into their rest
    // data and translation tracks, not a parent scale some importers might ignore.
    const meters = 1.78 / 789
    for (const { mesh } of rig.parts) {
      mesh.geometry.deleteAttribute('topology')
      mesh.geometry.scale(meters, meters, meters)
      if (mesh instanceof SkinnedMesh) scene.add(mesh)
    }
    rig.skeleton.bones.forEach(b => b.position.multiplyScalar(meters))
    animations.forEach(clip => clip.tracks.forEach(track => {
      if (track.name.endsWith('.position')) {
        for (let i = 0; i < track.values.length; i++) track.values[i] *= meters
      }
    }))
    scene.updateMatrixWorld(true)
    rig.skeleton.calculateInverses()
    if (kind === 'fbx') {
      // FBX has no KHR_materials_unlit. Mirror each unlit color into its emissive
      // channel so flat colors remain visible in importers that start without lights.
      const materials = new Set<Material>()
      scene.traverse(object => {
        if (!(object instanceof Mesh)) return
        const list = Array.isArray(object.material) ? object.material : [object.material]
        list.forEach((material: Material) => materials.add(material))
      })
      materials.forEach(material => {
        if (material.type !== 'MeshBasicMaterial') return
        const basic = material as MeshBasicMaterial
        Object.assign(material, { emissive: basic.color.clone(), emissiveIntensity: 1, emissiveMap: basic.map })
      })
      const options = {
        version: 7400, target: 'threejs', unitScale: 1, upAxis: 'Y', forwardAxis: 'Z', coordAxis: 'X',
        bakeAnimations: true, embedTextures: true, textureTransformMode: 'direct' as const,
        animations, frameRate: 30,
      } as const
      type Transform = { rotationOrder?: number }
      type Normalized = {
        nodes?: { transform?: Transform }[]
        meshes?: { transform?: Transform; skin?: { bones?: { transform?: Transform }[] } }[]
      }
      const normalized = fromThreeObject(scene, options) as Normalized
      // FBX numbers describe extrinsic rotations, while Three uses intrinsic Euler
      // orders. Reverse the enum after conversion, leaving the already converted
      // angle values untouched (XYZ 0 -> ZYX 5, and so on).
      const reverse = [5, 4, 3, 2, 1, 0]
      const fix = (transform?: Transform) => {
        if (transform?.rotationOrder !== undefined) transform.rotationOrder = reverse[transform.rotationOrder] ?? 0
      }
      normalized.nodes?.forEach(node => fix(node.transform))
      normalized.meshes?.forEach(mesh => {
        fix(mesh.transform)
        mesh.skin?.bones?.forEach(bone => fix(bone.transform))
      })
      const bytes = exportFbx(normalized, options)
      const check = validateFbxBinary(bytes)
      if (!check.valid) throw new Error(check.errors.join('\n'))
      return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/octet-stream' })
    }
    const file = await new GLTFExporter().parseAsync(scene, {
      binary: true, trs: true, animations,
    })
    return new Blob([file as ArrayBuffer], { type: 'model/gltf-binary' })
  } finally {
    rig.dispose()
  }
}

const yieldToBrowser = () => new Promise<void>(resolve => setTimeout(resolve, 0))

async function image(
  snapshot: Snapshot, animated: boolean, onProgress: (value: number) => void, signal: AbortSignal,
) {
  const { mode, move, pitch, yaw, speed, loop, phase } = snapshot
  const canvas = document.createElement('canvas')
  const rig = createCharacter(snapshot.character)
  const plot = new ModelRenderer(document.createElement('canvas'), rig)
  const output = animated ? 576 : 1728
  const extent = move === 'jump' ? 527 : 465
  const ctx = canvas.getContext('2d', { willReadFrequently: animated })!
  const camera = new OrthographicCamera(-extent, extent, extent, -extent, 1, 4000)
  pointCamera(camera, yaw, pitch, move === 'jump' ? 460 : 394)
  canvas.width = canvas.height = output
  ctx.imageSmoothingEnabled = mode !== 'pixels'
  const resolution = mode === 'pixels' ? Math.round(extent / 2) : output
  plot.resize(resolution, resolution)
  function frame(t: number) {
    pose(rig, move, t)
    plot.render(camera, mode)
    if (animated) {
      ctx.fillStyle = '#e2e2e2'
      ctx.fillRect(0, 0, output, output)
    }
    ctx.globalAlpha = mode === 'skeleton' ? 0.57 : 1
    ctx.drawImage(plot.canvas, 0, 0, output, output)
    ctx.globalAlpha = 1
    if (mode === 'skeleton') drawBones(ctx, rig, camera, output, output, output / (2 * extent))
  }
  try {
    if (!animated) {
      frame(phase)
      return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')))
      })
    }
    const frames = Math.round(duration(move) * 20), gif = GIFEncoder()
    const interval = 50 / speed
    let colors: number[][] = []
    for (let i = 0; i < frames; i++) {
      if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
      frame(i / frames)
      const { data } = ctx.getImageData(0, 0, output, output)
      if (i === 0) colors = quantize(data, 256)
      const delay = 10 * (Math.round(interval * (i + 1) / 10) - Math.round(interval * i / 10))
      gif.writeFrame(applyPalette(data, colors), output, output, {
        palette: i === 0 ? colors : undefined, repeat: loop ? 0 : -1, delay,
      })
      onProgress((i + 1) / frames)
      await yieldToBrowser()
    }
    gif.finish()
    return new Blob([gif.bytes()], { type: 'image/gif' })
  } finally {
    plot.dispose()
  }
}

export async function download(
  kind: FileKind, name: string, snapshot: Snapshot, onProgress: (value: number) => void, signal: AbortSignal,
) {
  await yieldToBrowser()
  const data = kind === 'glb' || kind === 'fbx' ? await animatedModel(snapshot.character, kind) : await image(snapshot, kind === 'gif', onProgress, signal)
  if (signal.aborted) return
  const a = document.createElement('a')
  const url = URL.createObjectURL(data)
  a.href = url
  a.download = `${name.replace(/[\\/:*?"<>|]/g, '_')}.${kind}`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}