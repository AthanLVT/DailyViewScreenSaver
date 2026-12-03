@echo off
rem Starts DailyView in the background with no console window. Keep this file in
rem the DailyView project folder (next to main.js and package.json).
cd /d "%~dp0"
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath npm.cmd -ArgumentList 'start' -WindowStyle Hidden"
