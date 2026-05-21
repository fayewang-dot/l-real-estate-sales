@echo off
title L Real Estate Sales
cd /d "%~dp0"
echo.
echo  L Real Estate Sales - 本地开发服务器
echo  ====================================
echo.
if not exist "node_modules\" (
  echo 正在安装依赖，请稍候...
  call npm install
)
if not exist ".env.local" copy ".env.example" ".env.local" >nul
node scripts\import-sales-seed.mjs
node scripts\seed-demo.mjs
echo.
echo  Agent Portal: http://localhost:3000/portal/login
echo  默认密码见 .env.local 中的 PORTAL_PASSWORD
echo.
echo  按 Ctrl+C 可停止服务器
echo.
start http://localhost:3000/portal/login
npm run dev
