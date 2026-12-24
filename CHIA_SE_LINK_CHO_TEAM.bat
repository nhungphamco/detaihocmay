@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ====================================================================
echo  DANG MO LINK CONG KHAI CHO TEAM (giu cua so nay mo khi team duyet)
echo  Copy link dang https://xxxx.lhr.life gui cho dong doi!
echo ====================================================================
echo.
ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -R 80:127.0.0.1:3456 nokey@localhost.run
pause
