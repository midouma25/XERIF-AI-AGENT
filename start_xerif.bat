@echo off
chcp 65001 >nul
title XERIF-AI AGENT Launcher
color 0B

set "OLLAMA_MODELS=E:\Ollama\models"
set "PATH=%PATH%;E:\Ollama;%LOCALAPPDATA%\Programs\Ollama"

echo [1/4] Checking Ollama (RTX 2060)...
tasklist /FI "IMAGENAME eq ollama.exe" 2>NUL | find /I /N "ollama.exe">NUL
if not "%ERRORLEVEL%"=="0" (
    start "" /B ollama serve >nul 2>&1
    timeout /t 3 /nobreak >nul
)

echo [2/4] Starting XERIF-AI Backend (Port 5050) with Auto-Recovery...
start "XERIF-AI BACKEND (5050)" cmd /k "cd /d E:\XERIF-AI AGENT\backend && :loop && npm run dev && timeout /t 2 && goto loop"

echo [3/4] Starting XERIF-AI Frontend (Port 3000)...
start "XERIF-AI FRONTEND (3000)" cmd /k "cd /d E:\XERIF-AI AGENT\frontend && npm run dev"

echo [4/4] Waiting for Backend Health on Port 5050...
timeout /t 5 /nobreak >nul
start "" "http://localhost:3000"
exit
