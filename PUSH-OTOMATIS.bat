@echo off
setlocal
title PUSH OTOMATIS - Hitung Ceria
echo.
echo Skrip push otomatis lama ini dinonaktifkan demi keselamatan.
echo Versi sebelumnya menghapus direktori build, mengubah remote/branch,
echo dan melakukan push --force ke main.
echo Skrip ini tidak menghapus, mengubah, atau mengirim berkas apa pun.
echo.
echo Periksa status secara manual dengan:
echo   git status --short --branch
echo   git diff --check
echo.
echo Tinjau semua perubahan dan gunakan push biasa ke branch kerja.
echo Jangan menaruh token GitHub di URL atau perintah terminal.
echo.
pause
exit /b 1
