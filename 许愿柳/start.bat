@echo off
chcp 65001 >nul
set "WISH_API_BASE_URL=https://api.deepseek.com"
set "WISH_API_KEY=sk-6b22d46940954890a30a906c650a87c7"
set "WISH_MODEL=deepseek-v4-pro"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":4173" ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>nul
start "" "http://localhost:4173"
"C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" server.mjs
pause
