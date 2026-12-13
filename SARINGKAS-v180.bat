@echo off
rem ==============================================================
rem  SARINGKAS-v180.bat  -  Hitung Ceria
rem  Memperbarui folder kerja Bapak jadi versi terbaru:
rem    + Belajar Huruf A-Z: ejaan Indonesia + kosakata 11 bahasa (858 klip)
rem    + Peraga 3D bisa disentuh & beranimasi + tombol level berikutnya
rem    + v18.4: ejaan 11 bahasa diaudit ulang (kata selalu diawali hurufnya,
rem      gambar/emoji ikut kata bahasa itu, kuis susun kata per bahasa)
rem    + v18.4: Belajar Hijaiyah - gambar contoh & transliterasi 28 huruf diperbaiki
rem    + v18.4: Kosakata Arab - tema Alam & Lain kini terisi 18 kata
rem    + Pembaruan otomatis: tidak perlu Ctrl+Shift+R lagi
rem  TIDAK perlu mengunduh ulang 17 zip.
rem  Syarat: git sudah terpasang + internet.
rem ==============================================================
setlocal enabledelayedexpansion
title SARINGKAS v18.4 - Hitung Ceria
set "LOG=%~dp0hasil-push.txt"
set "PATCH=%~dp0patch-v176.zip"
set "TUJUAN=%USERPROFILE%\Desktop\HC-V17-BARU"

echo. > "%LOG%"
echo Hitung Ceria - saringkas v18.4 >> "%LOG%"
echo Tanggal : %DATE% %TIME% >> "%LOG%"
echo.

echo ==========================================================
echo   SARINGKAS v18.0 - Hitung Ceria
echo ==========================================================
echo.

rem ---------- 0. git ----------
where git >nul 2>&1
if errorlevel 1 (
  echo [X] Git belum terpasang. Unduh: https://git-scm.com/download/win
  echo [X] git tidak ada >> "%LOG%"
  goto akhir
)

rem ---------- 1. patch ada? ----------
if not exist "%PATCH%" (
  echo [X] Berkas patch-v176.zip harus ada di folder yang sama dengan skrip ini.
  echo     Sekarang di: %~dp0
  echo [X] patch tidak ditemukan >> "%LOG%"
  goto akhir
)

rem ---------- 2. siapkan folder kerja ----------
echo [1] Menyiapkan folder kerja
if exist "%TUJUAN%" rmdir /s /q "%TUJUAN%"
echo     mengambil isi repo dari GitHub (butuh internet, 1-3 menit)...
git clone -q https://github.com/Yudi8377/HITUNG-CERIA.git "%TUJUAN%" 2>>"%LOG%"
if not exist "%TUJUAN%\app\sw.js" (
  echo [X] Gagal mengambil repo. Periksa internet, lalu jalankan lagi.
  echo [X] clone gagal >> "%LOG%"
  goto akhir
)
cd /d "%TUJUAN%"
echo     isi repo awal:
git ls-files | find /c /v ""

rem ---------- 3. pasang patch ----------
echo [2] Memasang pembaruan (patch)
tar -xf "%PATCH%" -C "%TUJUAN%" 2>>"%LOG%"
if not exist "%TUJUAN%\app\huruf.html" (
  echo [X] Patch gagal dipasang.
  echo [X] patch gagal >> "%LOG%"
  goto akhir
)
del /q /s *.cjs 2>nul
del /q "00-BACA-DULU.md" "CATATAN-V17.5.md" 2>nul
del /q "app\audio\hijaiyah\huruf-28.mp3" "app\audio\hijaiyah\kata-28.mp3" 2>nul
rmdir /s /q "android\app\src\main\assets\public" 2>nul
rmdir /s /q "android\app\src\main\res\res" 2>nul
echo     patch terpasang

rem ---------- 4. periksa ----------
echo [3] Memeriksa hasil
git add -A
set "IDX=0" & for /f %%c in ('git ls-files ^| find /c /v ""') do set "IDX=%%c"
set "NAR=0" & for /f %%c in ('git ls-files "app/audio/cerita/*.mp3" ^| find /c /v ""') do set "NAR=%%c"
set "HAL=0" & for /f %%c in ('git ls-files "app/cerita/halaman/*.jpg" ^| find /c /v ""') do set "HAL=%%c"
set "HIJ=0" & for /f %%c in ('git ls-files "app/audio/hijaiyah/*.mp3" ^| find /c /v ""') do set "HIJ=%%c"
set "KAR=0" & for /f %%c in ('git ls-files "app/audio/kamus/ar/*.mp3" ^| find /c /v ""') do set "KAR=%%c"
set "KOS=0" & for /f %%c in ('git ls-files "app/audio/kosakata/*.mp3" ^| find /c /v ""') do set "KOS=%%c"
set "ABC=0" & for /f %%c in ('git ls-files "app/audio/abc/*.mp3" ^| find /c /v ""') do set "ABC=%%c"
set "KAT=0" & for /f %%c in ('git ls-files "app/audio/kata/*.mp3" ^| find /c /v ""') do set "KAT=%%c"

echo     total !IDX! / narasi !NAR! / ilustrasi !HAL! / hijaiyah !HIJ! / kamusArab !KAR! / kosakata !KOS! / hurufABC !ABC! / kataKuis !KAT!
echo     total !IDX! narasi !NAR! ilustrasi !HAL! hijaiyah !HIJ! kamusArab !KAR! kosakata !KOS! >> "%LOG%"

set "SALAH=0"
if !NAR! LSS 222 ( echo     X narasi kurang & set "SALAH=1" )
if !HAL! LSS 205 ( echo     X ilustrasi kurang & set "SALAH=1" )
if not "!HIJ!"=="56" ( echo     X hijaiyah harus 56 & set "SALAH=1" )
if not "!KAR!"=="53" ( echo     X kamus Arab harus 53 & set "SALAH=1" )
if not "!KOS!"=="127" ( echo     X kosakata harus 127 & set "SALAH=1" )
if not "!ABC!"=="78" ( echo     X huruf ABC harus 78 & set "SALAH=1" )
if not "!KAT!"=="110" ( echo     X kata kuis harus 110 & set "SALAH=1" )
if not exist "app\js\kosakata-arab.js" ( echo     X data kosakata tidak ada & set "SALAH=1" )
if not exist "app\js\huruf-abc.js" ( echo     X data huruf tidak ada & set "SALAH=1" )
if "!SALAH!"=="1" (
  echo [X] Angka tidak cocok - push dibatalkan. >> "%LOG%"
  goto akhir
)
echo     angka cocok

rem ---------- 5. push ----------
echo [4] Commit dan push
git commit -q -m "Hitung Ceria v18.3 - Belajar Huruf A-Z: ejaan Indonesia + kosakata 11 bahasa, kode selalu versi baru"
git branch -M main
git remote set-url origin https://github.com/Yudi8377/HITUNG-CERIA.git 2>nul
git push -u origin main --force 2>&1 | tee -a "%LOG%"
if errorlevel 1 (
  echo.
  echo [X] PUSH GAGAL - lihat pesan di atas dan di hasil-push.txt
  echo [X] push gagal >> "%LOG%"
  goto akhir
)
echo.
echo     PUSH BERHASIL
echo     PUSH BERHASIL >> "%LOG%"
git log --oneline -1
git log --oneline -1 >> "%LOG%"

echo.
echo ==========================================================
echo  SELESAI. Tunggu 1-2 menit lalu:
echo   1. https://github.com/Yudi8377/HITUNG-CERIA/actions   (harus HIJAU)
echo   2. https://yudi8377.github.io/HITUNG-CERIA/app/index.html
echo      - halaman memuat versi baru SENDIRI (tidak perlu Ctrl+Shift+R)
echo      - Belajar Huruf A-Z: ejaan (a, be, ce, de...) + 11 bahasa
echo      - menu: Kosakata Arab (127 kata)
echo      - peraga 3D bisa disentuh (melompat & bersuara)
echo   3. Supabase: SQL Editor - tempel supabase\PASANG-SUPABASE.sql - Run
echo ==========================================================

:akhir
echo.
echo Laporan: %LOG%
pause
