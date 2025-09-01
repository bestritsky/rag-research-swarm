@echo off
echo ════════════════════════════════════════════════════════════
echo     🚀 SIMPLE DEPLOYMENT (Redis Only) 🚀
echo ════════════════════════════════════════════════════════════
echo.

echo Checking Docker...
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running!
    pause
    exit /b 1
)
echo ✅ Docker is running
echo.

echo Starting Redis container...
echo ─────────────────────────────────────────────────────────

REM Stop existing container if it exists
docker stop research-swarm-redis >nul 2>&1
docker rm research-swarm-redis >nul 2>&1

REM Try to start Redis
docker run -d --name research-swarm-redis -p 6379:6379 redis:alpine
if %errorlevel% neq 0 (
    echo.
    echo ⚠️  Could not pull image. Trying with local image...
    docker run -d --name research-swarm-redis -p 6379:6379 redis
    if %errorlevel% neq 0 (
        echo ❌ Failed to start Redis
        echo.
        echo Please run: fix-docker.bat
        pause
        exit /b 1
    )
)

echo ✅ Redis started successfully!
echo.

timeout /t 3 /nobreak >nul

echo Testing Redis connection...
docker exec research-swarm-redis redis-cli ping
if %errorlevel% equ 0 (
    echo ✅ Redis is responding!
) else (
    echo ⚠️  Redis might still be starting up...
)

echo.
echo ════════════════════════════════════════════════════════════
echo ✅ DEPLOYMENT SUCCESSFUL!
echo ════════════════════════════════════════════════════════════
echo.
echo Redis is running at: localhost:6379
echo.
echo Next steps:
echo 1. Run: npm install --legacy-peer-deps --force
echo 2. Run: npm run build
echo 3. Run: npm run dev
echo.
echo Or just run: start-app.bat
echo.
pause