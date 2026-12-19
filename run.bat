@echo off
cd /d "%~dp0"
echo Juan's TOEIC Coach dang chay tai http://localhost:8000
echo Dong cua so nay de tat app.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep 1; Start-Process 'http://localhost:8000/'"
python -m http.server 8000
