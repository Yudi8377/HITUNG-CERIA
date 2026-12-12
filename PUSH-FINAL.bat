@echo off
setlocal enabledelayedexpansion
title PUSH FINAL - Hitung Ceria v17.2

echo ==========================================================
echo   PUSH FINAL - Hitung Ceria v17.2
echo   (memeriksa ISI repo, bukan cuma berkas yang baru berubah)
echo ==========================================================
echo.

if not exist "app\sw.js" (
  echo GAGAL: app\sw.js tidak ada di %CD%
  goto akhir
)

echo [1] Berkas di folder (di luar riwayat .git)
set "TOTAL=0"
for /f %%c in ('dir /s /b /a-d 2^>nul ^| find /v "\.git\" ^| find /c /v ""') do set "TOTAL=%%c"
echo     total berkas kerja .... !TOTAL!
if exist ".git" (
  set "GITN=0"
  for /f %%c in ('dir /s /b /a-d ".git" 2^>nul ^| find /c /v ""') do set "GITN=%%c"
  echo     isi folder .git ....... !GITN!  ^(riwayat dari push sebelumnya - normal^)
)
echo.

echo [2] Menyiapkan git (tanpa menghapus riwayat lama)
if not exist ".git" ( git init >nul )
git add -A

echo [3] ISI REPO YANG AKAN DIUNGGAH  (angka wajib)
set "IDX=0"
for /f %%c in ('git ls-files ^| find /c /v ""') do set "IDX=%%c"
set "GAL=0"
for /f %%c in ('git ls-files "assets/*.jpg" ^| find /c /v ""') do set "GAL=%%c"
set "NAR=0"
for /f %%c in ('git ls-files "app/audio/cerita/*.mp3" ^| find /c /v ""') do set "NAR=%%c"
set "HAL=0"
for /f %%c in ('git ls-files "app/cerita/halaman/*.jpg" ^| find /c /v ""') do set "HAL=%%c"
set "CET=0"
for /f %%c in ('git ls-files "app/print/*" ^| find /c /v ""') do set "CET=%%c"
set "SW=0"
for /f %%c in ('git ls-files "app/sw.js" ^| find /c /v ""') do set "SW=%%c"
set "STORY=0"
for /f %%c in ('git ls-files "app/story.html" ^| find /c /v ""') do set "STORY=%%c"
set "WFLOW=0"
for /f %%c in ('git ls-files ".github/workflows/deploy-pages.yml" ^| find /c /v ""') do set "WFLOW=%%c"
set "LAND=0"
for /f %%c in ('git ls-files "landing.html" ^| find /c /v ""') do set "LAND=%%c"

echo     total berkas di repo ... !IDX!
echo     assets/*.jpg ........... !GAL!   ^(harus 10^)
echo     app/audio/cerita/*.mp3 . !NAR!   ^(harus 222^)
echo     app/cerita/halaman/*.jpg !HAL!   ^(harus 205^)
echo     app/print/* ............ !CET!   ^(harus 147^)
echo     app/sw.js .............. !SW!
echo     app/story.html ......... !STORY!
echo     deploy-pages.yml ....... !WFLOW!
echo     landing.html ........... !LAND!
echo.

set "SALAH=0"
if not "!GAL!"=="10"     ( echo     X assets/*.jpg harus 10, ada !GAL! & set "SALAH=1" )
if not "!NAR!"=="222"    ( echo     X narasi harus 222, ada !NAR! & set "SALAH=1" )
if not "!HAL!"=="205"    ( echo     X ilustrasi harus 205, ada !HAL! & set "SALAH=1" )
if not "!CET!"=="147"    ( echo     X aset cetak harus 147, ada !CET! & set "SALAH=1" )
if not "!SW!"=="1"       ( echo     X app/sw.js tidak masuk repo & set "SALAH=1" )
if not "!STORY!"=="1"    ( echo     X app/story.html tidak masuk repo & set "SALAH=1" )
if not "!WFLOW!"=="1"    ( echo     X deploy-pages.yml tidak masuk repo & set "SALAH=1" )
if not "!LAND!"=="1"     ( echo     X landing.html tidak masuk repo & set "SALAH=1" )
if "!SALAH!"=="1" (
  echo.
  echo     BERHENTI: ada angka yang tidak sesuai di atas. Belum di-push.
  goto akhir
)
echo     SEMUA ANGKA COCOK.
echo.

echo [4] Commit
git commit -m "Hitung Ceria v17.2 - narator pendongeng, landing fix, cache v37"
echo.

echo [5] Push
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin https://github.com/Yudi8377/HITUNG-CERIA.git
echo     Login: Username Yudi8377 ^| Password = Personal Access Token
echo.
git push -u origin main --force
echo.

echo [6] Verifikasi
git log --oneline -1
echo.
echo     Setelah 1-2 menit, buka dan tekan Ctrl+Shift+R:
echo       https://yudi8377.github.io/HITUNG-CERIA/
echo       https://yudi8377.github.io/HITUNG-CERIA/landing.html
echo       https://yudi8377.github.io/HITUNG-CERIA/app/index.html

:akhir
echo.
pause