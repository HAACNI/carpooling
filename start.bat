@echo off
color 0A
echo =======================================================
echo               CARPOOLING SERVER IS STARTING            
echo =======================================================
echo.
echo *** CRITICAL WARNING: DO NOT CLOSE THIS BLACK WINDOW! ***
echo If you close this window, the backend server will stop 
echo working, and you will get "failed to fetch" errors.
echo.
echo Please wait while the database initializes...
echo.

:: Opens the browser to the exact correct URL. Do NOT open the raw file:// HTML!
start http://localhost:3000/home.html

:: Starts the node.js server
node server.js

pause
