// node alat/adu.mjs <seed> <folder>: awal vs sekarang, 6 putaran tiap pasangan
import { readFileSync } from 'node:fs'
import { duel, unpack } from '../docs/arena.js'
const [seed, dir] = process.argv.slice(2), info = JSON.parse(readFileSync(`${dir}/${seed}.json`))
const load = k => { const b = readFileSync(`${dir}/${seed}-${k}.bin`); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), info.shots[k].n) }
const old = load(0), now = load(info.shots.length - 1), deg = r => Math.round(r * 180 / Math.PI), last = info.history.at(-1)
const run = (prey, pred) => { const r = Array.from({ length: 6 }, (_, s) => duel(prey, pred, 100 + s)); return [r.reduce((s, x) => s + x.caught, 0) / 6, r.reduce((s, x) => s + x.plants, 0) / 6] }
const oo = run(old[0], old[1]), on = run(old[0], now[1]), no = run(now[0], old[1]), nn = run(now[0], now[1])
console.log(`s${String(seed).padEnd(2)} gen ${last[5]}/${last[6]} ditolong ${info.rescued} mata ${deg(last[3])}/${deg(last[4])} | tangkapan/pemangsa/1k: awal-awal ${oo[0].toFixed(2)}  pemangsa baru vs mangsa awal ${on[0].toFixed(2)}  pemangsa awal vs mangsa baru ${no[0].toFixed(2)}  baru-baru ${nn[0].toFixed(2)} | tanaman ${oo[1].toFixed(1)} -> ${no[1].toFixed(1)}`)
