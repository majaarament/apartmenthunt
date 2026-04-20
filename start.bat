@echo off
REM Amsterdam Apartment Hunter - Quick Start for Windows

color 0A
echo.
echo ======================================
echo    Amsterdam Apartment Hunter
echo ======================================
echo.

REM Check Node.js
echo Checking Node.js installation...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js not found!
    echo Please install from: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [OK] Node.js %NODE_VERSION% found
echo.

REM Check npm
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: npm not found!
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [OK] npm %NPM_VERSION% found
echo.

REM Install dependencies
echo Installing dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)
echo [OK] Dependencies installed
echo.

REM Create public directory
if not exist "public" (
    mkdir public
    echo [OK] Created public\ directory
)

REM Start server
color 09
echo.
echo ======================================
echo      Starting Server...
echo ======================================
echo.
echo Dashboard: http://localhost:5000
echo Press Ctrl+C to stop
echo.

call npm start
pause
