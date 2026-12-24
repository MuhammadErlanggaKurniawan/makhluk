// node alat/kemas.mjs <folder> <seed>: potret satu dunia jadi berkas kecil untuk penonton (Int16)
import { readFileSync, writeFileSync } from 'node:fs'
import { GENOME, NW } from '../docs/dunia.js'
const [dir, seed] = process.argv.slice(2), info = JSON.parse(readFileSync(`${dir}/${seed}.json`)), all = [], potret = []
let mulai = 0
info.shots.forEach((s, k) => {
  const b = readFileSync(`${dir}/${seed}-${k}.bin`), f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), q = new Int16Array(f.length), n = f.length / GENOME
  let skala = 0; f.forEach((v, i) => { if (i % GENOME < NW) skala = Math.max(skala, Math.abs(v)) })
  f.forEach((v, i) => { const c = i % GENOME; q[i] = Math.round(c < NW ? v / skala * 32767 : c === NW ? v * 5000 : v * 32767) })
  all.push(Buffer.from(q.buffer)); potret.push({ t: s.t, n: s.n, gen: s.gen, skala, mulai }); mulai += n
})
writeFileSync('docs/data/zaman.bin', Buffer.concat(all)); writeFileSync('docs/data/zaman.json', JSON.stringify({ seed: +seed, potret }))
console.log(potret.length, 'potret', (Buffer.concat(all).length / 1e6).toFixed(1), 'MB')
