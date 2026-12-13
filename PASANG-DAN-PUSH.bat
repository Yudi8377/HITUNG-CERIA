@echo off
rem ==============================================================
rem  PASANG-DAN-PUSH - Hitung Ceria
rem  Satu klik dua kali. Semua perintah dijalankan otomatis.
rem  Tidak perlu mengetik apa pun. Hasil ditulis ke hasil-push.txt
rem ==============================================================
setlocal enabledelayedexpansion
title PASANG DAN PUSH - Hitung Ceria
set "LOG=%~dp0hasil-push.txt"
set "ZIP=%USERPROFILE%\Downloads"
set "TUJUAN=%USERPROFILE%\Desktop\HC-V17-BARU"

echo. > "%LOG%"
echo Hitung Ceria - laporan otomatis >> "%LOG%"
echo Tanggal : %DATE% %TIME% >> "%LOG%"
echo. >> "%LOG%"

echo.
echo ==========================================================
echo   PASANG DAN PUSH - Hitung Ceria
echo ==========================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
  echo [X] Git belum terpasang. Unduh https://git-scm.com/download/win lalu jalankan lagi.
  echo [X] Git tidak ada >> "%LOG%"
  goto akhir
)

rem ---------- 1. siapkan folder baru ----------
echo [1] Menyiapkan folder bersih
if exist "%TUJUAN%" rmdir /s /q "%TUJUAN%"
mkdir "%TUJUAN%" 2>nul
if not exist "%TUJUAN%" (
  echo [X] Gagal membuat %TUJUAN%
  echo [X] gagal buat folder >> "%LOG%"
  goto akhir
)
echo     folder: %TUJUAN%

rem ---------- 2. cari zip yang diunduh ----------
echo [2] Mencari berkas zip di %ZIP%
set "JUMLAH=0"
for %%G in (kode cerita audio cetak) do (
  for /l %%N in (1,1,9) do (
    if exist "%ZIP%\%%G-%%N.zip" (
      set /a JUMLAH+=1
      pushd "%TUJUAN%"
      tar -xf "%ZIP%\%%G-%%N.zip" 2>>"%LOG%"
      popd
      echo     ekstrak %%G-%%N.zip
    )
  )
)
echo     total zip diekstrak: !JUMLAH!
set "CEKZIP=!JUMLAH!"
if !CEKZIP! LSS 17 (
  echo.
  echo [X] Hanya !JUMLAH! zip yang ditemukan, harus 17.
  echo     Unduh dulu SEMUA berkas ini ke folder Downloads:
  echo       kode-1..4, cerita-1..4, audio-1..4, cetak-1..5
  echo     Setelah itu jalankan berkas ini lagi.
  echo [X] zip ditemukan !JUMLAH! dari 17 >> "%LOG%"
  goto akhir
)

rem ---------- 3. hitung hasil ----------
echo [3] Memeriksa hasil
cd /d "%TUJUAN%"
set "TOTAL=0"
for /f %%c in ('dir /s /b /a-d 2^>nul ^| find /c /v ""') do set "TOTAL=%%c"
echo     total berkas: !TOTAL!
echo     total berkas: !TOTAL! >> "%LOG%"
if !TOTAL! LSS 1601 (
  echo.
  echo [X] Berkas minimal 1601, yang ada !TOTAL!.
  echo     Kemungkinan ada zip yang belum selesai diunduh. Unduh ulang yang gagal.
  echo [X] total !TOTAL! bukan 1601 >> "%LOG%"
  goto akhir
)
for %%F in ("app\audio\hijaiyah\huruf-00.mp3" "app\audio\kamus\ar\benda-apel.mp3" "app\hijaiyah.html" "app\sw.js" "app\flashcard.html") do (
  if not exist %%F (
    echo [X] berkas penting hilang: %%F
    echo [X] hilang %%F >> "%LOG%"
    goto akhir
  )
)
echo     semua berkas penting ada

rem ---------- 4. siapkan git ----------
echo [4] Menyiapkan git
if exist ".git" rmdir /s /q ".git"
git init -q
git config core.autocrlf false
git config core.filemode false
git config http.postBuffer 524288000
git config http.version HTTP/1.1
git config core.compression 0
git add -A

set "IDX=0" & for /f %%c in ('git ls-files ^| find /c /v ""') do set "IDX=%%c"
set "GAL=0" & for /f %%c in ('git ls-files "assets/*.jpg" ^| find /c /v ""') do set "GAL=%%c"
set "NAR=0" & for /f %%c in ('git ls-files "app/audio/cerita/*.mp3" ^| find /c /v ""') do set "NAR=%%c"
set "HAL=0" & for /f %%c in ('git ls-files "app/cerita/halaman/*.jpg" ^| find /c /v ""') do set "HAL=%%c"
set "CET=0" & for /f %%c in ('git ls-files "app/print/**" ^| find /c /v ""') do set "CET=%%c"
set "HIJ=0" & for /f %%c in ('git ls-files "app/audio/hijaiyah/*.mp3" ^| find /c /v ""') do set "HIJ=%%c"
set "KAR=0" & for /f %%c in ('git ls-files "app/audio/kamus/ar/*.mp3" ^| find /c /v ""') do set "KAR=%%c"

echo     isi repo : total !IDX! / galeri !GAL! / narasi !NAR! / ilustrasi !HAL! / cetak !CET! / hijaiyah !HIJ! / kamusArab !KAR!
echo     isi repo : total !IDX! galeri !GAL! narasi !NAR! ilustrasi !HAL! cetak !CET! hijaiyah !HIJ! kamusArab !KAR! >> "%LOG%"

set "SALAH=0"
if !IDX! LSS 1601   ( echo     X total minimal 1601 & set "SALAH=1" )
if not "!GAL!"=="10"   ( echo     X galeri harus 10 & set "SALAH=1" )
if not "!NAR!"=="222"  ( echo     X narasi harus 222 & set "SALAH=1" )
if not "!HAL!"=="205"  ( echo     X ilustrasi harus 205 & set "SALAH=1" )
if not "!CET!"=="147"  ( echo     X cetak harus 147 & set "SALAH=1" )
if not "!HIJ!"=="56"   ( echo     X hijaiyah harus 56 & set "SALAH=1" )
if not "!KAR!"=="53"   ( echo     X kamus Arab harus 53 & set "SALAH=1" )
if "!SALAH!"=="1" (
  echo [X] Angka tidak cocok - push DIBATALKAN. >> "%LOG%"
  goto akhir
)
echo     semua angka cocok

rem ---------- 5. commit + push ----------
echo [5] Commit dan push
git commit -q -m "Hitung Ceria v17.5 - suara Arab akurat (hijaiyah + kamus dua bahasa), repo bersih, cache v39"
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin https://github.com/Yudi8377/HITUNG-CERIA.git
echo.
echo     Kalau muncul jendela Login:
echo       Username = Yudi8377
echo       Password = Personal Access Token (bukan password GitHub)
echo.
git push -u origin main --force 2>&1 | tee -a "%LOG%"
if errorlevel 1 (
  echo.
  echo [X] PUSH GAGAL - lihat alasannya di atas dan di hasil-push.txt
  echo [X] push gagal >> "%LOG%"
  goto akhir
)
echo.
echo     PUSH BERHASIL.
echo     PUSH BERHASIL >> "%LOG%"
git log --oneline -1
git log --oneline -1 >> "%LOG%"

rem ---------- 6. info lanjut ----------
echo.
echo ==========================================================
echo  SELESAI. Langkah berikutnya:
echo   1. Tunggu 1-2 menit.
echo   2. Buka https://github.com/Yudi8377/HITUNG-CERIA/actions
echo      harus ada tanda HIJAU (Deploy ke GitHub Pages).
echo   3. Buka situs lalu Ctrl+Shift+R:
echo      https://yudi8377.github.io/HITUNG-CERIA/app/hijaiyah.html
echo      https://yudi8377.github.io/HITUNG-CERIA/app/flashcard.html
echo ==========================================================

:akhir
echo.
echo Laporan lengkap ada di: %LOG%
echo.
pause
