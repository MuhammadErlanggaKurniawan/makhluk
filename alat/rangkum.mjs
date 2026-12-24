// node alat/rangkum.mjs: gabungkan hasil adu + lebar mata semua dunia
import { readFileSync } from 'node:fs'
const J = f => JSON.parse(readFileSync(f)), N = 12, seeds = Array.from({ length: N }, (_, i) => i + 1)
export const median = a => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
export const adu = seeds.map(s => J(`data-dunia/bukti-${s}.json`)), dunia = seeds.map(s => J(`data-dunia/${s}.json`)), damai = seeds.map(s => J(`data-damai/${s}.json`))
const deg = r => r * 180 / Math.PI, at = (h, t, c, w = 200000) => { const q = h.filter(r => r[0] <= t && r[0] > t - w); return deg(q.reduce((s, r) => s + r[c], 0) / q.length) }
export const mata = (t, c, from = dunia) => from.map(w => at(w.history, t, c))
if (process.argv[2] === 'tulis') {
  const { writeFileSync } = await import('node:fs'), T = 1795000, id = (x, d = 1) => x.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
  const mid = (k, i) => median(adu.map(a => a[k].at(i))) * 3.6, best = Math.min(...adu[0].t.map((_, i) => mid('mangsa', i))), when = adu[0].t[adu[0].t.map((_, i) => mid('mangsa', i)).indexOf(best)]
  const m = mata(T, 3), p = mata(T, 4), d = mata(T, 3, damai), m2 = mata(6e6, 3), p2 = mata(6e6, 4), wide = (a, b) => a.filter((x, i) => x > b[i]).length
  const share = k => dunia.map(w => w.rescued[k] / (w.rescued[k] + w.births[k]) * 100), span = k => `${id(Math.min(...share(k)))} sampai ${id(Math.max(...share(k)))} persen`
  const up = adu.filter(a => a.pemangsa.at(-1) > a.pemangsa[0]).length
  const teks = {
    tMulai: `Dua belas kolam dijalankan terpisah dari nol, masing-masing 6 juta langkah atau setara 28 jam ditonton. Tidak ada nilai atau target di programnya: yang makan cukup beranak, sisanya mati. Semua kolam ditampilkan di sini.`,
    jPemangsa: `Pemangsa makin jago, di ${up} dari ${N} kolam`,
    jMangsa: 'Mangsa sempat pandai menghindar, lalu kemampuannya hilang lagi',
    tMangsa: `Dibalik: mangsa dari tiap zaman dikejar pemangsa hari pertama. Makin rendah makin pandai menghindar. Paling pandai sekitar jam ke-${Math.round(when / 216000)}, tapi di akhir ${adu.filter(a => a.mangsa.at(-1) >= a.mangsa[0]).length} dari ${N} kolam kembali seperti hari pertama atau lebih buruk.`,
    jMata: 'Matanya jadi berbeda, tapi bukan karena takut',
    tMata: `Luas pandang tiap mata sama, jadi mata lebar pasti pendek dan mata sempit bisa jauh. Setelah 8 jam, mata mangsa lebih lebar di ${wide(m, p)} dari ${N} kolam. Pemangsa bukan pemicunya: di ${N} kolam tanpa pemangsa, matanya melebar juga (nilai tengah ${Math.round(median(d))}°, dengan pemangsa ${Math.round(median(m))}°). Dugaan paling masuk akal adalah cara makannya, karena tanaman ada dekat di segala arah. Di akhir, polanya tinggal ${wide(m2, p2)} dari ${N} kolam.`,
    tBatas: `Kalau satu jenis nyaris punah, keturunan dari makhluk yang pernah berhasil dimasukkan lagi. Itu ${span(0)} dari kelahiran mangsa dan ${span(1)} dari kelahiran pemangsa. Kolam yang ditonton adalah kolam nomor 1, dipilih dari nomornya, bukan dari hasilnya. Belum diuji kenapa mangsa kehilangan kemampuan menghindarnya.`,
  }
  writeFileSync('docs/data/bukti.json', JSON.stringify({ adu: adu.map(({ seed, t, pemangsa, mangsa }) => ({ seed, t, pemangsa, mangsa })), mata: { mangsa: m, pemangsa: p, damai: d }, teks }))
  console.log('awal', id(mid('pemangsa', 0)), 'pemangsa akhir', id(mid('pemangsa', -1)), '| mangsa terbaik', id(best), 'di', when, 'akhir', id(mid('mangsa', -1))); for (const k in teks) console.log(k + ':', teks[k])
}
