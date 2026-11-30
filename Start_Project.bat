$autoRunContent = @"
@echo off
title KHOI DONG HE THONG VNPT INVENTORY
color 0A
echo ========================================================
echo    DANG KHOI DONG HE THONG QUAN LY KHO VNPT
echo ========================================================
echo.

:: 1. Kiểm tra và khởi động PostgreSQL (nếu cần)
echo [1/3] Dang kiem tra Database PostgreSQL...
net start postgresql-x64-19 >nul 2>&1
if %errorlevel% neq 0 (
    echo - Database da chay hoac khong the khoi dong qua Service.
) else (
    echo - Da bat Database PostgreSQL thanh cong.
)

:: 2. Mở cửa sổ chạy Backend
echo [2/3] Dang khoi dong Backend (Spring Boot)...
start "VNPT Backend" cmd /k "cd /d C:\Users\pthie\Downloads\1\vnpt-inventory-project\backend && C:\Users\pthie\Desktop\apache-maven-3.10.2\bin\mvn.cmd spring-boot:run"

:: Đợi 10 giây để Backend kịp khởi động trước khi bật Frontend
timeout /t 10 /nobreak >nul

:: 3. Mở cửa sổ chạy Frontend
echo [3/3] Dang khoi dong Frontend (React)...
start "VNPT Frontend" cmd /k "cd /d C:\Users\pthie\Downloads\1\vnpt-inventory-project\frontend && npm run dev"

:: 4. Mở trình duyệt web sau khi Frontend chạy
echo.
echo Dang mo trinh duyet...
timeout /t 5 /nobreak >nul
start http://localhost:5173

echo ========================================================
echo HOAN THANH! HE THONG DANG CHAY.
echo Vui long khong tat cac cua so CMD vua hien ra.
echo ========================================================
pause
"@

$autoRunContent | Out-File -FilePath "C:\Users\pthie\Downloads\1\vnpt-inventory-project\Start_Project.bat" -Encoding ASCII
Write-Host "Da tao file Start_Project.bat thanh cong!" -ForegroundColor Green