// node alat/bukti.mjs <folder> <seed>: tiap zaman diadu dengan leluhur hari pertama
import { readFileSync, writeFileSync } from 'node:fs'
import { duel, unpack } from '../docs/arena.js'
const [dir, seed] = process.argv.slice(2), info = JSON.parse(readFileSync(`${dir}/${seed}.json`)), R = 5
const load = k => { const b = readFileSync(`${dir}/${seed}-${k}.bin`); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), info.shots[k].n) }
const era = info.shots.map((_, k) => load(k)), run = (prey, pred) => { let c = 0; for (let r = 0; r < R; r++) c += duel(prey, pred, 900 + r, { steps: 2400 }).caught; return +(c / R).toFixed(3) }
const out = { seed: +seed, t: info.shots.map(s => s.t), gen: info.shots.map(s => s.gen),
  pemangsa: era.map(e => run(era[0][0], e[1])), mangsa: era.map(e => run(e[0], era[0][1])), sezaman: era.map(e => run(e[0], e[1])) }
writeFileSync(`${dir}/bukti-${seed}.json`, JSON.stringify(out))
