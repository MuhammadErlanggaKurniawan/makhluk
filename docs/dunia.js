// Dunia makhluk: satu inti simulasi, dipakai di browser dan di Node.
// Tidak ada nilai atau target. Yang makan cukup beranak, anaknya mewarisi otak dan mata dengan sedikit mutasi.
export const W = 1600, H = 1000, SECTORS = 9, MEM = 4, HID = 12
export const NIN = SECTORS * 3 + 3 + MEM, NOUT = 2 + MEM
export const NW = NIN * HID + (HID + 1) * NOUT, GENOME = NW + 2 // + eye width, + colour
export const PREY = 0, PRED = 1
const TAU = Math.PI * 2, CELL = 80, GX = W / CELL, GY = Math.ceil(H / CELL)
const VIEW = Math.PI * 150 * 150 / 2 // area an eye covers: wide means short
export const FOV_MIN = 0.6, FOV_MAX = 6.0, FOV_START = Math.PI
export const reach = fov => Math.min(320, Math.sqrt(2 * VIEW / fov))
export const KIND = [
  { max: 460, floor: 40, r: 6, v: 2.0, turn: .17, rest: .035, move: .05, meal: 11, share: 0, birth: 70, start: 35, life: 5200 },
  { max: 130, floor: 12, r: 9, v: 2.6, turn: .085, rest: .15, move: .2, meal: 20, share: .5, birth: 130, start: 65, life: 7000 },
]
export const ENV = { sprout: 1 }
const DIGEST = 70, PLANTS = 800

export function random(seed) { // sfc32, small and repeatable
  let a = seed | 0, b = 0x9e3779b9 | 0, c = 0x243f6a88 | 0, d = 1
  const next = () => { const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0; return (t >>> 0) / 4294967296 }
  for (let i = 0; i < 15; i++) next()
  let spare = null
  next.normal = () => {
    if (spare !== null) { const s = spare; spare = null; return s }
    const r = Math.sqrt(-2 * Math.log(1 - next())), t = TAU * next(); spare = r * Math.sin(t); return r * Math.cos(t)
  }
  return next
}

export class World {
  constructor(seed = 1, { arena = false, peace = false, empty = false } = {}) {
    this.rnd = random(seed); this.arena = arena; this.peace = peace; this.time = 0
    const n = this.max = KIND[0].max + KIND[1].max
    for (const k of ['x', 'y', 'a', 'v', 'e', 'fov', 'hue', 'turn', 'push']) this[k] = new Float32Array(n)
    this.alive = new Uint8Array(n); this.kind = new Uint8Array(n); this.age = new Int32Array(n); this.digest = new Int32Array(n)
    this.gen = new Int32Array(n); this.kids = new Int32Array(n); this.id = new Int32Array(n); this.meals = new Int32Array(n)
    this.w = new Float32Array(n * NW); this.inp = new Float32Array(n * NIN); this.hid = new Float32Array(n * HID); this.mem = new Float32Array(n * MEM)
    this.px = new Float32Array(PLANTS); this.py = new Float32Array(PLANTS); this.pOn = new Uint8Array(PLANTS)
    this.head = [new Int32Array(GX * GY), new Int32Array(GX * GY)]; this.next = [new Int32Array(PLANTS), new Int32Array(n)]
    this.patch = Array.from({ length: 6 }, () => [this.rnd() * W, this.rnd() * H, this.rnd() * TAU])
    this.count = [0, 0]; this.nextId = 1; this.fossils = [[], []]; this.rescued = [0, 0]; this.eaten = [0, 0]; this.births = [0, 0]
    this.events = [] // for the viewer: [type, x, y]
    for (let i = 0; i < PLANTS * .7; i++) this.sprout()
    if (!arena && !empty) { for (let i = 0; i < 260; i++) this.add(PREY, this.fresh()); if (!peace) for (let i = 0; i < 60; i++) this.add(PRED, this.fresh()) }
  }

  fresh() {
    const g = new Float32Array(GENOME)
    for (let i = 0; i < NW; i++) g[i] = this.rnd.normal() * .7
    g[NW] = FOV_START; g[NW + 1] = this.rnd()
    return g
  }

  genome(i) { const g = new Float32Array(GENOME); g.set(this.w.subarray(i * NW, (i + 1) * NW)); g[NW] = this.fov[i]; g[NW + 1] = this.hue[i]; return g }

  mutated(g) {
    const m = Float32Array.from(g), r = this.rnd
    for (let i = 0; i < NW; i++) if (r() < .05) m[i] = r() < .04 ? r.normal() * .7 : m[i] * .995 + r.normal() * .32
    m[NW] = Math.min(FOV_MAX, Math.max(FOV_MIN, m[NW] * Math.exp(r.normal() * .05)))
    m[NW + 1] = (m[NW + 1] + r.normal() * .012 + 1) % 1
    return m
  }

  add(kind, g, { x = this.rnd() * W, y = this.rnd() * H, gen = 0, e = KIND[kind].start } = {}) {
    if (this.count[kind] >= KIND[kind].max) return -1
    const from = kind ? KIND[0].max : 0, to = kind ? this.max : KIND[0].max
    let i = from; while (i < to && this.alive[i]) i++
    if (i === to) return -1
    this.alive[i] = 1; this.kind[i] = kind; this.x[i] = x; this.y[i] = y; this.a[i] = this.rnd() * TAU; this.v[i] = 0; this.e[i] = e
    this.age[i] = this.rnd() * 200; this.digest[i] = 0; this.gen[i] = gen; this.kids[i] = 0; this.meals[i] = 0; this.id[i] = this.nextId++
    this.w.set(g.subarray(0, NW), i * NW); this.fov[i] = g[NW]; this.hue[i] = g[NW + 1]; this.mem.fill(0, i * MEM, (i + 1) * MEM)
    this.count[kind]++
    return i
  }

  remove(i) { this.alive[i] = 0; this.count[this.kind[i]]-- }

  sprout() {
    let k = -1
    for (let t = 0; t < 6 && k < 0; t++) { const c = this.rnd() * PLANTS | 0; if (!this.pOn[c]) k = c }
    if (k < 0) return
    let x, y
    if (this.rnd() < .12) { x = this.rnd() * W; y = this.rnd() * H }
    else { const p = this.patch[this.rnd() * this.patch.length | 0]; x = p[0] + this.rnd.normal() * 95; y = p[1] + this.rnd.normal() * 95 }
    this.px[k] = (x + W) % W; this.py[k] = (y + H) % H; this.pOn[k] = 1
  }

  index() {
    const [hp, ha] = this.head, [np, na] = this.next
    hp.fill(-1); ha.fill(-1)
    for (let i = 0; i < PLANTS; i++) if (this.pOn[i]) { const c = (this.px[i] / CELL | 0) + (this.py[i] / CELL | 0) * GX; np[i] = hp[c]; hp[c] = i }
    for (let i = 0; i < this.max; i++) if (this.alive[i]) { const c = Math.min(GX - 1, this.x[i] / CELL | 0) + Math.min(GY - 1, this.y[i] / CELL | 0) * GX; na[i] = ha[c]; ha[c] = i }
  }

  // eyes: nine sectors, in each how close the nearest plant, prey and predator is
  see(i) {
    const { inp } = this, o = i * NIN, fov = this.fov[i], R = reach(fov), R2 = R * R, x = this.x[i], y = this.y[i], a = this.a[i]
    inp.fill(0, o, o + SECTORS * 3)
    const x0 = Math.floor((x - R) / CELL), x1 = Math.floor((x + R) / CELL), y0 = Math.floor((y - R) / CELL), y1 = Math.floor((y + R) / CELL)
    const c = Math.cos(a), s = Math.sin(a), half = fov / 2, k = SECTORS / fov, wide = Math.cos(half)
    const look = (px, py, ch) => {
      let dx = px - x, dy = py - y
      if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W
      if (dy > H / 2) dy -= H; else if (dy < -H / 2) dy += H
      const d2 = dx * dx + dy * dy; if (d2 > R2 || d2 < 1e-6) return
      const d = Math.sqrt(d2), f = dx * c + dy * s; if (f < wide * d) return
      const ang = Math.atan2(dy * c - dx * s, f), at = o + Math.min(SECTORS - 1, (ang + half) * k | 0) * 3 + ch, near = 1 - d / R
      if (near > inp[at]) inp[at] = near
    }
    const { px, py, kind } = this, [hp, ha] = this.head, [np, na] = this.next
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      const cell = (gx + GX) % GX + (gy + GY) % GY * GX
      for (let p = hp[cell]; p >= 0; p = np[p]) look(px[p], py[p], 0)
      for (let j = ha[cell]; j >= 0; j = na[j]) if (j !== i) look(this.x[j], this.y[j], 1 + kind[j])
    }
  }

  think(i) {
    this.see(i)
    const { inp, hid, mem, w } = this, K = KIND[this.kind[i]], o = i * NIN, h = i * HID, m = i * MEM
    let q = o + SECTORS * 3
    inp[q++] = Math.min(1, this.e[i] / K.birth) * 2 - 1; inp[q++] = this.v[i] / K.v; inp[q++] = 1
    for (let k = 0; k < MEM; k++) inp[q++] = mem[m + k]
    let p = i * NW
    for (let j = 0; j < HID; j++) { let s = 0; for (let k = 0; k < NIN; k++) s += w[p++] * inp[o + k]; hid[h + j] = Math.tanh(s) }
    for (let j = 0; j < NOUT; j++) {
      let s = w[p + HID]; for (let k = 0; k < HID; k++) s += w[p + k] * hid[h + k]; p += HID + 1
      if (j === 0) this.turn[i] = Math.tanh(s); else if (j === 1) this.push[i] = 1 / (1 + Math.exp(-s)); else mem[m + j - 2] = Math.tanh(s)
    }
  }

  step() {
    const { x, y, a, v, e, alive, kind, age, digest, rnd } = this
    this.time++
    for (const p of this.patch) { p[2] += rnd.normal() * .03; p[0] = (p[0] + Math.cos(p[2]) * .12 + W) % W; p[1] = (p[1] + Math.sin(p[2]) * .12 + H) % H }
    for (let n = 0; n < 2; n++) if (rnd() < ENV.sprout) this.sprout()
    this.index()
    const phase = this.time % 3
    for (let i = 0; i < this.max; i++) if (alive[i]) {
      const K = KIND[kind[i]]
      if (i % 3 === phase) this.think(i)
      const full = digest[i] > 0 ? (digest[i]--, .45) : 1
      a[i] += this.turn[i] * K.turn; v[i] += (this.push[i] * K.v * full - v[i]) * .16
      x[i] = (x[i] + Math.cos(a[i]) * v[i] + W) % W; y[i] = (y[i] + Math.sin(a[i]) * v[i] + H) % H
      const s = v[i] / K.v; e[i] -= K.rest + K.move * s * s; age[i]++
    }
    this.eat()
    if (!this.arena) this.lifecycle()
  }

  eat() {
    const { x, y, e, alive, kind, digest, px, py, pOn } = this, [hp, ha] = this.head, [np, na] = this.next
    for (let i = 0; i < this.max; i++) if (alive[i]) {
      const K = KIND[kind[i]], cx = x[i] / CELL | 0, cy = y[i] / CELL | 0
      if (kind[i] && digest[i] > 0) continue
      done: for (let gy = cy - 1; gy <= cy + 1; gy++) for (let gx = cx - 1; gx <= cx + 1; gx++) {
        const cell = (gx + GX) % GX + (gy + GY) % GY * GX
        if (!kind[i]) {
          for (let p = hp[cell]; p >= 0; p = np[p]) if (pOn[p] && near(px[p] - x[i], py[p] - y[i], 9)) { pOn[p] = 0; e[i] += K.meal; this.eaten[0]++; this.meals[i]++ }
        } else {
          for (let j = ha[cell]; j >= 0; j = na[j]) if (alive[j] && !kind[j] && near(x[j] - x[i], y[j] - y[i], 13)) {
            e[i] += K.meal + e[j] * K.share; digest[i] = DIGEST; this.eaten[1]++; this.meals[i]++; this.events.push(1, x[j], y[j])
            if (this.arena) { x[j] = rnd2(this) * W; y[j] = rnd2(this) * H } else this.remove(j)
            break done
          }
        }
      }
    }
  }

  lifecycle() {
    for (let i = 0; i < this.max; i++) if (this.alive[i]) {
      const k = this.kind[i], K = KIND[k]
      if (this.e[i] <= 0 || this.age[i] > K.life) { this.events.push(2, this.x[i], this.y[i]); this.remove(i); continue }
      if (this.e[i] > K.birth && this.count[k] < K.max) {
        const g = this.genome(i), child = this.add(k, this.mutated(g), { x: this.x[i], y: this.y[i], gen: this.gen[i] + 1, e: this.e[i] / 2 })
        if (child < 0) continue
        this.e[i] /= 2; this.kids[i]++; this.births[k]++; this.age[child] = 0; this.events.push(3, this.x[i], this.y[i])
        // the bank a dying species is refilled from
        if (this.kids[i] === 2) { const f = this.fossils[k]; f[f.length < 60 ? f.length : this.rnd() * 60 | 0] = { g, gen: this.gen[i] } }
      }
    }
    // one at a time and rarely, so rescued prey can't feed the predators that finished off the rest
    if (this.time % 40 === 0) for (const k of this.peace ? [PREY] : [PREY, PRED]) if (this.count[k] < KIND[k].floor) {
      const f = this.fossils[k], pick = f.length ? f[this.rnd() * f.length | 0] : null
      this.add(k, pick ? this.mutated(pick.g) : this.fresh(), { gen: pick ? pick.gen + 1 : 0 }); this.rescued[k]++
    }
    if (this.events.length > 600) this.events.length = 0
  }

  members(kind) { const out = []; for (let i = 0; i < this.max; i++) if (this.alive[i] && this.kind[i] === kind) out.push(i); return out }
}
const near = (dx, dy, r) => {
  if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W
  if (dy > H / 2) dy -= H; else if (dy < -H / 2) dy += H
  return dx * dx + dy * dy < r * r
}
const rnd2 = w => w.rnd()
