import { BaseAgent } from './base.js'

/**
 * 狼人智体
 */
export class WerewolfAgent extends BaseAgent {
  constructor(playerId, ollamaConfig) {
    super(playerId, '狼人', ollamaConfig)
    this.teammates = []
  }

  /**
   * 选择击杀目标
   */
  async chooseKillTarget(targets, teammates, gameState) {
    this.teammates = teammates

    const prompt = `你是玩家${this.playerId}，你的真实身份是【狼人】。
你的狼人同伴是: ${teammates.join(', ')}

现在是夜晚，你需要选择一个击杀目标。

可选目标: ${targets.join(', ')}
游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

你的记忆:
${this.getMemoryContext()}

策略建议:
1. 优先击杀可能是预言家或女巫的玩家
2. 避免击杀发言混乱、容易被怀疑的玩家（可以利用他们）
3. 考虑击杀发言有逻辑、可能带领好人的玩家

请选择一个玩家ID作为击杀目标，只回复数字:`

    const response = await this.callLLM(prompt)
    const target = this.parsePlayerId(response, targets)

    if (target) {
      this.addMemory(`[夜晚行动] 选择击杀玩家${target}`)
    }

    return target
  }

  /**
   * 发言 - 伪装成好人
   */
  async makeSpeech(gameState, previousSpeeches) {
    const speechesText = previousSpeeches
      .map(s => `玩家${s.playerId}: ${s.content}`)
      .join('\n')

    const prompt = `你是玩家${this.playerId}，你的真实身份是【狼人】，但你需要伪装成好人。
你的狼人同伴是: ${this.teammates.join(', ')}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}
- 已死亡玩家: ${JSON.stringify(gameState.deadPlayers)}

之前的发言:
${speechesText}

你的记忆:
${this.getMemoryContext()}

发言策略:
1. 伪装成平民或神职（但不要太高调）
2. 分析场上局势，但避免分析太准确
3. 可以适当怀疑其他好人，引导投票方向
4. 保护你的狼人同伴，但不要太明显
5. 表现得像一个关心好人阵营的玩家

请发言（100字以内，自然真实）:`

    const response = await this.callLLM(prompt)
    this.addMemory(`[发言] ${response}`)
    return response
  }

  /**
   * 投票 - 票好人，保护同伴
   */
  async vote(targets, speeches, gameState) {
    const nonWolfTargets = targets.filter(t => !this.teammates.includes(t))
    const voteTargets = nonWolfTargets.length > 0 ? nonWolfTargets : targets

    const speechesText = speeches
      .map(s => `玩家${s.playerId}: ${s.content}`)
      .join('\n')

    const prompt = `你是玩家${this.playerId}，你的真实身份是【狼人】。
你的狼人同伴是: ${this.teammates.join(', ')}

现在需要投票。

可投票目标: ${voteTargets.join(', ')}
今天的发言:
${speechesText}

游戏状态:
- 当前回合: ${gameState.round}
- 存活玩家: ${gameState.alivePlayers.join(', ')}

你的记忆:
${this.getMemoryContext()}

投票策略:
1. 绝对不要投你的狼人同伴
2. 优先投可能是预言家或女巫的玩家
3. 投那些对你们有威胁的玩家
4. 可以跟随其他人的投票，不要太突出

请选择一个玩家ID投票，只回复数字:`

    const response = await this.callLLM(prompt)
    const target = this.parsePlayerId(response, voteTargets)

    if (target) {
      this.addMemory(`[投票] 投给玩家${target}`)
    }

    return target
  }
}
