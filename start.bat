@echo off
chcp 65001 >nul

echo 正在启动生产服务器（standalone 模式）...
echo （PORT / HOSTNAME 等变量从 .env 读取，可直接编辑 .env 后重启生效）

if exist ".env" (
    node --env-file=.env server.js
) else (
    node server.js
)
pause
