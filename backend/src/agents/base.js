import { Ollama } from '@langchain/community/llms/ollama'

/**
 * AI智体基类
 */
export class BaseAgent {
  constructor(playerId, roleName, ollamaConfig = {}) {
    this.playerId = playerId
    this.roleName = roleName

    // 初始化 Ollama LLM
    this.llm = new Ollama({
      baseUrl: ollamaConfig.baseUrl || 'http://localhost:11434',
      model: ollamaConfig.model || 'llama2',
      temperature: 0.7
    })

    // 记忆系统
    this.memory = []
    this.knownInfo = {}
  }

  /**
   * 添加记忆
   */
  addMemory(content) {
    this.memory.push(content)
  }

  /**
   * 获取最近的记忆
   */
  getMemoryContext(lastN = 10) {
    const recent = this.memory.slice(-lastN)
    return recent.join('\n')
  }

  /**
   * 调用LLM
   */
  async callLLM(prompt) {
    try {
      const response = await this.llm.invoke(prompt)
      return response.trim()
    } catch (error) {
      console.error(`LLM调用失败:`, error)
      return ''
    }
  }

  /**
   * 从文本中解析玩家ID
   */
  parsePlayerId(text, candidates) {
    const numbers = text.match(/\d+/g)
    if (numbers) {
      for (const numStr of numbers) {
        const num = parseInt(numStr)
        if (candidates.includes(num)) {
          return num
        }
      }
    }
    return candidates.length > 0 ? candidates[0] : null
  }

  /**
   * 发言（子类实现）
   */
  async makeSpeech(gameState, previousSpeeches) {
    throw new Error('makeSpeech must be implemented by subclass')
  }

  /**
   * 投票（子类实现）
   */
  async vote(targets, speeches, gameState) {
    throw new Error('vote must be implemented by subclass')
  }

  /**
   * 遗言
   */
  async makeLastWords(gameState) {
    const prompt = `你是玩家${this.playerId}，角色是${this.roleName}。
你被投票出局了，现在需要发表遗言。

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}

你的记忆:
${this.getMemoryContext()}

请发表你的遗言（50字以内，真诚简洁）:`

    const response = await this.callLLM(prompt)
    this.addMemory(`[遗言] ${response}`)
    return response
  }
}
