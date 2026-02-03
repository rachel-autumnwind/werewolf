# 狼人杀 AI 智体大战 - 实现计划

## 项目概述
7人局狼人杀游戏，所有玩家都是AI智体，使用 LangChain + Vue3 实现。

### 角色配置
- 🐺 狼人 x 2
- 🔮 预言家 x 1
- 🧙 女巫 x 1 (一瓶解药、一瓶毒药)
- 👤 平民 x 3

---

## 技术架构

```
werewolf/
├── backend/                 # Python FastAPI + LangChain
│   ├── app/
│   │   ├── main.py         # FastAPI 入口
│   │   ├── game/
│   │   │   ├── engine.py   # 游戏引擎（核心逻辑）
│   │   │   ├── roles.py    # 角色定义
│   │   │   └── phases.py   # 游戏阶段管理
│   │   ├── agents/
│   │   │   ├── base.py     # AI智体基类
│   │   │   ├── werewolf.py # 狼人智体
│   │   │   ├── seer.py     # 预言家智体
│   │   │   ├── witch.py    # 女巫智体
│   │   │   └── villager.py # 平民智体
│   │   ├── api/
│   │   │   ├── routes.py   # API路由
│   │   │   └── websocket.py# WebSocket实时通信
│   │   └── config.py       # 配置文件
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/                # Vue3 + Vite
│   ├── src/
│   │   ├── components/
│   │   │   ├── GameBoard.vue    # 游戏主面板
│   │   │   ├── PlayerCard.vue   # 玩家卡片
│   │   │   ├── ChatLog.vue      # 发言记录
│   │   │   ├── PhaseIndicator.vue # 阶段指示器
│   │   │   └── VotePanel.vue    # 投票面板
│   │   ├── views/
│   │   │   ├── Home.vue         # 首页
│   │   │   └── Game.vue         # 游戏页面
│   │   ├── stores/
│   │   │   └── game.js          # Pinia状态管理
│   │   ├── composables/
│   │   │   └── useWebSocket.js  # WebSocket组合式函数
│   │   ├── App.vue
│   │   └── main.js
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## 游戏流程

### 1. 夜晚阶段
```
1.1 狼人行动
    - 两只狼人通过AI协商选择击杀目标
    - 狼人可以看到彼此身份

1.2 预言家行动
    - 选择一名玩家查验身份
    - 获得"好人"或"狼人"的结果

1.3 女巫行动
    - 得知今晚被杀的玩家
    - 选择是否使用解药救人
    - 选择是否使用毒药毒人
    - 解药和毒药各只有一瓶，不能同一晚使用
```

### 2. 白天阶段
```
2.1 天亮公告
    - 宣布昨晚死亡的玩家（如有）

2.2 发言阶段
    - 存活玩家依次发言
    - AI根据角色身份和已知信息进行发言
    - 发言顺序随机

2.3 投票阶段
    - 所有存活玩家投票
    - 票数最多者出局（平票则无人出局）
    - 出局玩家发表遗言
```

### 3. 胜利条件
- **狼人胜利**: 狼人数量 >= 好人数量
- **好人胜利**: 所有狼人被消灭

---

## AI 智体设计

### 核心思路
每个AI智体使用 LangChain 构建，具有：
- **记忆系统**: 记住游戏中发生的事件、发言
- **角色人格**: 根据角色设定不同的行为模式
- **推理能力**: 分析场上信息，做出决策

### 智体 Prompt 设计要点

#### 狼人智体
- 知道同伴身份
- 白天发言要伪装成好人
- 夜晚协商选择击杀目标
- 投票时保护同伴、票好人

#### 预言家智��
- 记录查验结果
- 决定何时跳身份
- 引导好人投票方向

#### 女巫智体
- 决策是否救人（考虑被救者身份价值）
- 决策是否毒人（根据场上分析）
- 发言时可选择暴露或隐藏身份

#### 平民智体
- 分析发言找出狼人
- 跟随预言家等神职的指引
- 必要时可以"跳"假身份

---

## 实现步骤

### Phase 1: 后端基础架构
- [ ] 1.1 初始化 Python 项目，安装依赖
- [ ] 1.2 实现游戏引擎核心逻辑
- [ ] 1.3 定义角色类和游戏阶段
- [ ] 1.4 实现 FastAPI 基础路由

### Phase 2: AI 智体实现
- [ ] 2.1 实现基础智体类（LangChain）
- [ ] 2.2 实现狼人智体
- [ ] 2.3 实现预言家智体
- [ ] 2.4 实现女巫智体
- [ ] 2.5 实现平民智体

### Phase 3: 前端界面
- [ ] 3.1 初始化 Vue3 + Vite 项目
- [ ] 3.2 实现游戏主界面布局
- [ ] 3.3 实现玩家卡片组件
- [ ] 3.4 实现发言记录组件
- [ ] 3.5 实现投票面板组件

### Phase 4: 实时通信
- [ ] 4.1 后端 WebSocket 实现
- [ ] 4.2 前端 WebSocket 连接
- [ ] 4.3 游戏状态实时同步

### Phase 5: 完善与优化
- [ ] 5.1 游戏流程完整测试
- [ ] 5.2 AI 发言质量优化
- [ ] 5.3 UI/UX 优化
- [ ] 5.4 添加游戏回放功能

---

## API 设计

### REST API
```
POST /api/game/create     # 创建新游戏
GET  /api/game/{id}       # 获取游戏状态
POST /api/game/{id}/start # 开始游戏
```

### WebSocket Events
```
# 服务端 -> 客户端
game:phase_change    # 阶段变化
game:player_action   # 玩家行动
game:speech          # 玩家发言
game:vote            # 投票信息
game:death           # 死亡公告
game:end             # 游戏结束

# 客户端 -> 服务端
game:next            # 推进游戏（观战者控制）
game:speed           # 调整游戏速度
```

---

## 依赖版本

### Backend
- Python 3.11+
- FastAPI
- LangChain
- OpenAI API (或其他 LLM)
- uvicorn
- websockets

### Frontend
- Vue 3.4+
- Vite 5+
- Pinia
- Vue Router
- TailwindCSS

---

**准备好开始实现了吗？**
