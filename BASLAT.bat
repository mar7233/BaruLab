@echo off
REM ============================================================
REM  BaruLab - API sunucusunu ve web sitesini birlikte baslatir.
REM ============================================================
cd /d "%~dp0"
title BaruLab - Arayuz

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Once Node.js LTS kurun: https://nodejs.org
  pause
  exit /b 1
)
if not exist "server\.env" (
  echo HATA: server\.env yok. README'deki kurulum adimlarina bakin.
  pause
  exit /b 1
)

echo Paketler kontrol ediliyor...
pushd server
call npm install --no-audit --no-fund --loglevel=error
echo Veritabani guncelleniyor ^(yeni tablolar varsa eklenir, veriler korunur^)...
call npm run db:migrate
if errorlevel 1 (
  popd
  echo HATA: Veritabanina baglanilamadi. PostgreSQL calisiyor mu? server\.env dogru mu?
  pause
  exit /b 1
)
popd
call npm install --no-audit --no-fund --loglevel=error

echo API sunucusu ayri pencerede baslatiliyor (e-posta baglantilari orada gorunur)...
start "BaruLab API" /D "%~dp0server" cmd /k npm run dev

echo Web sitesi baslatiliyor... Bu pencereyi KAPATMAYIN.
echo Adres: https://localhost:5173
call npm run dev -- --open
pause
