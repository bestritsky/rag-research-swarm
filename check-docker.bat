@echo off
echo ════════════════════════════════════════════════════════════
echo     🔍 CHECKING DOCKER SERVICES HEALTH 🔍
echo ════════════════════════════════════════════════════════════
echo.

REM Check Docker
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running
    echo Please start Docker Desktop
    pause
    exit /b 1
)
echo ✅ Docker is running
echo.

echo Checking services...
echo ─────────────────────────────────────────────────────────

REM Check Redis
echo.
echo 📦 Redis:
docker-compose exec -T redis redis-cli ping 2>nul
if %errorlevel% equ 0 (
    echo    ✅ Redis is healthy
) else (
    echo    ❌ Redis is not responding
)

REM Check PostgreSQL
echo.
echo 🗄️  PostgreSQL:
docker-compose exec -T postgres pg_isready -U swarm_user 2>nul
if %errorlevel% equ 0 (
    echo    ✅ PostgreSQL is healthy
) else (
    echo    ❌ PostgreSQL is not responding
)

REM Check other services by port
echo.
echo 🌐 Service Ports:
netstat -an | findstr :6379 >nul
if %errorlevel% equ 0 (
    echo    ✅ Redis port 6379 is listening
) else (
    echo    ❌ Redis port 6379 is not available
)

netstat -an | findstr :5432 >nul
if %errorlevel% equ 0 (
    echo    ✅ PostgreSQL port 5432 is listening
) else (
    echo    ❌ PostgreSQL port 5432 is not available
)

netstat -an | findstr :4566 >nul
if %errorlevel% equ 0 (
    echo    ✅ LocalStack port 4566 is listening
) else (
    echo    ❌ LocalStack port 4566 is not available
)

echo.
echo ─────────────────────────────────────────────────────────
echo.
echo 📊 Docker Containers Status:
docker-compose ps
echo.
pause