@echo off
cd /d "%~dp0.."
python tools\build_index.py
echo Open http://127.0.0.1:8765  (Ctrl+C to stop)
start "" http://127.0.0.1:8765
python -m http.server 8765 --bind 127.0.0.1
