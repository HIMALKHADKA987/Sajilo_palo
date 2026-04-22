@echo off
echo Starting Sajilo Palo Project...

:: Start the server in a new window
echo Starting Backend Server...
start cmd /k "cd server && npm run dev"

:: Start the client in a new window
echo Starting Frontend Client...
start cmd /k "cd client && npm run dev"

echo.
echo Both servers are starting in separate windows.
echo Once the client is ready, visit: http://localhost:5173
pause

