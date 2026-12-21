@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 22+ first. & pause & exit /b 1)
if not exist node_modules\.bin\electron.cmd call npm ci || exit /b 1
call npm start
