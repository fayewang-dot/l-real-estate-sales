@echo off
title L Real Estate Sales - 一键上线 GitHub + Railway
cd /d "%~dp0"
echo.
echo  本脚本会引导您:
echo    1) 注册 GitHub / Railway (需您本人邮箱)
echo    2) 推送代码到 GitHub
echo    3) 打开 Railway 从 GitHub 部署
echo.
echo  详细图文说明: SETUP-GITHUB-RAILWAY.zh-CN.md
echo.
pause
start "" "SETUP-GITHUB-RAILWAY.zh-CN.md"
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\push-to-github.ps1"
pause
