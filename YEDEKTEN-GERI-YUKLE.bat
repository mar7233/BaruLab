@echo off
REM ============================================================
REM  BaruLab - Sifreli yedekten veritabanini geri yukler.
REM  DIKKAT: Yedekten SONRAKI tum degisiklikler kaybolur.
REM  Yedek, alindigi andaki DATA_KEY ile acilir; VERITABANI-SIFIRLA
REM  calistirildiysa (anahtar degistiyse) eski yedekler acilamaz.
REM ============================================================
cd /d "%~dp0"
title BaruLab - Yedekten Geri Yukleme

if not exist "server\storage\backups" (
  echo Yedek klasoru yok: server\storage\backups
  pause
  exit /b 1
)
echo Mevcut yedekler (en yenisi en ustte):
dir /b /o-n "server\storage\backups\barulab-*.sql.gz.enc"
echo.
set "DOSYA="
set /p DOSYA=Dosya adi (bos birakirsaniz EN YENI yedek): 
echo.
echo UYARI: Veritabani silinip secilen yedekten yeniden olusturulacak.
set "ONAY="
set /p ONAY=Devam etmek icin EVET yazin: 
if /I not "%ONAY%"=="EVET" (
  echo Iptal edildi.
  pause
  exit /b 0
)

set "PSQL="
where psql >nul 2>nul && set "PSQL=psql"
if not defined PSQL (
  for /d %%D in ("C:\Program Files\PostgreSQL\*") do (
    if exist "%%~D\bin\psql.exe" set "PSQL=%%~D\bin\psql.exe"
  )
)
if not defined PSQL (
  echo HATA: psql bulunamadi.
  goto :hata
)

echo [1/2] Bos veritabani olusturuluyor ^("postgres" sifresi sorulacak^)...
"%PSQL%" -U postgres -h localhost -f "server\sql\reset-database.sql"
if errorlevel 1 goto :hata

echo [2/2] Yedek dogrulanip yukleniyor...
cd server
if defined DOSYA (
  call npm run restore -- "%DOSYA%"
) else (
  call npm run restore
)
if errorlevel 1 goto :hata

echo.
echo TAMAM. Veritabani yedekten geri yuklendi. BASLAT.bat ile siteyi acabilirsiniz.
pause
exit /b 0

:hata
echo.
echo Islem durduruldu. Yukaridaki hata mesajini kontrol edin.
pause
exit /b 1
