@echo off
echo ====================================
echo  C2C Marketplace Project Status
echo ====================================

echo.
echo 1. Checking Frontend...
cd frontend
if exist node_modules (
    echo ✅ Frontend node_modules exists
) else (
    echo ❌ Frontend node_modules missing
)

echo.
echo 2. Checking Backend...
cd ..\admin-backend
if exist node_modules (
    echo ✅ Backend node_modules exists
) else (
    echo ❌ Backend node_modules missing
)

echo.
echo 3. Testing Backend Dependencies...
node -e "try { require('express'); console.log('✅ Express works'); } catch(e) { console.log('❌ Express failed'); }"

echo.
echo 4. Starting Backend Server...
start "C2C Backend" cmd /k "cd /d %~dp0admin-backend && npx ts-node src/server-simple.ts"

echo.
echo 5. Starting Frontend Server...
timeout /t 3 >nul
start "C2C Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ====================================
echo  Servers are starting...
echo  Backend: http://localhost:3001
echo  Frontend: http://localhost:3000
echo ====================================
pause
