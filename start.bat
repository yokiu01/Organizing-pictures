@echo off
title Photo Classifier
cd /d D:\photo-classifier

:: 기존 포트 1420 사용 프로세스 종료
echo Checking port 1420...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :1420 ^| findstr LISTENING') do (
    echo Killing process %%a
    taskkill /PID %%a /F >nul 2>&1
)

echo Starting Photo Classifier...
npm run tauri dev
pause
