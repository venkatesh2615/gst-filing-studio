@echo off
title GST Filing Studio
cd /d "%~dp0"
if exist "%LOCALAPPDATA%\Programs\node22\node-v22.24.0-win-x64\node.exe" (
  set "PATH=%LOCALAPPDATA%\Programs\node22\node-v22.24.0-win-x64;%PATH%"
  set "NODE_OPTIONS=--use-system-ca"
)
if not exist "node_modules" (
  echo Installing dependencies for the first time...
  call npm install --no-audit --no-fund
)
echo Starting GST Filing Studio in your browser...
echo Close this window anytime to stop the app.
npm run dev
