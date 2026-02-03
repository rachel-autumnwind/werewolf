import { BaseAgent } from './base.js'

/**
 * 女巫智体
 */
export class WitchAgent extends BaseAgent {
  constructor(playerId, ollamaConfig) {
    super(playerId, '女巫', ollamaConfig)
    this.hasAntidote = true
    this.hasPoison = true
    this.savedPlayer = null
    this.poisonedPlayer = null
  }

  /**
   * 决定是否使用解药
   */
  async decideUseAntidote(killedPlayerId, gameState) {
    if (!this.hasAntidote) {
      return false
    }

    const prompt = `你是玩家${this.playerId}，你的身份是【女巫】。
你有一瓶解药（只能用一次）。

今晚被狼人杀死的是: 玩家${killedPlayerId}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

你的记忆:
${this.getMemoryContext()}

决策建议:
1. 第一晚通常建议救人（除非被杀的是自己）
2. 如果被杀的玩家发言像神职，考虑救
3. 如果被杀的玩家发言可疑，可以不救
4. 解药只有一瓶，要谨慎使用
5. 如果被杀的是自己，通常建议自救

请决定是否使用解药救玩家${killedPlayerId}，回复"是"或"否":`

    const response = await this.callLLM(prompt)
    const useAntidote = response.includes('是') || response.toLowerCase().includes('yes') || response.includes('救')

    if (useAntidote) {
      this.hasAntidote = false
      this.savedPlayer = killedPlayerId
      this.addMemory(`[夜晚行动] 使用解药救了玩家${killedPlayerId}`)
    }

    return useAntidote
  }

  /**
   * 决定是否使用毒药
   */
  async decideUsePoison(targets, gameState) {
    if (!this.hasPoison) {
      return null
    }

    const prompt = `你是玩家${this.playerId}，你的身份是【女巫】。
你有一瓶毒药（只能用一次）。

可毒杀目标: ${targets.join(', ')}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

你的记忆:
${this.getMemoryContext()}

决策建议:
1. 第一晚通常不建议使用毒药（信息太少）
2. 如果有玩家发言非常像狼人，可以考虑毒
3. 毒药只有一瓶，要确保毒到狼人
4. 如果不确定，可以选择不使用

请决定是否使用毒药。如果使用，回复要毒杀的玩家ID数字；如果不使用，回复"不使用":`

    const response = await this.callLLM(prompt)

    if (response.includes('不') || response.toLowerCase().includes('no')) {
      return null
    }

    const target = this.parsePlayerId(response, targets)

    if (target) {
      this.hasPoison = false
      this.poisonedPlayer = target
      this.addMemory(`[夜晚行动] 使用毒药毒杀玩家${target}`)
    }

    return target
  }

  /**
   * 发言
   */
  async makeSpeech(gameState, previousSpeeches) {
    const speechesText = previousSpeeches
      .map(s => `玩家${s.playerId}: ${s.content}`)
      .join('\n')

    const potionStatus = []
    if (this.hasAntidote) {
      potionStatus.push('解药未使用')
    } else {
      potionStatus.push(`解药已用（救了玩家${this.savedPlayer}）`)
    }
    if (this.hasPoison) {
      potionStatus.push('毒药未使用')
    } else {
      potionStatus.push(`毒药已用（毒了玩家${this.poisonedPlayer}）`)
    }

    const prompt = `你是玩家${this.playerId}，你的身份是【女巫】。

你的药水状态: ${potionStatus.join(', ')}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

之前的发言:
${speechesText}

你的记忆:
${this.getMemoryContext()}

发言策略:
1. 女巫通常不需要第一时间跳身份
2. 可以选择潜水，分析场上局势
3. 如果有人被救，可以选择性透露信息
4. 如果毒错了人，要想办法解释
5. 关键时刻可以跳身份自证

请发言（100字以内）:`

    const response = await this.callLLM(prompt)
    this.addMemory(`[发言] ${response}`)
    return response
  }

  /**
   * 投票
   */
  async vote(targets, speeches, gameState) {
    const speechesText = speeches
      .map(s => `玩家${s.playerId}: ${s.content}`)
      .join('\n')

    const prompt = `你是玩家${this.playerId}，你的身份是【女巫】。

可投票目标: ${targets.join(', ')}

今天的发言:
${speechesText}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}

你的记忆:
${this.getMemoryContext()}

投票策略:
1. 分析发言，找出最可疑的玩家
2. 如果有预言家跳身份并指认狼人，考虑跟票
3. 如果你毒过某人但他没死，说明被救了，那人可能是狼人
4. 相信自己的判断

请选择一个玩家ID投票，只回复数字:`

    const response = await this.callLLM(prompt)
    const target = this.parsePlayerId(response, targets)

    if (target) {
      this.addMemory(`[投票] 投给玩家${target}`)
    }

    return target
  }
}
