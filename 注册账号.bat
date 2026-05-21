@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\open-signup-pages.ps1"
echo Opened signup pages in browser.
pause
