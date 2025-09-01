@echo off
echo ════════════════════════════════════════════════════════════
echo     🔧 FIXING DOCKER CREDENTIAL ISSUE 🔧
echo ════════════════════════════════════════════════════════════
echo.

echo This will fix the "docker-credential-desktop" error
echo.

REM Method 1: Login to Docker Hub (usually fixes the issue)
echo Method 1: Logging in to Docker Hub...
docker login
if %errorlevel% equ 0 (
    echo ✅ Docker login successful!
    goto :test
)

REM Method 2: Use local images without credentials
echo.
echo Method 2: Pulling images without credentials...
docker pull --disable-content-trust redis:alpine
if %errorlevel% equ 0 (
    echo ✅ Redis image pulled successfully!
)

:test
echo.
echo Testing Docker...
docker run --rm hello-world
if %errorlevel% equ 0 (
    echo.
    echo ✅ Docker is working correctly!
    echo.
    echo Now run: deploy-simple.bat
) else (
    echo.
    echo ❌ Docker still has issues. Try:
    echo 1. Restart Docker Desktop
    echo 2. Sign in to Docker Desktop app
    echo 3. Reset Docker Desktop to factory defaults
)

pause