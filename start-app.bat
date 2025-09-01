@echo off
echo ════════════════════════════════════════════════════════════
echo     🌟 STARTING RESEARCH SWARM APPLICATION 🌟
echo ════════════════════════════════════════════════════════════
echo.

REM Check if node_modules exists
if not exist node_modules (
    echo 📦 Installing dependencies...
    call npm install --legacy-peer-deps --force
    if %errorlevel% neq 0 (
        echo ❌ Failed to install dependencies
        pause
        exit /b 1
    )
    echo ✅ Dependencies installed
    echo.
)

echo 🔨 Building TypeScript packages...
call npm run build
if %errorlevel% neq 0 (
    echo ⚠️  Build had some warnings, but continuing...
)
echo.

echo 🚀 Starting the Research Swarm application...
echo.
echo ════════════════════════════════════════════════════════════
echo   📡 API will be available at: http://localhost:3000
echo   📊 API Documentation: http://localhost:3000/api
echo   🎯 Queue Dashboard: http://localhost:3000/admin/queues
echo   🔧 Health Check: http://localhost:3000/health
echo ════════════════════════════════════════════════════════════
echo.
echo Press Ctrl+C to stop the application
echo.

call npm run dev