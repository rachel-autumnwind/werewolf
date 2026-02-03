<template>
  <div id="app" class="min-h-screen bg-gray-900 text-white">
    <div class="container mx-auto px-4 py-8">
      <header class="text-center mb-8">
        <h1 class="text-4xl font-bold mb-2">🐺 狼人杀 AI 智体大战</h1>
        <p class="text-gray-400">观看 AI 智体之间的狼人杀对决</p>
      </header>

      <div v-if="!gameId" class="text-center">
        <button
          @click="createGame"
          :disabled="loading"
          class="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg text-lg font-semibold disabled:opacity-50"
        >
          {{ loading ? '创建中...' : '开始新游戏' }}
        </button>
      </div>

      <div v-else>
        <GameBoard
          :game-state="gameState"
          :events="events"
          @next-phase="nextPhase"
          @auto-run="autoRun"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import GameBoard from './components/GameBoard.vue'

const API_BASE = 'http://localhost:3000'
const WS_BASE = 'ws://localhost:3000'

const gameId = ref(null)
const gameState = ref(null)
const events = ref([])
const loading = ref(false)
let ws = null

async function createGame() {
  loading.value = true
  try {
    const response = await fetch(`${API_BASE}/api/game/create`, {
      method: 'POST'
    })
    const data = await response.json()

    if (data.success) {
      gameId.value = data.gameId
      gameState.value = data.state
      connectWebSocket()
    }
  } catch (error) {
    console.error('创建游戏失败:', error)
    alert('创建游戏失败，请确保后端服务正在运行')
  } finally {
    loading.value = false
  }
}

function connectWebSocket() {
  ws = new WebSocket(WS_BASE)

  ws.onopen = () => {
    console.log('WebSocket 已连接')
    ws.send(JSON.stringify({
      type: 'join_game',
      gameId: gameId.value
    }))
  }

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)

    if (message.type === 'game:state') {
      gameState.value = message.data
    } else if (message.type === 'game:event') {
      events.value.push(message.data)
    } else if (message.type === 'game:phase_change') {
      fetchGameState()
    }
  }

  ws.onerror = (error) => {
    console.error('WebSocket 错误:', error)
  }

  ws.onclose = () => {
    console.log('WebSocket 已断开')
  }
}

async function fetchGameState() {
  try {
    const response = await fetch(`${API_BASE}/api/game/${gameId.value}`)
    const data = await response.json()
    if (data.success) {
      gameState.value = data.state
    }
  } catch (error) {
    console.error('获取游戏状态失败:', error)
  }
}

async function nextPhase() {
  try {
    const response = await fetch(`${API_BASE}/api/game/${gameId.value}/next`, {
      method: 'POST'
    })
    const data = await response.json()
    if (data.success) {
      gameState.value = data.state
    }
  } catch (error) {
    console.error('推进游戏失败:', error)
  }
}

async function autoRun() {
  try {
    await fetch(`${API_BASE}/api/game/${gameId.value}/auto-run`, {
      method: 'POST'
    })
  } catch (error) {
    console.error('自动运行失败:', error)
  }
}

onUnmounted(() => {
  if (ws) {
    ws.close()
  }
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
}
</style>
