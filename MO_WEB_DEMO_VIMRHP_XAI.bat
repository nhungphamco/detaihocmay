@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   ViMRHP Fashion - Web Demo Xep hang Huu ich & XAI
echo ============================================================
echo Dang khoi dong may chu tai http://127.0.0.1:8765 ...
start "" http://127.0.0.1:8765
node "vimrhp_xai_demo\server.mjs"
pause

