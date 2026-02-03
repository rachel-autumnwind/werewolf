import { BaseAgent } from './base.js'

/**
 * 预言家智体
 */
export class SeerAgent extends BaseAgent {
  constructor(playerId, ollamaConfig) {
    super(playerId, '预言家', ollamaConfig)
    this.checkResults = {}
  }

  /**
   * 选择查验目标
   */
  async chooseCheckTarget(targets, previousChecks, gameState) {
    const unchecked = targets.filter(t => !(t in previousChecks))
    const checkTargets = unchecked.length > 0 ? unchecked : targets

    const prompt = `你是玩家${this.playerId}，你的身份是【预言家】。
现在是夜晚，你需要选择一个玩家查验身份。

可查验目标: ${checkTargets.join(', ')}
已查验结果: ${this.formatCheckResults()}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

你的记忆:
${this.getMemoryContext()}

查验策略:
1. 优先查验发言可疑的玩家
2. 查验那些影响力大的玩家
3. 不要重复查验已知身份的玩家

请选择一个玩家ID查验，只回复数字:`

    const response = await this.callLLM(prompt)
    const target = this.parsePlayerId(response, checkTargets)

    if (target) {
      this.addMemory(`[夜晚行动] 选择查验玩家${target}`)
    }

    return target
  }

  /**
   * 接收查验结果
   */
  async receiveCheckResult(playerId, isWerewolf) {
    this.checkResults[playerId] = isWerewolf
    const result = isWerewolf ? '狼人' : '好人'
    this.addMemory(`[查验结果] 玩家${playerId}是${result}`)
  }

  /**
   * 格式化查验结果
   */
  formatCheckResults() {
    if (Object.keys(this.checkResults).length === 0) {
      return '暂无'
    }
    return Object.entries(this.checkResults)
      .map(([pid, isWolf]) => `玩家${pid}: ${isWolf ? '狼人' : '好人'}`)
      .join(', ')
  }

  /**
   * 发言 - 决定是否跳身份
   */
  async makeSpeech(gameState, previousSpeeches) {
    const speechesText = previousSpeeches
      .map(s => `玩家${s.playerId}: ${s.content}`)
      .join('\n')

    const knownWolves = Object.entries(this.checkResults)
      .filter(([_, isWolf]) => isWolf)
      .map(([pid, _]) => pid)

    const prompt = `你是玩家${this.playerId}，你的身份是【预言家】。

你的查验结果:
${this.formatCheckResults()}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

之前的发言:
${speechesText}

你的记忆:
${this.getMemoryContext()}

发言策略:
1. 如果查到狼人，考虑是否公开身份带领好人投票
2. 如果还没查到狼人，可以选择潜水或者跳身份
3. 跳身份时要公布查验结果，让好人相信你
4. 注意保护自己，狼人会想杀你
5. 如果有人冒充预言家，要站出来对跳

请发言（100字以内）:`

    const response = await this.callLLM(prompt)
    this.addMemory(`[发言] ${response}`)
    return response
  }

  /**
   * 投票 - 优先投已知狼人
   */
  async vote(targets, speeches, gameState) {
    const knownWolves = Object.entries(this.checkResults)
      .filter(([_, isWolf]) => isWolf)
      .map(([pid, _]) => parseInt(pid))
      .filter(pid => targets.includes(pid))

    const speechesText = speeches
      .map(s => `玩家${s.playerId}: ${s.content}`)
      .join('\n')

    const prompt = `你是玩家${this.playerId}，你的身份是【预言家】。

你的查验结果:
${this.formatCheckResults()}

可投票目标: ${targets.join(', ')}
已知狼人（在存活玩家中）: ${knownWolves.length > 0 ? knownWolves.join(', ') : '暂无'}

今天的发言:
${speechesText}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}

你的记忆:
${this.getMemoryContext()}

投票策略:
1. 如果有已知狼人，必须投他
2. 如果没有已知狼人，投发言最可疑的玩家
3. 不要投已验证的好人

请选择一个玩家ID投票，只回复数字:`

    const response = await this.callLLM(prompt)

    // 如果有已知狼人，优先投
    if (knownWolves.length > 0) {
      return knownWolves[0]
    }

    const target = this.parsePlayerId(response, targets)

    if (target) {
      this.addMemory(`[投票] 投给玩家${target}`)
    }

    return target
  }
}
