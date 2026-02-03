import { BaseAgent } from './base.js'

/**
 * 平民智体
 */
export class VillagerAgent extends BaseAgent {
  constructor(playerId, ollamaConfig) {
    super(playerId, '平民', ollamaConfig)
  }

  /**
   * 发言
   */
  async makeSpeech(gameState, previousSpeeches) {
    const speechesText = previousSpeeches
      .map(s => `玩家${s.playerId}: ${s.content}`)
      .join('\n')

    const prompt = `你是玩家${this.playerId}，你的身份是【平民】。
你没有特殊能力，但你需要通过分析发言找出狼人。

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

之前的发言:
${speechesText}

你的记忆:
${this.getMemoryContext()}

发言策略:
1. 分析其他玩家的发言，找出逻辑漏洞
2. 如果有预言家跳身份，考虑是否相信
3. 可以表达自己的怀疑对象
4. 不要随意冒充神职，容易被狼人利用
5. 积极参与讨论，帮助好人阵营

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

    const prompt = `你是玩家${this.playerId}，你的身份是【平民】。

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
2. 如果有预言家指认狼人，考虑跟票
3. 注意那些发言闪躲、逻辑混乱的玩家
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
