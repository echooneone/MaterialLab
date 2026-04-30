@echo off
chcp 65001 >nul
setlocal

set "DIST_DIR=dist"
set "ZIP_NAME=material-lab-next-full.zip"

echo [1/4] 安装依赖...
call npm install
if %errorlevel% neq 0 (
    echo 依赖安装失败！
    pause
    exit /b 1
)

echo [2/4] 打包项目（standalone 模式，含数据库）...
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

:: 复制整个 prisma 目录（含数据库文件）
if exist "prisma" (
    xcopy "prisma\*" "%DIST_DIR%\prisma\" /E /I /Q /Y >nul
)

:: 复制环境变量与启动脚本（运行时由 start.bat / Next.js 读取）
if exist ".env" copy ".env" "%DIST_DIR%\.env" >nul
if exist "start.bat" copy "start.bat" "%DIST_DIR%\start.bat" >nul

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
echo   打包完成（含数据库，适合首次部署）！
echo   部署包: %ZIP_NAME%
echo ============================================
echo.
echo   首次部署步骤：
echo   1. 上传 %ZIP_NAME% 到服务器目标目录
echo   2. 解压: unzip %ZIP_NAME% -d material-lab
echo   3. 进入目录: cd material-lab
echo   4. 启动: 运行 start.bat，或手动 PORT=3000 HOSTNAME=0.0.0.0 node server.js
echo   5. 如需修改端口，编辑 .env 中的 PORT / HOSTNAME 后重启
echo   （注意：会覆盖线上数据库！）
echo ============================================

rd /s /q "%DIST_DIR%"
pause
