@echo off
title Quick push - fayewang-dot
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\push-fayewang.ps1"
pause
