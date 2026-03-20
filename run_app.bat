@echo off
echo Starting Emergency Resource Allocation System...
echo.

start "Emergency App Backend" cmd /k "cd server && node server.js"
start "Emergency App Frontend" cmd /k "cd client && npm run dev"

echo Both servers are starting up! You can leave this window open or close it.
