@echo off
setlocal
cd /d "%~dp0"
for /d %%D in ("%~dp0.tools\node-*-win-x64") do set "NODE_HOME=%%~fD"
if not defined NODE_HOME (
  echo Portable Node is missing. Install Node.js LTS and run npm install, then npm run dev.
  pause
  exit /b 1
)
set "PATH=%NODE_HOME%;%PATH%"
node -e "const http = require('node:http'); setTimeout(() => process.exit(1), 2000); http.get('http://127.0.0.1:5173/', res => { let html = ''; res.setEncoding('utf8'); res.on('data', chunk => html += chunk); res.on('end', () => process.exit(res.statusCode === 200 && html.includes('<title>Picture Frame Studio</title>') ? 0 : 1)); res.on('error', () => process.exit(1)); }).on('error', () => process.exit(1));"
if not errorlevel 1 (
  echo Picture Frame Studio is already running. Opening it in your browser.
  start "" "http://127.0.0.1:5173/"
  exit /b 0
)
echo Starting Picture Frame Studio...
call npm run dev -- --port 5173 --strictPort --open
if errorlevel 1 pause
