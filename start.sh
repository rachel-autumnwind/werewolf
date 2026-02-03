#!/bin/bash

echo "🎮 狼人杀 AI 智体大战 - 启动脚本"
echo ""

# 检查 Ollama 是否运行
if ! curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
    echo "❌ Ollama 服务未运行"
    echo "请先启动 Ollama:"
    echo "  ollama serve"
    echo ""
    echo "然后下载模型:"
    echo "  ollama pull llama2"
    exit 1
fi

echo "✅ Ollama 服务正在运行"
echo ""

# 检查依赖
if [ ! -d "backend/node_modules" ]; then
    echo "📦 安装后端依赖..."
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "📦 安装前端依赖..."
    cd frontend && npm install && cd ..
fi

echo ""
echo "🚀 启动服务..."
echo ""
echo "后端: http://localhost:3000"
echo "前端: http://localhost:5173"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

# 使用 trap 捕获退出信号
trap 'kill $(jobs -p) 2>/dev/null' EXIT

# 启动后端
cd backend && npm run dev &
BACKEND_PID=$!

# 等待后端启动
sleep 3

# 启动前端
cd frontend && npm run dev &
FRONTEND_PID=$!

# 等待进程
wait
