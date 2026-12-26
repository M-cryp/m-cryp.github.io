@echo off
rem Starts the site and opens it in your browser. Close this window to stop it.
cd /d "%~dp0"
set PY=python
where py >nul 2>nul && set PY=py
%PY% tools\serve.py
pause
