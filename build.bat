@echo off
chcp 65001 >nul
setlocal

set "DIST_DIR=dist"
set "ZIP_NAME=material-lab-next-deploy.zip"

echo [1/4] 安装依赖...
call npm install
if %errorlevel% neq 0 (
    echo 依赖安装失败！
    pause
    exit /b 1
)

echo [2/4] 打包项目（standalone 模式，不含数据库）...
call npm run build
if %errorlevel% neq 0 (
    echo 打包失败！
    pause
    exit /b 1
)

echo [3/4] 整理部署文件...
if exist "%DIST_DIR%" rd /s /q "%DIST_DIR%"
mkdir "%DIST_DIR%"

:: 复制 standalone 输出（含最小化 node_modules 和 server.js）
xcopy ".next\standalone\*" "%DIST_DIR%\" /E /I /Q /Y >nul

:: 复制静态资源
xcopy ".next\static\*" "%DIST_DIR%\.next\static\" /E /I /Q /Y >nul

:: 复制 public 目录
if exist "public" (
    xcopy "public\*" "%DIST_DIR%\public\" /E /I /Q /Y >nul
)

:: 复制 prisma schema（不复制数据库文件，避免覆盖线上数据）
if exist "prisma\schema.prisma" (
    if not exist "%DIST_DIR%\prisma" mkdir "%DIST_DIR%\prisma"
    copy "prisma\schema.prisma" "%DIST_DIR%\prisma\schema.prisma" >nul
)

echo [4/4] 压缩为部署包...
if exist "%ZIP_NAME%" del "%ZIP_NAME%"
powershell -Command "Compress-Archive -Path '%DIST_DIR%\*' -DestinationPath '%ZIP_NAME%' -Force"
if %errorlevel% neq 0 (
    echo 压缩失败！
    pause
    exit /b 1
)

echo.
echo ============================================
echo   打包完成（不含数据库，适合更新部署）！
echo   部署包: %ZIP_NAME%
echo ============================================
echo.
echo   更新部署步骤：
echo   1. 上传 %ZIP_NAME% 到服务器目标目录
echo   2. 解压覆盖: unzip -o %ZIP_NAME% -d material-lab
echo   3. 进入目录: cd material-lab
echo   4. 重启: PORT=3000 node server.js
echo   （不会覆盖线上数据库）
echo ============================================

rd /s /q "%DIST_DIR%"
pause
