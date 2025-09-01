@echo off
echo ╔════════════════════════════════════════════════════════╗
echo ║        🧪 TESTING RESEARCH SWARM DEPLOYMENT 🧪        ║
echo ╚════════════════════════════════════════════════════════╝
echo.

echo 1. Testing Docker...
docker ps | findstr research-swarm-redis >nul
if %errorlevel% equ 0 (
    echo    ✅ Redis container is running
) else (
    echo    ❌ Redis container not found
)

echo.
echo 2. Testing Redis Connection...
docker exec research-swarm-redis redis-cli ping >nul 2>&1
if %errorlevel% equ 0 (
    echo    ✅ Redis is responding
) else (
    echo    ❌ Redis not responding
)

echo.
echo 3. Testing API Health Endpoint...
echo    Please wait for the application to start first...
echo    Then open: http://localhost:3000/health
echo.

echo 4. Quick API Test Commands:
echo ─────────────────────────────────────────────────────────
echo.
echo Register a user:
echo curl -X POST http://localhost:3000/auth/register -H "Content-Type: application/json" -d "{\"username\":\"test\",\"password\":\"test123\",\"email\":\"test@example.com\"}"
echo.
echo Submit a query (replace YOUR_TOKEN):
echo curl -X POST http://localhost:3000/research/query -H "Content-Type: application/json" -H "Authorization: Bearer YOUR_TOKEN" -d "{\"query\":\"What are microservices best practices?\"}"
echo.
echo ─────────────────────────────────────────────────────────
echo.
pause