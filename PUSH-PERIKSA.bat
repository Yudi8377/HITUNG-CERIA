@echo off
setlocal enabledelayedexpansion
title Push Hitung Ceria v17.2 dengan pemeriksaan isi commit

echo ==========================================================
echo   PUSH DENGAN PEMERIKSAAN - Hitung Ceria v17.2
echo ==========================================================
echo.

if not exist "app\sw.js" (
  echo GAGAL: app\sw.js tidak ada di %CD%
  echo Jalankan skrip ini di dalam folder HC-V17.
  goto akhir
)
if not exist "landing.html" (
  echo GAGAL: landing.html tidak ada di %CD%
  goto akhir
)

echo [1] Isi folder (angka seharusnya)
set "TOTAL=0"
for /f %%c in ('dir /s /b /a-d 2^>nul ^| find /c /v ""') do set "TOTAL=%%c"
set "HAL=0"
for /f %%c in ('dir /b app\cerita\halaman\*.jpg 2^>nul ^| find /c /v ""') do set "HAL=%%c"
set "NAR=0"
for /f %%c in ('dir /b app\audio\cerita\*.mp3 2^>nul ^| find /c /v ""') do set "NAR=%%c"
set "KAM=0"
for /f %%c in ('dir /b /s app\audio\kamus\*.mp3 2^>nul ^| find /c /v ""') do set "KAM=%%c"
set "CET=0"
for /f %%c in ('dir /s /b /a-d app\print 2^>nul ^| find /c /v ""') do set "CET=%%c"
echo     total berkas ....... !TOTAL!    ^(1519 = paket murni; lebih besar karena ada .bat tambahan^)
echo     ilustrasi cerita ... !HAL!      ^(205^)
echo     narasi mp3 cerita .. !NAR!      ^(222^)
echo     kamus mp3 .......... !KAM!      ^(583^)
echo     aset cetak ......... !CET!      ^(147^)
echo.
echo     --- versi berkas kunci ---
findstr /C:"VERSI" app\sw.js
findstr /C:"SATU NARATOR SAJA" app\story.html >nul && echo     narator baru ....... OK || echo     narator baru ....... MASIH LAMA
findstr /C:"_site/landing.html" .github\workflows\deploy-pages.yml >nul && echo     workflow deploy .... OK || echo     workflow deploy ..... MASIH LAMA
if exist "assets\map.jpg" ( echo     foto galeri ........ ada 10 ) else ( echo     foto galeri ........ TIDAK ADA )
echo.

echo [2] Buang cadangan berkas .bat agar tidak ikut ter-commit
if exist "GESER-APP-APP.bat" del /q "GESER-APP-APP.bat"
if exist "CEK-DUPLIKAT.bat" del /q "CEK-DUPLIKAT.bat"
if exist "RAPIKAN-FOLDER-HC-V17.bat" del /q "RAPIKAN-FOLDER-HC-V17.bat"
echo     selesai.
echo.

echo [3] Menyiapkan repo dan MENGHITUNG isi commit...
if not exist ".git" ( git init >nul )
git add -A
set "STAGED=0"
for /f %%c in ('git diff --cached --name-only ^| find /c /v ""') do set "STAGED=%%c"
set "SW=0"
for /f %%c in ('git diff --cached --name-only ^| findstr /C:"app/sw.js" ^| find /c /v ""') do set "SW=%%c"
set "STORY=0"
for /f %%c in ('git diff --cached --name-only ^| findstr /C:"app/story.html" ^| find /c /v ""') do set "STORY=%%c"
set "WFLOW=0"
for /f %%c in ('git diff --cached --name-only ^| findstr /C:"deploy-pages.yml" ^| find /c /v ""') do set "WFLOW=%%c"
set "GAL=0"
for /f %%c in ('git diff --cached --name-only ^| findstr /C:"assets/" ^| find /c /v ""') do set "GAL=%%c"
set "MP3=0"
for /f %%c in ('git diff --cached --name-only ^| findstr /C:"app/audio/cerita/" ^| find /c /v ""') do set "MP3=%%c"
echo     berkas siap di-commit .... !STAGED!
echo     app/sw.js ................ !SW!
echo     app/story.html ........... !STORY!
echo     deploy-pages.yml ......... !WFLOW!
echo     assets/*.jpg ............. !GAL!   ^(harus 10^)
echo     app/audio/cerita/*.mp3 ... !MP3!   ^(harus 222^)
echo.
if not "!GAL!"=="10" (
  echo     BERHENTI: foto galeri tidak ikut ter-commit. Cek .gitignore.
  goto akhir
)
if not "!MP3!"=="222" (
  echo     BERHENTI: narasi cerita tidak lengkap di commit.
  goto akhir
)
if not "!SW!"=="1" (
  echo     BERHENTI: app/sw.js tidak ikut ter-commit.
  goto akhir
)
echo     Semua berkas penting SUDAH masuk. Lanjut commit.
echo.

echo [4] Commit dan push
git commit -m "Hitung Ceria v17.2 - narator pendongeng, landing fix, cache v37"
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin https://github.com/Yudi8377/HITUNG-CERIA.git
echo.
echo     Login: Username Yudi8377 ^| Password = Personal Access Token
echo.
git push -u origin main --force
echo.
echo     Setelah berhasil, tunggu 1-2 menit lalu buka:
echo       https://yudi8377.github.io/HITUNG-CERIA/
echo       https://yudi8377.github.io/HITUNG-CERIA/landing.html
echo     Tekan Ctrl+Shift+R sekali.

:akhir
echo.
pause
