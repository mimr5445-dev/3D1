import { black, paint, plain, type Brush, type Rig } from './loft'
import type { Person } from './cast'

const faceZ = 39

function portrait(p: Person, b: Brush) {
  b.fill(p.skinShade, 'M511 291 C537 350 519 408 481 435 C462 449 443 455 421 454 L426 467 H550 V286Z')
  b.fill(p.skinShade, 'M374 372 Q391 385 420 359 L421 373 Q393 394 374 382Z M447 365 Q468 388 495 372 L493 385 Q468 397 447 376Z')
  const eyeData = [
    { x: 389, y: 346, w: 31, h: p.eyes === 'soft' ? 32 : 29, pupil: 399 },
    { x: 473, y: 346, w: 31, h: p.eyes === 'soft' ? 32 : 29, pupil: 475 },
  ]
  for (const eye of eyeData) {
    const path = `M${eye.x - eye.w} ${eye.y} C${eye.x - eye.w} ${eye.y - 21} ${eye.x - 13} ${eye.y - 32} ${eye.x + 4} ${eye.y - 29} C${eye.x + 23} ${eye.y - 27} ${eye.x + eye.w} ${eye.y - 14} ${eye.x + eye.w} ${eye.y + 1} C${eye.x + eye.w} ${eye.y + 21} ${eye.x + 16} ${eye.y + eye.h} ${eye.x} ${eye.y + eye.h} C${eye.x - 21} ${eye.y + eye.h} ${eye.x - eye.w} ${eye.y + 18} ${eye.x - eye.w} ${eye.y}Z`
    b.fill('#fffefa', path)
    b.oval('#050407', eye.pupil, eye.y - 1, p.eyes === 'monolid' ? 5 : 5.6, p.eyes === 'monolid' ? 4.5 : 6)
    if (p.eyes !== 'open') {
      const lid = p.eyes === 'monolid' ? eye.y - 9 : eye.y - 1
      b.fill(p.skinShade, `M${eye.x - eye.w - 2} ${eye.y - 30} H${eye.x + eye.w + 2} V${lid} Q${eye.x} ${lid + 4} ${eye.x - eye.w - 2} ${lid + 2}Z`)
      b.stroke(black, 2.6, `M${eye.x - eye.w - 1} ${lid + 2} Q${eye.x} ${lid + 4} ${eye.x + eye.w + 1} ${lid}`)
    }
    b.stroke(black, 2.6, path)
  }
  if (p.eyes === 'soft') {
    b.fill(p.hair, 'M354 325 Q382 305 418 321 L417 326 Q381 315 354 330Z M443 321 Q478 305 505 322 L506 327 Q477 314 443 327Z')
    b.stroke(black, 2.4, 'M357 344 L351 339 M505 343 L511 337')
  } else if (p.eyes === 'monolid') {
    b.fill(p.hair, 'M351 324 Q382 307 419 323 L417 332 Q379 316 351 332Z M443 323 Q477 307 508 320 L509 329 Q478 316 443 333Z')
  } else {
    b.fill(p.hair, 'M348 331 Q379 298 421 326 L423 338 Q379 316 348 337Z M440 326 Q478 298 513 320 L516 330 Q478 316 439 339Z')
  }
  b.stroke(p.skinShade, 2.2, 'M433 362 Q426 379 437 379')
  if (p.beard === 'full') {
    b.fill(p.hair, 'M354 369 Q359 429 397 449 Q435 468 474 448 Q509 429 518 372 L504 399 Q484 420 462 419 Q434 417 412 420 Q380 421 365 397Z')
    b.fill(p.hairShade, 'M367 397 Q383 438 430 451 Q391 453 370 427Z')
  }
  if (p.beard === 'stubble') {
    b.fill(p.hair + '70', 'M363 387 Q380 421 405 419 Q433 415 461 418 Q489 420 508 387 Q498 435 463 446 Q428 455 395 441 Q373 430 363 387Z')
    b.fill(p.hair, 'M405 387 Q434 378 461 389 L455 397 Q432 390 410 398Z')
  }
  if (p.beard === 'mustache') {
    b.fill(p.hair, 'M378 403 Q393 378 429 387 Q450 376 481 391 L494 407 Q470 399 451 404 Q437 409 432 400 Q421 412 402 412 Q388 414 378 403Z')
  }
  if (p.beard !== 'full') b.stroke(black, 2.5, p.eyes === 'soft' ? 'M417 416 Q434 424 450 414' : 'M411 416 Q433 408 456 416')
  else b.stroke(black, 3, 'M414 411 Q434 403 455 412')
  if (p.id === 'freya') {
    for (const [x,y] of [[375,383],[383,386],[391,383],[477,382],[485,385],[493,381]]) b.oval('#a76f66',x,y,1.2,1)
  }
  if (p.glasses) {
    b.ctx.strokeStyle = black
    b.ctx.lineWidth = 4.1
    for (const x of [389, 473]) {
      b.ctx.beginPath()
      b.ctx.roundRect(x - 37, 315, 74, 66, 18)
      b.ctx.stroke()
    }
    b.stroke(black, 4, 'M426 338 Q432 333 438 338 M351 329 L339 325 M511 329 L524 324')
  }
}

function hairAndHat(rig: Rig, p: Person) {
  const hair = paint([314, 198, 244, 149], p.hair, b => {
    b.fill(p.hairShade, 'M316 271 Q430 304 556 263 L558 342 H316Z')
    if (p.hairStyle === 'sweep') b.fill(p.hairShade, 'M340 242 Q412 211 493 231 Q447 234 410 276 Q378 302 340 302Z')
    if (p.hairStyle === 'crop') b.fill(p.hairShade, 'M334 282 L348 297 L359 285 L371 298 L383 286 L397 298 L410 287 L423 298 L439 284 L452 297 L466 286 L480 298 L493 285 L507 296 L522 283 L539 298 L539 327 H334Z')
  }, b => b.fill(p.hairShade, 'M316 281 Q430 302 555 277 V340 H316Z'))
  if (p.headwear === 'none' || p.headwear === 'beanie') {
    if (p.hairStyle === 'afro') {
      rig.globe('Afro', 'Head', hair, [435, 257, faceZ - 10], [101, 68, 82], { outline: 4, segments: 40 })
      for (const [x, y, z, r] of [[344,264,100,31],[360,220,108,34],[397,195,111,34],[440,186,113,36],[482,202,107,34],[518,232,99,33],[530,278,91,28],[365,294,105,26],[505,295,100,26]]) {
        rig.globe(`Curl_${x}`, 'Head', plain(p.hair), [x,y,z], [r,r*.92,r*.88], { outline: 2.8, segments: 20 })
      }
    } else if (p.hairStyle === 'curls') {
      rig.loft('Curls', 'Head', hair, [
        [213,435,435,0],[220,382,487,49],[230,355,516,72],[249,338,532,86],[272,334,536,90],[295,340,530,84],[310,350,520,74],[316,366,504,57],[319,435,435,0],
      ], { shape: v => { v[2] += faceZ }, segments: 40, outline: 4 })
      for (const [x,y,r] of [[348,282,24],[365,246,27],[401,220,28],[443,215,30],[485,230,28],[518,261,26]]) {
        rig.globe(`Curl_${x}`, 'Head', plain(p.hair), [x,y,faceZ+98], [r,r*.9,r*.7], { outline: 2.6, segments: 20 })
      }
    } else {
      rig.loft('Hair', 'Head', hair, [
        [207,435,435,0],[213,395,476,43],[222,368,502,65],[239,347,523,82],[260,337,533,91],
        [282,338,532,91],[301,345,525,84],[310,357,513,68],[309,379,491,46],[306,435,435,0],
      ], { shape: v => { v[2] += faceZ }, segments: 40, outline: 4 })
    }
  }
  if (p.hairStyle === 'bun') rig.globe('Bun', 'Head', hair, [435, 268, faceZ - 88], [44, 43, 38], { outline: 4, segments: 28 })
  if (p.hairStyle === 'ponytail') {
    rig.globe('HairTie', 'Head', plain('#3d3133'), [513, 290, faceZ - 42], [12, 18, 16], { outline: 3 })
    rig.globe('Ponytail', 'Head', hair, [520, 346, faceZ - 48], [27, 63, 31], { outline: 4, segments: 32 })
  }

  if (p.headwear === 'helmet') {
    const helmet = paint([316, 195, 242, 132], p.jacket, b => {
      b.fill(p.jacketShade, 'M318 270 Q433 305 554 269 V330 H317Z')
      b.fill(p.accent, 'M345 231 Q399 203 454 210 Q386 216 348 244Z')
      b.stroke(black, 3.1, 'M435 202 L435 296')
    }, b => b.fill(p.jacketShade, 'M318 272 Q435 302 555 270 V330 H318Z'))
    rig.loft('Helmet', 'Head', helmet, [
      [200,435,435,0],[207,393,478,42],[218,366,505,66],[234,345,526,86],[255,333,537,99],
      [276,330,540,103],[295,332,538,102],[307,337,533,99],[313,347,523,90],[311,369,501,66],[305,435,435,0],
    ], { shape: v => { v[2] += faceZ }, segments: 48, outline: 4.3, grid: [20,12] })
    rig.loft('HelmetBrim', 'Head', plain(p.jacketShade), [
      [325,311,311,0],[349,304,315,5],[389,298,320,7],[435,296,322,8],[481,299,320,7],[521,305,315,5],[545,313,313,0],
    ], { axis: 'x', outline: 3, segments: 16, shape: v => { v[2] += faceZ + 100 * Math.sqrt(1 - ((v[0]-435)/126)**2) } })
  }
  if (p.headwear === 'beret' || p.headwear === 'beanie' || p.headwear === 'cap') {
    const fabric = paint([318, 190, 240, 137], p.headwear === 'beanie' ? p.accent : p.headwear === 'beret' ? p.accent : p.jacket, b => {
      b.fill(p.headwear === 'beret' ? '#603035' : p.jacketShade, 'M317 270 Q436 307 558 267 V330 H317Z')
      b.fill(p.jacketShade, 'M341 228 Q410 197 474 210 Q393 213 344 240Z')
      if (p.headwear === 'beanie') b.stroke(black, 3, 'M342 283 Q433 306 530 282 M342 294 Q433 317 530 293')
    })
    rig.loft(p.headwear, 'Head', fabric, [
      [p.headwear === 'beret' ? 207 : 192,435,435,0],[204,390,480,47],[216,363,509,71],[234,342,530,89],
      [254,329,542,98],[274,327,544,99],[292,331,539,96],[304,339,531,89],[310,351,519,78],[310,371,499,58],[306,435,435,0],
    ], { shape: v => { v[2] += faceZ; if (p.headwear === 'beret') v[0] -= Math.max(0, 275-v[1])*.23 }, segments: 44, outline: 4.1 })
    if (p.headwear === 'cap') {
      rig.loft('CapPeak', 'Head', plain(p.jacketShade), [
        [353,304,304,0],[380,300,307,4],[414,297,310,5],[448,297,310,5],[482,300,307,4],[517,305,305,0],
      ], { axis: 'x', outline: 3.6, shape: v => { v[2] += faceZ + 108 + 24 * (1-Math.abs(v[0]-435)/92) } })
    }
    if (p.headwear === 'beret') rig.globe('BeretStem', 'Head', plain(p.accent), [429,199,faceZ], [7,13,7], { outline: 2.7, segments: 20 })
  }
  if (p.headwear === 'scarf') {
    const scarf = paint([317, 207, 238, 261], p.accent, b => {
      b.fill('#542d3c', 'M506 223 Q565 345 504 456 L528 468 H556 V211Z')
      b.fill('#93586a', 'M341 260 Q382 220 429 219 Q371 232 345 276Z')
    })
    rig.globe('Headscarf', 'Head', scarf, [435, 338, faceZ - 36], [108, 127, 77], { outline: 4.1, segments: 48 })
    rig.loft('ScarfTail', 'Chest', scarf, [
      [432,435,435,0],[436,388,482,40],[447,372,498,54],[470,366,504,61],[488,378,492,50],[498,435,435,0],
    ], { outline: 4, shape: v => { v[2] -= 11 } })
  }
}

export function createFace(rig: Rig, p: Person) {
  const face = paint([330, 240, 212, 224], p.skin, b => portrait(p, b), b => {
    b.fill(p.skinShade, 'M477 295 C417 344 469 453 369 435 V466 H546 V292Z')
  }, 4)
  rig.globe('Face', 'Head', face, [435, 352, faceZ], [96, 103, 96], { outline: 4.2, segments: 64, grid: [28,20] })
  hairAndHat(rig, p)
}
