# 1. إنشاء ملف التشغيل الفوري start_xerif.bat
@'
@echo off
chcp 65001 >nul
title XERIF-AI AGENT Launcher
color 0B

echo ========================================================
echo    XERIF-AI AGENT - Autonomous Command Center Launcher
echo ========================================================
echo.

:: 1. تثبيت مسار النماذج على القرص E وإضافة Ollama للمسار
set "OLLAMA_MODELS=E:\Ollama\models"
set "PATH=%PATH%;E:\Ollama;%LOCALAPPDATA%\Programs\Ollama"

:: 2. تشغيل محرك RTX 2060 المحلي في الخلفية إن لم يكن يعمل
echo [1/4] Checking Tier 1 Local Engine (Ollama RTX 2060)...
tasklist /FI "IMAGENAME eq ollama.exe" 2>NUL | find /I /N "ollama.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo       [OK] Ollama is already running.
) else (
    echo       [STARTING] Launching Ollama background server...
    start "" /B ollama serve >nul 2>&1
    timeout /t 3 /nobreak >nul
)

:: 3. تشغيل الخادم الخلفي Backend على المنفذ 5050
echo [2/4] Starting XERIF-AI Backend Core (Port 5050)...
cd /d "E:\XERIF-AI AGENT\backend"
if not exist "node_modules" (
    echo       [SETUP] Installing backend dependencies...
    call npm install
)
start "XERIF-AI BACKEND (5050)" cmd /k "npm run dev"

:: 4. تشغيل واجهة مركز القيادة Frontend على المنفذ 3000
echo [3/4] Starting XERIF-AI Command Center UI (Port 3000)...
cd /d "E:\XERIF-AI AGENT\frontend"
if not exist "node_modules" (
    echo       [SETUP] Installing frontend dependencies...
    call npm install
)
start "XERIF-AI FRONTEND (3000)" cmd /k "npm run dev"

:: 5. انتظار جاهزية الخادمين وفتح المتصفح تلقائياً
echo [4/4] Opening Command Center in Browser...
timeout /t 5 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo ========================================================
echo    XERIF-AI AGENT is LIVE at http://localhost:3000
echo ========================================================
timeout /t 3 /nobreak >nul
exit
'@ | Set-Content -Path "E:\XERIF-AI AGENT\start_xerif.bat" -Encoding UTF8

# 2. إنشاء ملف الإيقاف وتفريغ ذاكرة كرت الشاشة stop_xerif.bat
@'
@echo off
chcp 65001 >nul
title XERIF-AI AGENT Shutdown
color 0C

echo Stopping XERIF-AI AGENT servers and freeing RTX 2060 VRAM...
taskkill /FI "WINDOWTITLE eq XERIF-AI BACKEND (5050)*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq XERIF-AI FRONTEND (3000)*" /T /F >nul 2>&1
taskkill /IM "ollama.exe" /F >nul 2>&1

echo [OK] All XERIF-AI services stopped cleanly.
timeout /t 2 /nobreak >nul
exit
'@ | Set-Content -Path "E:\XERIF-AI AGENT\stop_xerif.bat" -Encoding UTF8

Write-Host "✅ تم إنشاء start_xerif.bat و stop_xerif.bat بنجاح داخل E:\XERIF-AI AGENT" -ForegroundColor Green