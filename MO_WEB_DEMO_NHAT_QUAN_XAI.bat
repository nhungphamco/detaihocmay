@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   Web Demo: Kiem dinh Nhat quan Quang cao - Thuc te & XAI
echo ============================================================
echo Dang khoi dong may chu tai http://127.0.0.1:8770 ...
start "" http://127.0.0.1:8770
node "inconsistency_xai_web\server.mjs"
pause
