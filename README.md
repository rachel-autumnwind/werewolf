# 狼人杀 AI 智体大战

一个基于 LangChain.js + Ollama 的狼人杀 AI 对战游戏，所有玩家都是 AI 智体。

## 技术栈

- **后端**: Node.js + Express + LangChain.js + WebSocket
- **前端**: Vue3 + Vite + Tailwind CSS
- **AI**: Ollama (本地 LLM)

## 游戏规则 - 7人局

- 🐺 狼人 x 2
- 🔮 预言家 x 1
- 🧙 女巫 x 1 (一瓶解药、一瓶毒药)
- 👤 平民 x 3

## 快速开始

### 1. 安装 Ollama

```bash
# macOS
brew install ollama

# 启动 Ollama 服务
ollama serve

# 下载模型（在另一个终端）
ollama pull llama2
```

### 2. 安装依赖

```bash
# 后端
cd backend
npm install

# 前端
cd ../frontend
npm install
```

### 3. 配置环境变量

```bash
cd backend
cp .env.example .env
# 编辑 .env 文件，配置 Ollama 地址和模型
```

### 4. 启动服务

```bash
# 终端1: 启动后端
cd backend
npm run dev

# 终端2: 启动前端
cd frontend
npm run dev
```

- 后端运行在 `http://localhost:3000`
- 前端运行在 `http://localhost:5173`

## API 接口

### 创建游戏

```bash
POST /api/game/create
```

返回:
```json
{
  "success": true,
  "gameId": "uuid",
  "state": { ... }
}
```

### 获取游戏状态

```bash
GET /api/game/:gameId
```

### 推进游戏到下一阶段

```bash
POST /api/game/:gameId/next
```

### 自动运行游戏（测试用）

```bash
POST /api/game/:gameId/auto-run
```

## WebSocket 事件

### 客户端 -> 服务端

```javascript
// 加入游戏
{
  "type": "join_game",
  "gameId": "uuid"
}
```

### 服务端 -> 客户端

```javascript
// 游戏状态
{
  "type": "game:state",
  "data": { ... }
}

// 游戏事件
{
  "type": "game:event",
  "data": { ... }
}

// 阶段变化
{
  "type": "game:phase_change",
  "data": { ... }
}
```

## 测试游戏

使用 curl 测试:

```bash
# 1. 创建游戏
GAME_ID=$(curl -X POST http://localhost:3000/api/game/create | jq -r '.gameId')

# 2. 查看游戏状态
curl http://localhost:3000/api/game/$GAME_ID | jq

# 3. 推进游戏
curl -X POST http://localhost:3000/api/game/$GAME_ID/next | jq

# 4. 自动运行游戏
curl -X POST http://localhost:3000/api/game/$GAME_ID/auto-run
```

## 项目结构

```
backend/
├── src/
│   ├── game/
│   │   ├── roles.js      # 角色定义
│   │   ├── phases.js     # 游戏阶段
│   │   └── engine.js     # 游戏引擎
│   ├── agents/
│   │   ├── base.js       # AI智体基类
│   │   ├── werewolf.js   # 狼人智体
│   │   ├── seer.js       # 预言家智体
│   │   ├── witch.js      # 女巫智体
│   │   └── villager.js   # 平民智体
│   └── index.js          # 服务器入口
├── package.json
└── .env
```

## 开发计划

- [x] 游戏引擎核心逻辑
- [x] AI 智体实现
- [x] REST API
- [x] WebSocket 实时通信
- [x] Vue3 前端界面
- [ ] 游戏回放功能
- [ ] AI 发言质量优化
- [ ] 更多模型支持（GPT-4, Claude等）

## 注意事项

1. 确保 Ollama 服务正在运行
2. 首次运行会比较慢，因为 AI 需要思考
3. 可以在 `.env` 中调整模型和参数
4. 建议使用 `llama2` 或更好的模型以获得更好的游戏体验

## License

MIT
