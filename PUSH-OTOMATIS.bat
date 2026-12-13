rem 
rem PUSH OTOMATIS - Hitung Ceria
rem Klik dua kali berkas ini. Tidak perlu mengetik apa pun.
rem (Kalau Windows bertanya "Login" -> username: Yudi8377,
rem password: Personal Access Token GitHub Anda)
rem 
@echo off
setlocal enabledelayedexpansion
title PUSH OTOMATIS - Hitung Ceria
cd /d "%~dp0"

set "LOG=%~dp0hasil-push.txt"
echo Hitung Ceria - hasil push > "%LOG%"
echo Tanggal: %DATE% %TIME% >> "%LOG%"
echo Folder : %CD% >> "%LOG%"
echo. >> "%LOG%"

echo.
echo ==========================================================
echo   PUSH OTOMATIS - Hitung Ceria
echo   Folder: %CD%
echo ==========================================================
echo.

rem ---------- 0. git tersedia? ----------
where git >nul 2>&1
if errorlevel 1 (
  echo [X] Git belum terpasang.
  echo     Unduh: https://git-scm.com/download/win  lalu pasang, kemudian jalankan lagi.
  echo [X] Git belum terpasang >> "%LOG%"
  goto akhir
)

rem ---------- 1. kita harus berada di folder yang punya app\sw.js ----------
if not exist "app\sw.js" (
  if exist "HC-V17\app\sw.js" ( cd /d "HC-V17" )
)
if not exist "app\sw.js" (
  echo [X] Tidak menemukan app\sw.js di folder ini.
  echo     Ekstrak dulu 17 zip paket v17.4 ke folder ini, lalu jalankan lagi.
  echo [X] app\sw.js tidak ditemukan >> "%LOG%"
  goto akhir
)

echo [1] Berkas kerja
set "TOTAL=0"
for /f %%c in ('dir /s /b /a-d 2^>nul ^| find /v "\.git\" ^| find /c /v ""') do set "TOTAL=%%c"
echo     total berkas kerja: !TOTAL!
echo [1] total berkas kerja: !TOTAL! >> "%LOG%"

rem ---------- 2. buang sampah build/sistem yang bikin push gagal ----------
echo [2] Membersihkan berkas sampah
if exist ".git" (
  echo     .git sudah ada - riwayat dipertahankan
) else (
  echo     menyiapkan git baru
  git init -q
)
git config core.autocrlf false
git config core.filemode false
git config http.postBuffer 524288000
git config http.version HTTP/1.1
git config core.compression 0

for %%D in (node_modules .gradle android\.gradle android\app\build android\build www deploy) do (
  if exist "%%D" ( rmdir /s /q "%%D" 2>nul & echo     hapus %%D )
)
del /q *.log 2>nul

rem ---------- 3. pemeriksaan isi (angka wajib) ----------
echo [3] Memeriksa isi repo
git add -A

set "IDX=0" & for /f %%c in ('git ls-files ^| find /c /v ""') do set "IDX=%%c"
set "GAL=0" & for /f %%c in ('git ls-files "assets/*.jpg" ^| find /c /v ""') do set "GAL=%%c"
set "NAR=0" & for /f %%c in ('git ls-files "app/audio/cerita/*.mp3" ^| find /c /v ""') do set "NAR=%%c"
set "HAL=0" & for /f %%c in ('git ls-files "app/cerita/halaman/*.jpg" ^| find /c /v ""') do set "HAL=%%c"
set "CET=0" & for /f %%c in ('git ls-files "app/print/**" ^| find /c /v ""') do set "CET=%%c"
set "HIJ=0" & for /f %%c in ('git ls-files "app/audio/hijaiyah/*.mp3" ^| find /c /v ""') do set "HIJ=%%c"
set "KAR=0" & for /f %%c in ('git ls-files "app/audio/kamus/ar/*.mp3" ^| find /c /v ""') do set "KAR=%%c"
set "SW=0"  & for /f %%c in ('git ls-files "app/sw.js" ^| find /c /v ""') do set "SW=%%c"
set "LAND=0" & for /f %%c in ('git ls-files "landing.html" ^| find /c /v ""') do set "LAND=%%c"
set "WFLOW=0" & for /f %%c in ('git ls-files ".github/workflows/deploy-pages.yml" ^| find /c /v ""') do set "WFLOW=%%c"

echo     berkas di repo ......... !IDX!  (minimal 1601)
echo     assets/*.jpg ........... !GAL!  (10)
echo     narasi cerita .......... !NAR!  (222)
echo     ilustrasi halaman ...... !HAL!  (205)
echo     aset cetak ............. !CET!  (147)
echo     audio hijaiyah ......... !HIJ!  (56)
echo     kamus Arab ............. !KAR!  (53)
echo     sw.js / landing / wflow  !SW! / !LAND! / !WFLOW!
echo     berkas di repo ......... !IDX!  (minimal 1601) >> "%LOG%"
echo     narasi !NAR! ilustrasi !HAL! cetak !CET! hijaiyah !HIJ! kamusArab !KAR! >> "%LOG%"

set "SALAH=0"
if not "!GAL!"=="10"  ( echo     X assets/*.jpg harus 10, ada !GAL! & set "SALAH=1" )
if not "!NAR!"=="222" ( echo     X narasi harus 222, ada !NAR! & set "SALAH=1" )
if not "!HAL!"=="205" ( echo     X ilustrasi harus 205, ada !HAL! & set "SALAH=1" )
if not "!CET!"=="147" ( echo     X aset cetak harus 147, ada !CET! & set "SALAH=1" )
if not "!HIJ!"=="56"  ( echo     X audio hijaiyah harus 56, ada !HIJ! & set "SALAH=1" )
if not "!KAR!"=="53"  ( echo     X kamus Arab harus 53, ada !KAR! & set "SALAH=1" )
if not "!SW!"=="1"    ( echo     X app/sw.js tidak masuk repo & set "SALAH=1" )
if not "!LAND!"=="1"  ( echo     X landing.html tidak masuk repo & set "SALAH=1" )
if not "!WFLOW!"=="1" ( echo     X deploy-pages.yml tidak masuk repo & set "SALAH=1" )
if !IDX! LSS 1601     ( echo     X total berkas minimal 1601, ada !IDX! & set "SALAH=1" )

if "!SALAH!"=="1" (
  echo.
  echo     BERHENTI: ada angka yang tidak sesuai. Belum di-push.
  echo     Berkas yang kurang: ekstrak ulang zip yang belum masuk.
  echo BERHENTI - angka tidak sesuai >> "%LOG%"
  goto akhir
)
echo     SEMUA ANGKA COCOK.
echo.

rem ---------- 4. commit ----------
echo [4] Commit
git commit -q -m "Hitung Ceria v17.4 - suara Arab akurat (hijaiyah + kamus dua bahasa), gambar objek cocok, cache v39"
git log --oneline -1
echo [4] >> "%LOG%"
git log --oneline -1 >> "%LOG%"

rem ---------- 5. push ----------
echo [5] Push ke GitHub
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin https://github.com/Yudi8377/HITUNG-CERIA.git
echo     Kalau muncul jendela Login: user = Yudi8377, password = Personal Access Token.
git push -u origin main --force 2>&1 | tee -a "%LOG%"
if errorlevel 1 (
  echo.
  echo [X] Push GAGAL. Kemungkinan penyebab:
  echo     1. Token salah/kadaluarsa  -> buat token baru: github.com/settings/tokens  (centang repo)
  echo     2. Tidak ada internet
  echo     Lihat berkas hasil-push.txt di folder ini.
  echo [X] push gagal >> "%LOG%"
  goto akhir
)

rem ---------- 6. verifikasi ----------
echo.
echo [6] Verifikasi
git log --oneline -1
echo.
echo     SELESAI. Tunggu 1-2 menit, lalu buka dan tekan Ctrl+Shift+R:
echo       https://yudi8377.github.io/HITUNG-CERIA/
echo       https://yudi8377.github.io/HITUNG-CERIA/app/index.html
echo     Cek versi cache di: https://raw.githubusercontent.com/Yudi8377/HITUNG-CERIA/main/app/sw.js  (harus v39)
echo SELESAI - push berhasil >> "%LOG%"

:akhir
echo.
echo Hasil lengkap tersimpan di: %LOG%
echo.
pause
