@echo off
title 打开 GitHub 与 Railway 注册页
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\open-signup-pages.ps1"
echo.
echo 请在浏览器完成注册后，再运行: 一键上线.bat
pause
