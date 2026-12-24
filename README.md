# Makhluk

Kolam berisi ratusan makhluk dengan otak neural network kecil (34 masukan, 12 sel, 6 keluaran). Tidak ada nilai atau target: yang makan cukup beranak, anaknya mewarisi otak dan mata dengan sedikit mutasi, yang gagal mati.

**Tonton: https://muhammaderlanggakurniawan.github.io/makhluk/**

Lokal: `python3 -m http.server --directory docs`, lalu buka alamat yang muncul.

| Berkas | Isi |
|---|---|
| `docs/dunia.js` | simulasi, dipakai di browser dan di Node |
| `docs/arena.js` | adu lintas zaman (jumlah tetap, tidak ada yang mati) |
| `docs/lihat.js`, `docs/bukti.js` | penonton dan halaman bukti |
| `alat/evolusi.mjs` | satu dunia dari nol, menyimpan potret penghuninya |
| `alat/bukti.mjs`, `alat/rangkum.mjs`, `alat/kemas.mjs` | adu, rangkuman, berkas untuk web |

Mengulang dari nol (sekitar 25 menit, 12 inti):

```sh
for s in {1..12}; do node alat/evolusi.mjs $s 6000000 data-dunia & done; wait
for s in {1..12}; do node alat/evolusi.mjs $s 1795000 data-damai damai & done; wait
for s in {1..12}; do node alat/bukti.mjs data-dunia $s & done; wait
node alat/rangkum.mjs tulis && node alat/kemas.mjs data-dunia 1
```

Setelan ekosistemnya dicari dulu dengan `alat/setel.mjs` sampai kedua jenis bisa bertahan. Itu satu-satunya bagian yang diatur tangan.
