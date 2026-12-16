@echo off
setlocal
title PASANG DAN PUSH - Hitung Ceria
echo.
echo Skrip lama ini dinonaktifkan demi keselamatan.
echo Versi sebelumnya menghapus folder Desktop tetap, menghapus .git,
echo mengganti branch/remote, dan melakukan push --force ke main.
echo Skrip ini tidak menghapus, mengubah, atau mengirim berkas apa pun.
echo.
echo Periksa status secara manual dengan:
echo   git status --short --branch
echo   git diff --check
echo.
echo Jika ingin mengirim perubahan, tinjau diff dahulu lalu push ke branch kerja
necho yang sedang dipakai. Jangan gunakan --force atau menaruh token di URL.
echo.
pause
exit /b 1
