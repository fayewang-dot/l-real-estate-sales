@echo off
chcp 65001 >nul
title L Real Estate Sales - Deploy
cd /d "%~dp0"
echo.
echo  Push code to GitHub, then deploy on Railway.
echo  Guide: SETUP-GITHUB-RAILWAY.zh-CN.md
echo  Your repo: https://github.com/fayewang-dot/l-real-estate-sales
echo.
pause
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\push-to-github.ps1"
if errorlevel 1 (
  echo.
  echo  Script failed. Try quick push:
  echo    powershell -File scripts\push-fayewang.ps1
  echo.
)
pause
