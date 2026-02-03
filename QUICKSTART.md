# 快速开始指南

## 前置要求

1. **安装 Node.js** (v18+)
   ```bash
   node --version  # 检查版本
   ```

2. **安装 Ollama**
   ```bash
   # macOS
   brew install ollama

   # 或从官网下载: https://ollama.ai
   ```

3. **下载 LLM 模型**
   ```bash
   ollama pull llama2
   # 或使用其他模型: qwen, mistral, llama3 等
   ```

## 一键启动

```bash
# 1. 启动 Ollama 服务（新终端）
ollama serve

# 2. 运行启动脚本
./start.sh
```

启动后：
- 后端 API: http://localhost:3000
- 前端界面: http://localhost:5173

## 手动启动

如果启动脚本不工作，可以手动启动：

```bash
# 终端1: 启动后端
cd backend
npm install
npm run dev

# 终端2: 启动前端
cd frontend
npm install
npm run dev
```

## 使用方法

1. 打开浏览器访问 http://localhost:5173
2. 点击"开始新游戏"按钮
3. 观看 AI 智体之间的狼人杀对决
4. 使用"下一阶段"按钮手动推进游戏
5. 或使用"自动运行"让游戏自动进行

## 常见问题

### Q: 提示"Ollama 服务未运行"
A: 在新终端运行 `ollama serve`

### Q: AI 响应很慢
A:
- 首次运行会加载模型，需要等待
- 可以使用更小的模型如 `llama2:7b`
- 或使用更快的模型如 `qwen:7b`

### Q: 前端无法连接后端
A:
- 确保后端运行在 3000 端口
- 检查防火墙设置
- 查看浏览器控制台错误信息

### Q: 想使用其他模型
A: 编辑 `backend/.env` 文件，修改 `OLLAMA_MODEL` 参数

## 推荐模型

- **llama2** (默认): 平衡性能和质量
- **qwen**: 中文支持更好
- **mistral**: 推理能力强
- **llama3**: 最新版本，效果更好

## 调试

查看后端日志：
```bash
cd backend
npm run dev
```

查看游戏状态：
```bash
# 创建游戏
curl -X POST http://localhost:3000/api/game/create

# 查看游戏状态
curl http://localhost:3000/api/game/{gameId}
```

## 下一步

- 尝试不同的 LLM 模型
- 观察 AI 的发言策略
- 分析游戏日志
- 修改 AI prompt 提升智能水平

祝你玩得开心！🎮
