@echo off
echo Starting Research Swarm Development Environment...

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo Docker is not running. Please start Docker Desktop first.
    exit /b 1
)

REM Check if .env file exists
if not exist .env (
    echo Creating .env file from .env.example...
    copy .env.example .env
)

REM Start Docker services
echo Starting Docker services...
docker-compose up -d

REM Wait for services to be ready
echo Waiting for services to be ready...
timeout /t 10 /nobreak >nul

REM Check Redis
echo Checking Redis...
docker-compose exec -T redis redis-cli ping

REM Install dependencies if needed
if not exist node_modules (
    echo Installing dependencies...
    npm install
)

REM Build packages
echo Building packages...
npm run build

REM Start the application
echo Starting Research Swarm application...
npm run dev

echo.
echo ========================================
echo Research Swarm is ready!
echo ========================================
echo.
echo API: http://localhost:3000
echo API Docs: http://localhost:3000/api
echo Queue Dashboard: http://localhost:3000/admin/queues
echo Health: http://localhost:3000/health
echo.
echo To stop all services, run: stop-dev.bat
echo ========================================