@echo off
REM ============================================================
REM  BaruLab - starts ONLY the website frontend.
REM  No database or API server is needed to look at the pages
REM  (logging in and sending requests need the API server).
REM ============================================================
cd /d "%~dp0"
title BaruLab - Arayuz

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Resmi paket yoneticisiyle kuruluyor...
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  echo.
  echo Node.js kuruldu. Bu pencereyi kapatip dosyaya TEKRAR cift tiklayin.
  pause
  exit /b
)

if not exist node_modules (
  echo Ilk calistirma: paketler yukleniyor, birkac dakika surebilir...
  call npm install
)

if not exist public\media (
  echo Fotograf ve videolar bilgisayara indiriliyor - bir kez...
  call npm run media:download
)

echo.
echo BaruLab baslatiliyor... Bu pencereyi KAPATMAYIN.
echo Tarayici acilmazsa: http://localhost:5173
call npm run dev -- --open
pause
