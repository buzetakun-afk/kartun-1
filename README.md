# Personal 2D Cartoon Puppet Studio — Tahap 5A

Ini adalah **proyek aplikasi lengkap**, bukan patch. Folder `src/` berisi seluruh kode aplikasi React, PixiJS, mesin animasi, editor cerita, audio, penyimpanan, dan ekspor video.

## Menjalankan di browser biasa (Windows)

1. Install **Node.js versi 22 atau lebih baru** dari https://nodejs.org/
2. Ekstrak ZIP ini ke folder biasa.
3. Buka folder hasil ekstrak.
4. Klik dua kali `JALANKAN-APLIKASI.bat`.
5. Tunggu sampai dependensi selesai dipasang dan Vite menampilkan alamat lokal.
6. Buka alamat yang muncul (biasanya http://localhost:3000) di Chrome atau Edge.

Untuk penggunaan pertama, komputer perlu internet saat `npm install` mengunduh paket. Setelah paket terpasang, aplikasi dapat dijalankan secara lokal dengan `npm run dev`. Browser mengakses server lokal di komputer sendiri.

## Menjalankan manual

```bash
npm install
npm run dev
```

Kemudian buka `http://localhost:3000`.

## Catatan penting

- Aplikasi **tidak wajib dijalankan melalui Google AI Studio**. Google AI Studio hanya salah satu tempat untuk mengedit/mengembangkan kode.
- Jangan membuka `index.html` dengan klik dua kali (`file://`). Aplikasi React/Vite perlu dijalankan melalui server lokal seperti langkah di atas.
- Fitur mikrofon memerlukan izin browser. `localhost` dianggap konteks aman oleh browser modern.
- Ekspor video bergantung pada dukungan MediaRecorder browser; Chrome/Edge terbaru disarankan.
- Data proyek disimpan di penyimpanan browser (IndexedDB). Ekspor cadangan JSON secara berkala.
- Tidak perlu memasukkan Gemini API key untuk menjalankan fitur studio yang tersedia pada versi ini. Integrasi TTS Gemini belum diaktifkan.
- ZIP ini tidak menyertakan `node_modules`; dependensi dipasang dengan `npm install`.

## Isi dan fitur versi ini

- Fondasi studio wayang/kartun 2D berbasis React, TypeScript, dan PixiJS.
- Pustaka karakter, impor PNG, rig/skeleton, panggung dan kontrol dalang.
- Ekspresi serta gerakan Tahap 4 dan parser naskah.
- Rekaman suara per dialog dan efek suara.
- Pilihan rasio panggung 9:16 dan 16:9 serta ekspor video.
- Storyboard Tahap 5A: pemisahan/penggabungan kelompok adegan dan durasi.
- Kolom subtitle opsional per dialog; **subtitle belum dirender ke hasil video pada Tahap 5A**.

## Status pengujian

Paket ini merupakan proyek sumber lengkap. Pemeriksaan arsip dan struktur file dilakukan. Build dan pengujian interaksi browser perlu dilakukan di komputer pengguna setelah `npm install`.
