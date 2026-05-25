@echo off
echo 正在启动蝴蝶翅膀结构色模拟应用...
echo.

if not exist "node_modules" (
    echo 首次运行，正在安装依赖...
    node "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" install
)

echo.
echo 启动服务器...
echo 请在浏览器中打开: http://localhost:3000
echo 按 Ctrl+C 停止服务器
echo.

node server.js
