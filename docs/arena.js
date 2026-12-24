// Adu lintas zaman: pemangsa dari satu potret lawan mangsa dari potret lain. Tidak ada yang mati atau beranak,
// mangsa yang tertangkap muncul lagi di tempat lain, jadi jumlahnya selalu sama.
import { World, KIND, PREY, PRED, GENOME } from './dunia.js'
export function duel(prey, pred, seed, { nPrey = 100, nPred = 20, warm = 400, steps = 3000 } = {}) {
  const w = new World(seed, { arena: true })
  for (let i = 0; i < nPrey; i++) w.add(PREY, prey[i % prey.length])
  for (let i = 0; i < nPred; i++) w.add(PRED, pred[i % pred.length])
  let from = null
  for (let t = 0; t < warm + steps; t++) {
    if (t === warm) from = [...w.eaten]
    w.step(); w.events.length = 0
    for (let i = 0; i < w.max; i++) if (w.alive[i]) w.e[i] = KIND[w.kind[i]].birth * .55
  }
  return { caught: (w.eaten[1] - from[1]) / nPred / steps * 1000, plants: (w.eaten[0] - from[0]) / nPrey / steps * 1000 }
}
export const unpack = (buf, n) => { const all = new Float32Array(buf); return [0, 1].map(k => Array.from({ length: n[k] }, (_, i) => { const o = ((k ? n[0] : 0) + i) * GENOME; return all.subarray(o, o + GENOME) })) }
