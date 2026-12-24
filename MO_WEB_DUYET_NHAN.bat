@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Dang khoi dong Web Duyet Nhan Gold tai http://localhost:3456 ...
start "" "http://localhost:3456"
node "tools\label_reviewer_server.mjs"
pause
