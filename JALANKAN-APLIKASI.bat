@echo off
title Personal 2D Cartoon Puppet Studio
cd /d "%~dp0"
echo ===============================================
echo  PERSONAL 2D CARTOON PUPPET STUDIO - NATURAL VOICE & ACTING UPDATE
echo ===============================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum ditemukan. Install Node.js 22 LTS atau lebih baru dari https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules (
  echo Memasang dependensi pertama kali...
  call npm install
  if errorlevel 1 (
    echo Gagal memasang dependensi. Periksa koneksi internet dan coba lagi.
    pause
    exit /b 1
  )
)
echo.
echo Mode suara bawaan: Edge TTS, tempo percakapan santai.
echo Untuk Gemini TTS, isi GEMINI_API_KEY dan ubah TTS_PROVIDER=gemini di .env.
echo Menjalankan aplikasi. Biarkan jendela ini tetap terbuka.
echo Buka http://localhost:3000 di Chrome atau Edge.
echo.
call npm run dev
pause
