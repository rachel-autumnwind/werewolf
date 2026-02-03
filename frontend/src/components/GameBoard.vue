<template>
  <div class="game-board">
    <!-- 游戏控制面板 -->
    <div class="bg-gray-800 rounded-lg p-4 mb-6">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-2xl font-bold">{{ phaseText }}</div>
          <div class="text-gray-400">第 {{ gameState.round }} 回合</div>
        </div>
        <div class="flex gap-2">
          <button
            @click="$emit('next-phase')"
            :disabled="gameState.phase === 'game_over'"
            class="bg-green-600 hover:bg-green-700 px-4 py-2 rounded disabled:opacity-50"
          >
            下一阶段
          </button>
          <button
            @click="$emit('auto-run')"
            :disabled="gameState.phase === 'game_over'"
            class="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded disabled:opacity-50"
          >
            自动运行
          </button>
        </div>
      </div>
    </div>

    <!-- 玩家卡片 -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <div
        v-for="player in gameState.players"
        :key="player.id"
        class="bg-gray-800 rounded-lg p-4"
        :class="{
          'opacity-50': !player.isAlive,
          'ring-2 ring-red-500': player.role.camp === 'werewolf',
          'ring-2 ring-blue-500': player.role.camp === 'villager'
        }"
      >
        <div class="text-center">
          <div class="text-3xl mb-2">{{ getRoleEmoji(player.role.type) }}</div>
          <div class="font-bold">玩家 {{ player.id }}</div>
          <div class="text-sm text-gray-400">{{ player.role.name }}</div>
          <div class="mt-2">
            <span
              class="px-2 py-1 rounded text-xs"
              :class="player.isAlive ? 'bg-green-600' : 'bg-red-600'"
            >
              {{ player.isAlive ? '存活' : '死亡' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 游戏结果 -->
    <div v-if="gameState.winner" class="bg-yellow-600 rounded-lg p-6 mb-6 text-center">
      <div class="text-3xl font-bold mb-2">
        🎉 {{ gameState.winner === 'werewolf' ? '狼人' : '好人' }}阵营获胜！
      </div>
    </div>

    <!-- 发言区域 -->
    <div v-if="gameState.speeches && gameState.speeches.length > 0" class="bg-gray-800 rounded-lg p-4 mb-6">
      <h3 class="text-xl font-bold mb-4">💬 本轮发言</h3>
      <div class="space-y-3">
        <div
          v-for="speech in gameState.speeches"
          :key="speech.playerId"
          class="bg-gray-700 rounded-lg p-4"
        >
          <div class="flex items-start gap-3">
            <div class="text-2xl">{{ getRoleEmoji(getPlayer(speech.playerId)?.role.type) }}</div>
            <div class="flex-1">
              <div class="font-bold mb-1">
                玩家 {{ speech.playerId }}
                <span class="text-gray-400 text-sm">({{ getPlayer(speech.playerId)?.role.name }})</span>
              </div>
              <div class="text-gray-300">{{ speech.content }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 投票详情 -->
    <div v-if="gameState.votes && Object.keys(gameState.votes).length > 0" class="bg-gray-800 rounded-lg p-4 mb-6">
      <h3 class="text-xl font-bold mb-4">🗳️ 投票详情</h3>
      <div class="grid grid-cols-2 gap-3">
        <div
          v-for="[voter, target] in Object.entries(gameState.votes)"
          :key="voter"
          class="bg-gray-700 rounded p-3"
        >
          <div class="flex items-center justify-between">
            <span>
              {{ getRoleEmoji(getPlayer(parseInt(voter))?.role.type) }}
              玩家 {{ voter }}
            </span>
            <span class="text-gray-400">→</span>
            <span>
              {{ getRoleEmoji(getPlayer(target)?.role.type) }}
              玩家 {{ target }}
            </span>
          </div>
        </div>
      </div>

      <!-- 票数统计 -->
      <div class="mt-4 pt-4 border-t border-gray-600">
        <h4 class="font-bold mb-2">票数统计</h4>
        <div class="flex flex-wrap gap-2">
          <div
            v-for="[playerId, count] in voteCount"
            :key="playerId"
            class="bg-gray-600 rounded px-3 py-1"
          >
            {{ getRoleEmoji(getPlayer(parseInt(playerId))?.role.type) }}
            玩家 {{ playerId }}: <span class="font-bold text-yellow-400">{{ count }} 票</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 事件日志 -->
    <div class="bg-gray-800 rounded-lg p-4">
      <h3 class="text-xl font-bold mb-4">📜 游戏日志</h3>
      <div class="space-y-2 max-h-96 overflow-y-auto">
        <div
          v-for="(event, index) in reversedEvents"
          :key="index"
          class="rounded p-3"
          :class="getEventClass(event.eventType)"
        >
          <div class="flex items-start gap-2">
            <span class="text-gray-400 text-sm whitespace-nowrap">
              {{ formatPhase(event.phase) }}
            </span>
            <div class="flex-1">
              <div class="font-medium">{{ event.message }}</div>
              <!-- 发言事件详情 -->
              <div v-if="event.eventType === 'speech' && event.data.content" class="mt-2 text-sm text-gray-300 bg-gray-800 rounded p-2">
                "{{ event.data.content }}"
              </div>
              <!-- 遗言详情 -->
              <div v-if="event.eventType === 'last_words' && event.data.content" class="mt-2 text-sm text-gray-300 bg-gray-800 rounded p-2">
                "{{ event.data.content }}"
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  gameState: Object,
  events: Array
})

defineEmits(['next-phase', 'auto-run'])

const phaseText = computed(() => {
  const phaseMap = {
    waiting: '等待开始',
    night_start: '🌙 夜晚降临',
    werewolf_turn: '🐺 狼人行动',
    seer_turn: '🔮 预言家查验',
    witch_turn: '🧙 女巫行动',
    night_end: '夜晚结束',
    day_start: '☀️ 天亮了',
    announcement: '☠️ 死亡公告',
    speech: '💬 发言阶段',
    vote: '🗳️ 投票阶段',
    vote_result: '⚖️ 投票结果',
    last_words: '📜 遗言',
    day_end: '白天结束',
    game_over: '🎮 游戏结束'
  }
  return phaseMap[props.gameState?.phase] || props.gameState?.phase
})

const reversedEvents = computed(() => {
  return [...props.events].reverse()
})

const voteCount = computed(() => {
  if (!props.gameState.votes) return []

  const counts = {}
  Object.values(props.gameState.votes).forEach(target => {
    counts[target] = (counts[target] || 0) + 1
  })

  return Object.entries(counts).sort((a, b) => b[1] - a[1])
})

function getPlayer(playerId) {
  return props.gameState.players?.find(p => p.id === playerId)
}

function getRoleEmoji(roleType) {
  const emojiMap = {
    werewolf: '🐺',
    seer: '🔮',
    witch: '🧙',
    villager: '👤'
  }
  return emojiMap[roleType] || '❓'
}

function formatPhase(phase) {
  const phaseMap = {
    night_start: '夜晚',
    werewolf_turn: '狼人',
    seer_turn: '预言家',
    witch_turn: '女巫',
    day_start: '白天',
    announcement: '公告',
    speech: '发言',
    vote: '投票',
    vote_result: '结果',
    last_words: '遗言'
  }
  return phaseMap[phase] || phase
}

function getEventClass(eventType) {
  const classMap = {
    death: 'bg-red-900',
    speech: 'bg-blue-900',
    vote: 'bg-purple-900',
    vote_result: 'bg-yellow-900',
    last_words: 'bg-gray-900',
    werewolf_kill: 'bg-red-800',
    seer_check: 'bg-blue-800',
    witch_save: 'bg-green-800',
    witch_poison: 'bg-red-800'
  }
  return classMap[eventType] || 'bg-gray-700'
}
</script>

<style scoped>
.game-board {
  max-width: 1200px;
  margin: 0 auto;
}
</style>
