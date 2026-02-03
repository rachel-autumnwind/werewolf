import express from 'express'
import { WebSocketServer } from 'ws'
import { createServer } from 'http'
import dotenv from 'dotenv'
import { v4 as uuidv4 } from 'uuid'
import { GameEngine } from './game/engine.js'
import { RoleType } from './game/roles.js'
import { WerewolfAgent } from './agents/werewolf.js'
import { SeerAgent } from './agents/seer.js'
import { WitchAgent } from './agents/witch.js'
import { VillagerAgent } from './agents/villager.js'

dotenv.config()

const app = express()
const server = createServer(app)
const wss = new WebSocketServer({ server })

const PORT = process.env.PORT || 3000
const OLLAMA_CONFIG = {
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  model: process.env.OLLAMA_MODEL || 'llama2'
}

// 存储游戏实例
const games = new Map()

app.use(express.json())

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Headers', 'Content-Type')
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE')
  next()
})

/**
 * 创建游戏
 */
app.post('/api/game/create', (req, res) => {
  const gameId = uuidv4()
  const engine = new GameEngine(gameId)

  // 初始化游戏
  engine.setupGame(7)

  // 为每个玩家创建AI智体
  for (const player of engine.state.players) {
    let agent
    switch (player.role.type) {
      case RoleType.WEREWOLF:
        agent = new WerewolfAgent(player.id, OLLAMA_CONFIG)
        break
      case RoleType.SEER:
        agent = new SeerAgent(player.id, OLLAMA_CONFIG)
        break
      case RoleType.WITCH:
        agent = new WitchAgent(player.id, OLLAMA_CONFIG)
        break
      case RoleType.VILLAGER:
        agent = new VillagerAgent(player.id, OLLAMA_CONFIG)
        break
    }
    engine.registerAgent(player.id, agent)
  }

  // 注册事件回调，广播给所有连接的客户端
  engine.onEvent((event) => {
    broadcastToGame(gameId, {
      type: 'game:event',
      data: event
    })
  })

  games.set(gameId, engine)

  res.json({
    success: true,
    gameId,
    state: engine.getFullState()
  })
})

/**
 * 获取游戏状态
 */
app.get('/api/game/:gameId', (req, res) => {
  const { gameId } = req.params
  const engine = games.get(gameId)

  if (!engine) {
    return res.status(404).json({ success: false, error: 'Game not found' })
  }

  res.json({
    success: true,
    state: engine.getFullState()
  })
})

/**
 * 推进游戏到下一阶段
 */
app.post('/api/game/:gameId/next', async (req, res) => {
  const { gameId } = req.params
  const engine = games.get(gameId)

  if (!engine) {
    return res.status(404).json({ success: false, error: 'Game not found' })
  }

  try {
    const result = await engine.nextPhase()

    // 广播阶段变化
    broadcastToGame(gameId, {
      type: 'game:phase_change',
      data: result
    })

    res.json({
      success: true,
      result,
      state: engine.getFullState()
    })
  } catch (error) {
    console.error('Error in next phase:', error)
    res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

/**
 * 自动运行游戏（用于测试）
 */
app.post('/api/game/:gameId/auto-run', async (req, res) => {
  const { gameId } = req.params
  const engine = games.get(gameId)

  if (!engine) {
    return res.status(404).json({ success: false, error: 'Game not found' })
  }

  res.json({ success: true, message: 'Auto-run started' })

  // 异步运行游戏
  ;(async () => {
    try {
      while (engine.state.phase !== 'game_over') {
        await engine.nextPhase()
        // 延迟一下，让前端有时间显示
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
    } catch (error) {
      console.error('Error in auto-run:', error)
    }
  })()
})

// WebSocket 连接管理
const gameConnections = new Map() // gameId -> Set of ws clients

wss.on('connection', (ws, req) => {
  console.log('WebSocket client connected')

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message)

      if (data.type === 'join_game') {
        const { gameId } = data
        if (!gameConnections.has(gameId)) {
          gameConnections.set(gameId, new Set())
        }
        gameConnections.get(gameId).add(ws)
        ws.gameId = gameId

        // 发送当前游戏状态
        const engine = games.get(gameId)
        if (engine) {
          ws.send(JSON.stringify({
            type: 'game:state',
            data: engine.getFullState()
          }))
        }
      }
    } catch (error) {
      console.error('WebSocket message error:', error)
    }
  })

  ws.on('close', () => {
    if (ws.gameId) {
      const connections = gameConnections.get(ws.gameId)
      if (connections) {
        connections.delete(ws)
      }
    }
    console.log('WebSocket client disconnected')
  })
})

/**
 * 广播消息给游戏的所有客户端
 */
function broadcastToGame(gameId, message) {
  const connections = gameConnections.get(gameId)
  if (connections) {
    const messageStr = JSON.stringify(message)
    connections.forEach(ws => {
      if (ws.readyState === 1) { // OPEN
        ws.send(messageStr)
      }
    })
  }
}

// 启动服务器
server.listen(PORT, () => {
  console.log(`🎮 狼人杀服务器运行在 http://localhost:${PORT}`)
  console.log(`📡 WebSocket 服务运行在 ws://localhost:${PORT}`)
  console.log(`🤖 Ollama 配置: ${OLLAMA_CONFIG.baseUrl} (${OLLAMA_CONFIG.model})`)
})
