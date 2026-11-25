@echo off
REM ============================================================
REM  BaruLab - Her gun saat 18:00'de otomatik yedek alacak bir
REM  Windows Gorev Zamanlayicisi gorevi olusturur.
REM  Kaldirmak icin:  schtasks /Delete /TN "BaruLab Gunluk Yedek" /F
REM ============================================================
cd /d "%~dp0"
schtasks /Create /F /SC DAILY /ST 18:00 /TN "BaruLab Gunluk Yedek" /TR "\"%~dp0YEDEK-AL.bat\" otomatik"
if errorlevel 1 (
  echo Gorev olusturulamadi.
) else (
  echo.
  echo Tamam: her gun 18:00'de yedek alinacak ^(bilgisayar acik olmali^).
  echo Sonuclar: server\storage\backups\yedek.log
)
pause
