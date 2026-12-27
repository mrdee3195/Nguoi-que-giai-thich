@echo off
cd /d "%~dp0"
title MrDee Studio V14
if exist "dong-co\mrdee\desktop\node_modules\electron\dist\electron.exe" (
  start "" "dong-co\mrdee\desktop\node_modules\electron\dist\electron.exe" "%~dp0dong-co\mrdee\desktop" %*
  exit /b
)
node dong-co/mrdee/server.mjs --open
if errorlevel 1 pause
