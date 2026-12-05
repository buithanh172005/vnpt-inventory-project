@echo off
chcp 65001 >nul
title VNPT INVENTORY - CHAY THU TREN MAY
echo ========================================================
echo    VNPT INVENTORY - khoi dong moi truong phat trien
echo    Yeu cau: Java 17+, Maven, Node.js 20+, PostgreSQL
echo    CSDL mac dinh: localhost:5432 / vnpt_inventory / postgres / postgres
echo    (doi bang bien PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD)
echo ========================================================

set ROOT=%~dp0
if "%JWT_SECRET%"=="" set JWT_SECRET=local-dev-secret-key-for-vnpt-inventory-2026

echo [1/3] Khoi dong backend (cong 8080)...
start "VNPT Backend" cmd /k "cd /d %ROOT%backend && mvn spring-boot:run"

echo [2/3] Khoi dong giao dien (cong 5173)...
start "VNPT Frontend" cmd /k "cd /d %ROOT%frontend && (if not exist node_modules npm install) && npm run dev"

echo [3/3] Khoi dong ung dung Nha may mo phong (cong 5174)...
start "VNPT Factory" cmd /k "cd /d %ROOT%factory && (if not exist node_modules npm install) && set VITE_INVENTORY_URL=http://localhost:8080&& npm run dev"

timeout /t 25 /nobreak >nul
start http://localhost:5173
echo Da mo trinh duyet. Tai khoan demo: admin / Vnpt@2026demo
pause
