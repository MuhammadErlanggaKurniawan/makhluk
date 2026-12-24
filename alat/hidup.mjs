// node alat/hidup.mjs: tangkapan per menit di dunia yang hidup (bukan arena), persis seperti yang ditonton
import { readFileSync } from 'node:fs'
import { World, KIND, GENOME, NW } from '../docs/dunia.js'
const info = JSON.parse(readFileSync('docs/data/zaman.json')), b = readFileSync('docs/data/zaman.bin'), raw = new Int16Array(b.buffer, b.byteOffset, b.length / 2), L = info.potret.length - 1
const load = (e, k) => { const s = info.potret[e]; return Array.from({ length: s.n[k] }, (_, i) => { const g = new Float32Array(GENOME), o = (s.mulai + (k ? s.n[0] : 0) + i) * GENOME; for (let q = 0; q < NW; q++) g[q] = raw[o + q] * s.skala / 32767; g[NW] = raw[o + NW] / 5000; g[NW + 1] = raw[o + NW + 1] / 32767; return g }) }
for (const [name, a, p] of [['awal lawan awal', 0, 0], ['pemangsa sekarang, mangsa awal', 0, L], ['pemangsa awal, mangsa sekarang', L, 0], ['sekarang lawan sekarang', L, L]]) {
  const r = []
  for (let s = 1; s <= 6; s++) {
    const w = new World(s, { empty: true }); [a, p].forEach((e, k) => { const from = load(e, k); for (let i = 0; i < (k ? 36 : 180); i++) w.add(k, from[i % from.length], { e: KIND[k].birth * .6 }) }); for (let i = 0; i < 300; i++) w.sprout()
    for (let i = 0; i < 1800; i++) w.step(); r.push([w.eaten[1], ...w.count])
  }
  console.log(name.padEnd(32), '30 detik pertama, tangkapan', r.map(x => x[0]).join(' '), '| mangsa sisa', r.map(x => x[1]).join(' '), '| pemangsa', r.map(x => x[2]).join(' '))
}
