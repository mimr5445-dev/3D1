import { person } from './cast'
import { createSoldier } from './soldier'
import { createFace } from './faces'
import { createOutfit, createSkinHands, skeleton } from './outfits'

export function createCharacter(id: string) {
  const config = person(id)
  if (config.original) return createSoldier()
  const rig = skeleton(config.latin)
  createOutfit(rig, config)
  createFace(rig, config)
  createSkinHands(rig, config)
  rig.root.userData.character = config.id
  rig.root.userData.role = config.role
  return rig
}
