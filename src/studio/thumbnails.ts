import { OrthographicCamera } from 'three'
import { moves, pose, type Move } from '../model/moves'
import { createCharacter } from '../model/people'
import { ModelRenderer, pointCamera } from './render'

const cache = new Map<string, Promise<Record<Move, string>>>()

export function motionPosters(character: string) {
  let pending = cache.get(character)
  if (pending) return pending
  pending = (async () => {
    const rig = createCharacter(character)
    const canvas = document.createElement('canvas')
    const plot = new ModelRenderer(canvas, rig)
    plot.resize(210, 224)
    const result = {} as Record<Move, string>
    try {
      for (const { id, poster: [angle, phase] } of moves) {
        const extent = id === 'base' ? 427 : id === 'run' ? 414 : 408
        const camera = new OrthographicCamera(-extent, extent, extent * 1.066, -extent * 1.066, 1, 4000)
        pose(rig, id, phase)
        pointCamera(camera, angle, 0.065, id === 'jump' ? 550 : id === 'run' ? 390 : 394)
        plot.render(camera, 'model')
        result[id] = canvas.toDataURL('image/png')
      }
      return result
    } finally {
      plot.dispose()
    }
  })()
  cache.set(character, pending)
  return pending
}
