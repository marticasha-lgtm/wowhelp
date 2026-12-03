@echo off
title Forever Planner
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. & pause & exit /b 1)
node server.mjs --open
pause
