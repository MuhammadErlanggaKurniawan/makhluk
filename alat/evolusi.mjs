// node alat/evolusi.mjs <seed> <langkah> <folder>: satu dunia dari nol, menyimpan potret penghuninya di sepanjang jalan
import { writeFileSync, mkdirSync } from 'node:fs'
import { World, GENOME, PREY, PRED } from '../docs/dunia.js'
const [seed, steps, dir] = [+process.argv[2], +process.argv[3], process.argv[4]]
mkdirSync(dir, { recursive: true })
const w = new World(seed, { peace: process.argv[5] === 'damai' }), marks = [0], history = []
for (let t = 4000; t < steps; t = Math.round(t * 1.6 / 1000) * 1000) marks.push(t)
marks.push(steps)
const sample = (kind, n) => { const m = w.members(kind); while (m.length > n) m.splice(w.rnd() * m.length | 0, 1); return m }
const med = a => { a.sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0 }
const shots = []
for (;;) {
  if (w.time === marks[shots.length]) {
    const ids = [sample(PREY, 120), sample(PRED, 30)], buf = new Float32Array((ids[0].length + ids[1].length) * GENOME)
    ids.flat().forEach((i, k) => buf.set(w.genome(i), k * GENOME))
    writeFileSync(`${dir}/${seed}-${shots.length}.bin`, buf)
    shots.push({ t: w.time, n: ids.map(a => a.length), gen: ids.map(a => med(a.map(i => w.gen[i]))) })
  }
  if (w.time % (w.time < 200000 ? 2000 : 10000) === 0) { const m = [0, 1].map(k => w.members(k)); history.push([w.time, m[0].length, m[1].length, ...m.map(a => med(a.map(i => w.fov[i]))), ...m.map(a => med(a.map(i => w.gen[i])))].map(x => +x.toFixed(3))) }
  if (w.time >= steps) break
  w.step()
}
writeFileSync(`${dir}/${seed}.json`, JSON.stringify({ seed, steps, shots, history, rescued: w.rescued, births: w.births, eaten: w.eaten }))
