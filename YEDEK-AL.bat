@echo off
REM ============================================================
REM  BaruLab - Sifreli veritabani yedegi alir.
REM  Yedekler: server\storage\backups  (son 14 yedek saklanir)
REM  "YEDEK-AL.bat otomatik" = zamanlanmis gorev (pencere beklemez)
REM ============================================================
cd /d "%~dp0server"
if not exist ".env" (
  echo HATA: server\.env bulunamadi.
  if /I not "%~1"=="otomatik" pause
  exit /b 1
)
if not exist node_modules call npm install

if /I "%~1"=="otomatik" (
  if not exist "storage\backups" mkdir "storage\backups"
  echo ===== %date% %time% >> "storage\backups\yedek.log"
  call npm run backup >> "storage\backups\yedek.log" 2>&1
  exit /b %errorlevel%
)

title BaruLab - Yedek
call npm run backup
if errorlevel 1 (
  echo.
  echo Yedek ALINAMADI. Yukaridaki hatayi kontrol edin.
) else (
  echo.
  echo Yedek dosyalari: %cd%\storage\backups
)
pause
