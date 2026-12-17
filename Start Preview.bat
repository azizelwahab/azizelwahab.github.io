@echo off
cd /d "%~dp0"
where py >nul 2>nul && (set P=py) || (set P=python)
echo Your website is at http://localhost:8000 - close this window to stop it.
start "" http://localhost:8000/
%P% -m http.server 8000 --bind 127.0.0.1
pause
