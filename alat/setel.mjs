// node alat/setel.mjs <detik> '<json pemangsa>' '<json mangsa>': apakah dunia ini seimbang
import { World, KIND, ENV } from '../docs/dunia.js'
const [sec, pred, prey, sprout] = process.argv.slice(2); ENV.sprout = +sprout
Object.assign(KIND[1], JSON.parse(pred || '{}')); Object.assign(KIND[0], JSON.parse(prey || '{}'))
const w = new World(5), t0 = performance.now(), P = [[], []]
while (performance.now() - t0 < sec * 1000) { w.step(); if (w.time % 100 === 0) { P[0].push(w.count[0]); P[1].push(w.count[1]) } }
const half = P.map(p => p.slice(p.length / 2).sort((a, b) => a - b)), q = (a, f) => a[Math.floor(a.length * f)]
const g = k => { const m = w.members(k); return m.reduce((s, i) => s + w.gen[i], 0) / m.length }
console.log(`tumbuh ${sprout} ${(pred || '-').padEnd(34)} ${(prey || '-').padEnd(26)} mangsa ${q(half[0], .05)}-${q(half[0], .5)}-${q(half[0], .95)} pemangsa ${q(half[1], .05)}-${q(half[1], .5)}-${q(half[1], .95)} ditolong/1k ${(w.rescued[0] / w.time * 1000).toFixed(2)}/${(w.rescued[1] / w.time * 1000).toFixed(2)} gen ${g(0).toFixed(0)}/${g(1).toFixed(0)} (${w.time / 1000 | 0}k)`)
