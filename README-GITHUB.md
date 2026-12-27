# Personal 2D Cartoon Puppet Studio

Source code repository untuk aplikasi Puppet Studio berbasis React, TypeScript, Vite, Express, dan PixiJS.

## Menjalankan secara lokal (Windows)

1. Install Node.js versi LTS.
2. Clone/download repository ini.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env` bila ingin mengatur provider TTS atau Gemini.
5. Jalankan `npm run dev`.
6. Buka alamat lokal yang ditampilkan di terminal (umumnya `http://localhost:3000`).

## Konfigurasi API

`.env.example` hanya berisi contoh variabel. Isi `GEMINI_API_KEY` di file `.env` lokal jika fitur Gemini memerlukannya. Jangan pernah commit atau membagikan file `.env` yang berisi API key.

`TTS_PROVIDER=edge` menggunakan Edge TTS. Mengubah provider ke `gemini` hanya akan berfungsi jika implementasi Gemini TTS tersedia dan dikonfigurasi di server.

## Catatan paket GitHub

Paket source code ini tidak menyertakan `node_modules`, hasil build, folder duplikat `kartun-main`, file `.env`, dan file audio contoh berukuran besar. File audio contoh dapat ditambahkan kembali secara terpisah bila memang diperlukan.

## Status verifikasi

Source ini merupakan paket kode untuk GitHub. Build penuh belum diverifikasi dalam lingkungan pembuat paket ini.
