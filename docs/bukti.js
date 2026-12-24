// Halaman bukti: semua dunia ditampilkan, termasuk yang tidak sesuai harapan.
const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg'
const el = (tag, at = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; return e }
const id = (x, d = 1) => x.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
const median = a => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const PER_MENIT = 3.6 // langkah dunia ada 60 per detik, angka mentahnya per 1.000 langkah
const lama = t => { const m = t / 3600; return m < 1 ? 'awal' : m < 60 ? `${Math.round(m)} menit` : `${id(m / 60, m < 600 ? 1 : 0)} jam` }
let D

function garis(box, { key, color, name }) {
  const w = Math.max(280, box.clientWidth), h = 230, L = 34, R = 14, T = 12, B = 34, svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': name })
  const ts = D.adu[0].t, rows = D.adu.map(d => d[key].map(v => v * PER_MENIT)), mid = ts.map((_, i) => median(rows.map(r => r[i])))
  const top = Math.ceil(Math.max(...D.adu.flatMap(d => [...d.pemangsa, ...d.mangsa])) * PER_MENIT / 5) * 5
  const x = i => L + (w - L - R) * i / (ts.length - 1), y = v => h - B - (h - B - T) * v / top
  for (let v = 0; v <= top; v += top > 20 ? 10 : 5) { svg.append(el('line', { x1: L, x2: w - R, y1: y(v), y2: y(v), class: 'kisi' }), el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, v)) }
  const every = Math.ceil(ts.length / Math.floor((w - L) / 74))
  ts.forEach((t, i) => { if (i % every === 0) svg.append(el('text', { x: x(i), y: h - 12, 'text-anchor': i ? 'middle' : 'start' }, lama(t))) })
  const path = r => 'M' + r.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('L')
  for (const r of rows) svg.append(el('path', { d: path(r), class: 'tipis', stroke: color }))
  svg.append(el('path', { d: path(mid), class: 'tebal', stroke: color }))
  const end = mid.length - 1; svg.append(el('circle', { cx: x(end), cy: y(mid[end]), r: 5, fill: color, class: 'cincin' }))
  const cross = el('line', { y1: T, y2: h - B, class: 'silang', visibility: 'hidden' }), dot = el('circle', { r: 5, fill: color, class: 'cincin', visibility: 'hidden' }); svg.append(cross, dot)
  const show = i => { cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(mid[i])); for (const e of [cross, dot]) e.setAttribute('visibility', 'visible')
    const all = rows.map(r => r[i]); tip(box, x(i), y(mid[i]), `${id(mid[i])} per menit`, `${lama(ts[i])}. Dari ${id(Math.min(...all))} sampai ${id(Math.max(...all))}`) }
  const hide = () => { for (const e of [cross, dot]) e.setAttribute('visibility', 'hidden'); tip(box) }
  svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(); show(Math.min(end, Math.max(0, Math.round((e.clientX - r.left - L) / (w - L - R) * end)))) }); svg.addEventListener('pointerleave', hide)
  let at = end; svg.setAttribute('tabindex', 0); svg.addEventListener('focus', () => show(at)); svg.addEventListener('blur', hide)
  svg.addEventListener('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); at = Math.min(end, Math.max(0, at + s)); show(at) } })
  box.replaceChildren(svg)
}

function titik(box) {
  const rows = [['Mangsa', D.mata.mangsa, 'var(--mangsa)'], ['Pemangsa', D.mata.pemangsa, 'var(--pemangsa)'], ['Mangsa tanpa pemangsa', D.mata.damai, 'var(--mangsa)']]
  const w = Math.max(280, box.clientWidth), narrow = w < 520, L = narrow ? 10 : 176, R = 16, rowH = narrow ? 84 : 70, h = rows.length * rowH + 48
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': 'Lebar mata di tiap dunia' }), x = v => L + (w - L - R) * v / 360, foot = h - 28
  for (let v = 0; v <= 360; v += 90) svg.append(el('line', { x1: x(v), x2: x(v), y1: 20, y2: foot, class: 'kisi' }), el('text', { x: x(v), y: h - 10, 'text-anchor': v === 0 && narrow ? 'start' : v === 360 ? 'end' : 'middle' }, `${v}°`))
  svg.append(el('line', { x1: x(180), x2: x(180), y1: 20, y2: foot, class: 'acuan' }), el('text', { x: x(180), y: 13, 'text-anchor': 'middle' }, 'semua mulai dari 180°'))
  rows.forEach(([name, vals, color], k) => {
    const y = 20 + rowH * (k + .5) + (narrow ? 12 : 0), used = []
    svg.append(el('text', { x: narrow ? L : L - 14, y: narrow ? y - 34 : y + 5, 'text-anchor': narrow ? 'start' : 'end', class: 'nama' }, name))
    for (const v of [...vals].sort((a, b) => a - b)) {
      let off = 0; for (const s of narrow ? [0, -8, 8, -16, 16, -24, 24, -32, 32] : [0, -10, 10, -20, 20, -30, 30]) if (!used.some(u => Math.abs(u[0] - x(v)) < 9 && u[1] === s)) { off = s; break }
      used.push([x(v), off]); const c = el('circle', { cx: x(v), cy: y + off, r: narrow ? 4 : 4.5, fill: color, class: 'cincin' }), hit = el('circle', { cx: x(v), cy: y + off, r: 12, fill: 'transparent' })
      hit.addEventListener('pointerenter', () => { c.setAttribute('r', 6.5); tip(box, x(v), y + off, `${Math.round(v)}°`, name) }); hit.addEventListener('pointerleave', () => { c.setAttribute('r', 4.5); tip(box) }); svg.append(c, hit)
    }
    const m = median(vals); svg.append(el('line', { x1: x(m), x2: x(m), y1: y - 15, y2: y + 15, class: 'tengah' }))
  })
  box.replaceChildren(svg)
}

function tip(box, x, y, value, note) {
  let t = box.querySelector('.tip'); if (value === undefined) return t?.remove()
  if (!t) { t = document.createElement('div'); t.className = 'tip'; t.append(document.createElement('strong'), document.createElement('span')); box.append(t) }
  t.children[0].textContent = value; t.children[1].textContent = note
  t.style.transform = `translate(${Math.min(Math.max(0, x - t.offsetWidth / 2), box.clientWidth - t.offsetWidth)}px, ${Math.max(0, y - t.offsetHeight - 14)}px)`
}

function tabel() {
  const t = $('angka'), head = t.createTHead().insertRow(), body = t.createTBody(); t.replaceChildren(t.tHead, body)
  for (const s of ['Dunia', 'Pemangsa awal', 'Pemangsa akhir', 'Lawan mangsa akhir', 'Mata mangsa', 'Mata pemangsa', 'Tanpa pemangsa']) { const c = document.createElement('th'); c.scope = 'col'; c.textContent = s; head.append(c) }
  D.adu.forEach((d, i) => { const r = body.insertRow(); for (const v of [d.seed, id(d.pemangsa[0] * PER_MENIT), id(d.pemangsa.at(-1) * PER_MENIT), id(d.mangsa.at(-1) * PER_MENIT), `${Math.round(D.mata.mangsa[i])}°`, `${Math.round(D.mata.pemangsa[i])}°`, `${Math.round(D.mata.damai[i])}°`]) r.insertCell().textContent = v })
}

const draw = () => { garis($('gPemangsa'), { key: 'pemangsa', color: 'var(--pemangsa)', name: 'Tangkapan pemangsa tiap zaman lawan mangsa hari pertama' }); garis($('gMangsa'), { key: 'mangsa', color: 'var(--mangsa)', name: 'Tangkapan pemangsa hari pertama lawan mangsa tiap zaman' }); titik($('gMata')) }
$('buktinya').onclick = async () => {
  if (!D) { D = await fetch('data/bukti.json').then(r => r.json()); tabel(); for (const k in D.teks) $(k).textContent = D.teks[k] }
  $('bukti').showModal(); draw()
}
$('tutup').onclick = () => $('bukti').close()
$('bukti').addEventListener('click', e => { if (e.target === $('bukti')) $('bukti').close() })
addEventListener('resize', () => { if ($('bukti').open) draw() })
