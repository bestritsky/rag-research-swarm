@echo off
echo ════════════════════════════════════════════════════════════
echo     🚀 DEPLOYING RESEARCH SWARM WITH DOCKER 🚀
echo ════════════════════════════════════════════════════════════
echo.

REM Check if Docker is running
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running!
    echo.
    echo Please start Docker Desktop and try again.
    echo.
    pause
    exit /b 1
)

echo ✅ Docker is running
echo.

REM Check if .env exists
if not exist .env (
    echo 📝 Creating .env file...
    copy .env.example .env
    echo ✅ .env file created
) else (
    echo ✅ .env file exists
)
echo.

echo 🐳 Starting Docker services...
echo ════════════════════════════════════════════
echo.

REM Start services one by one for better control
echo Starting Redis...
docker-compose up -d redis
timeout /t 5 /nobreak >nul

echo Starting PostgreSQL...
docker-compose up -d postgres
timeout /t 5 /nobreak >nul

echo Starting LocalStack (AWS services)...
docker-compose up -d localstack
timeout /t 5 /nobreak >nul

echo Starting ElasticMQ (SQS)...
docker-compose up -d elasticmq
timeout /t 5 /nobreak >nul

echo Starting DynamoDB Local...
docker-compose up -d dynamodb-local
timeout /t 5 /nobreak >nul

echo.
echo ✅ All Docker services started!
echo.

echo 🔍 Checking service health...
echo ════════════════════════════════════════════
docker-compose ps
echo.

echo 📊 Service URLs:
echo ════════════════════════════════════════════
echo   Redis:        localhost:6379
echo   PostgreSQL:   localhost:5432
echo   LocalStack:   localhost:4566
echo   ElasticMQ:    localhost:9324
echo   DynamoDB:     localhost:8000
echo.

echo 🎉 Docker deployment complete!
echo.
echo Next steps:
echo 1. Run: npm install (if not done already)
echo 2. Run: npm run build
echo 3. Run: npm run dev
echo.
echo Or use the simplified start script: start-app.bat
echo.
pause