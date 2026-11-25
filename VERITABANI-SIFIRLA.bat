@echo off
REM ============================================================
REM  BaruLab - Veritabanini SIFIRDAN kurar.
REM  Tum kullanicilar, oturumlar, talepler, yuklenen dosyalar ve
REM  guvenlik kayitlari SILINIR. Laboratuvarlar yeniden yuklenir.
REM  Sifreleme anahtarlari (DATA_KEY / HMAC_KEY) yenilenir.
REM ============================================================
cd /d "%~dp0"
title BaruLab - Veritabani Sifirlama

echo.
echo  UYARI: Tum kullanicilar, talepler ve guvenlik kayitlari KALICI olarak silinecek.
echo  Calisan API sunucusu varsa baglantisi kesilir.
echo  Sifreleme anahtari yenilenir: ESKI YEDEKLER artik ACILAMAZ.
echo.
set "ONAY="
set /p ONAY=Devam etmek icin EVET yazin: 
if /I not "%ONAY%"=="EVET" (
  echo Iptal edildi.
  pause
  exit /b 0
)

if not exist "server\.env" (
  echo HATA: server\.env bulunamadi. Once .env dosyasini olusturun ^(README^).
  goto :hata
)

REM --- psql'i bul ---
set "PSQL="
where psql >nul 2>nul && set "PSQL=psql"
if not defined PSQL (
  for /d %%D in ("C:\Program Files\PostgreSQL\*") do (
    if exist "%%~D\bin\psql.exe" set "PSQL=%%~D\bin\psql.exe"
  )
)
if not defined PSQL (
  echo HATA: psql bulunamadi. PostgreSQL kurulu mu?
  goto :hata
)

echo.
echo [1/5] Veritabani yeniden olusturuluyor...
echo       "postgres" kullanicisinin sifresi sorulacak ^(PostgreSQL kurulumunda belirlediginiz^).
"%PSQL%" -U postgres -h localhost -f "server\sql\reset-database.sql"
if errorlevel 1 goto :hata

cd server
if not exist node_modules (
  echo Paketler yukleniyor...
  call npm install
  if errorlevel 1 goto :hata
)

echo.
echo [2/5] Eski yuklenen dosyalar temizleniyor...
if exist "storage\uploads" rmdir /s /q "storage\uploads"

echo [3/5] Sifreleme anahtarlari yenileniyor...
call npx tsx src\scripts\rotate-keys.ts
if errorlevel 1 goto :hata

echo [4/5] Tablolar ve laboratuvarlar olusturuluyor...
call npm run db:migrate
if errorlevel 1 goto :hata
call npm run db:seed
if errorlevel 1 goto :hata

echo.
echo [5/5] Ilk sistem yoneticisi
set "ADMIN_MAIL="
set "ADMIN_AD="
set /p ADMIN_MAIL=Yonetici e-postasi (ad.soyad@bartin.edu.tr): 
set /p ADMIN_AD=Yonetici ad soyad: 
call npm run create-admin -- "%ADMIN_MAIL%" "%ADMIN_AD%"
if errorlevel 1 goto :hata

echo.
echo ============================================================
echo  TAMAM. Veritabani temiz ve hazir.
echo  1^) BASLAT.bat ile siteyi ve API'yi calistirin.
echo  2^) Yukaridaki baglantiyi acip yonetici sifresini belirleyin.
echo  3^) Ilk giriste telefonla 2FA kurun.
echo ============================================================
pause
exit /b 0

:hata
echo.
echo Islem durduruldu. Yukaridaki hata mesajini kontrol edin.
pause
exit /b 1
