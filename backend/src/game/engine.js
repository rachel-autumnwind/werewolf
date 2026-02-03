import { RoleType, Camp, Roles, createPlayer, isWerewolf, isVillager } from './roles.js'
import { GamePhase, getNextPhase } from './phases.js'

/**
 * 游戏引擎
 */
export class GameEngine {
  constructor(gameId) {
    this.gameId = gameId
    this.state = {
      round: 0,
      phase: GamePhase.WAITING,
      players: [],
      // 当晚状态
      nightKillTarget: null,
      nightSaved: false,
      nightPoisonTarget: null,
      // 女巫药水
      witchPotions: { hasAntidote: true, hasPoison: true },
      // 预言家查验记录
      seerChecks: {},
      // 投票记录
      votes: {},
      voteResult: null,
      // 发言记录
      speeches: [],
      // 游戏事件
      events: [],
      // 游戏结果
      winner: null
    }
    this.agents = {}
    this.eventCallbacks = []
  }

  /**
   * 初始化游戏 - 7人局标准配置
   */
  setupGame(numPlayers = 7) {
    const roleTypes = [
      RoleType.WEREWOLF, RoleType.WEREWOLF,
      RoleType.SEER,
      RoleType.WITCH,
      RoleType.VILLAGER, RoleType.VILLAGER, RoleType.VILLAGER
    ]

    // 随机打乱角色
    this.shuffle(roleTypes)

    // 创建玩家
    this.state.players = roleTypes.map((roleType, i) => createPlayer(i + 1, roleType))

    this.addEvent('game_setup', `游戏初始化完成，共${numPlayers}名玩家`)
    return this.state
  }

  /**
   * 注册AI智体
   */
  registerAgent(playerId, agent) {
    this.agents[playerId] = agent
  }

  /**
   * 注册事件回调
   */
  onEvent(callback) {
    this.eventCallbacks.push(callback)
  }

  /**
   * 添加游戏事件
   */
  addEvent(eventType, message, data = {}) {
    const event = {
      round: this.state.round,
      phase: this.state.phase,
      eventType,
      message,
      data,
      timestamp: Date.now()
    }
    this.state.events.push(event)

    // 触发回调
    this.eventCallbacks.forEach(cb => cb(event))
    return event
  }

  /**
   * 获取存活玩家
   */
  getAlivePlayers() {
    return this.state.players.filter(p => p.isAlive)
  }

  /**
   * 根据角色获取玩家
   */
  getPlayersByRole(roleType) {
    return this.state.players.filter(p => p.role.type === roleType && p.isAlive)
  }

  /**
   * 获取玩家
   */
  getPlayer(playerId) {
    return this.state.players.find(p => p.id === playerId)
  }

  /**
   * 检查游戏是否结束
   */
  checkGameOver() {
    const aliveWerewolves = this.getAlivePlayers().filter(p => isWerewolf(p)).length
    const aliveVillagers = this.getAlivePlayers().filter(p => isVillager(p)).length

    if (aliveWerewolves === 0) {
      return Camp.VILLAGER
    }
    if (aliveWerewolves >= aliveVillagers) {
      return Camp.WEREWOLF
    }
    return null
  }

  /**
   * 击杀玩家
   */
  killPlayer(playerId, reason) {
    const player = this.getPlayer(playerId)
    if (player && player.isAlive) {
      player.isAlive = false
      this.addEvent('death', `玩家${playerId}死亡: ${reason}`, {
        playerId,
        role: player.role.type,
        reason
      })
      return true
    }
    return false
  }

  /**
   * 推进到下一阶段
   */
  async nextPhase() {
    const currentPhase = this.state.phase

    // 检查游戏是否结束
    const winner = this.checkGameOver()
    if (winner) {
      this.state.winner = winner
      this.state.phase = GamePhase.GAME_OVER
      const winnerName = winner === Camp.WEREWOLF ? '狼人' : '好人'
      return {
        phase: GamePhase.GAME_OVER,
        message: `🎉 游戏结束！${winnerName}阵营获胜！`,
        data: { winner }
      }
    }

    // 获取下一阶段
    const hasDeath = this.state.voteResult !== null
    const nextPhase = getNextPhase(currentPhase, hasDeath)
    this.state.phase = nextPhase

    // 执行阶段逻辑
    return await this.executePhase(nextPhase)
  }

  /**
   * 执行阶段逻辑
   */
  async executePhase(phase) {
    const handlers = {
      [GamePhase.NIGHT_START]: () => this.handleNightStart(),
      [GamePhase.WEREWOLF_TURN]: () => this.handleWerewolfTurn(),
      [GamePhase.SEER_TURN]: () => this.handleSeerTurn(),
      [GamePhase.WITCH_TURN]: () => this.handleWitchTurn(),
      [GamePhase.NIGHT_END]: () => this.handleNightEnd(),
      [GamePhase.DAY_START]: () => this.handleDayStart(),
      [GamePhase.ANNOUNCEMENT]: () => this.handleAnnouncement(),
      [GamePhase.SPEECH]: () => this.handleSpeech(),
      [GamePhase.VOTE]: () => this.handleVote(),
      [GamePhase.VOTE_RESULT]: () => this.handleVoteResult(),
      [GamePhase.LAST_WORDS]: () => this.handleLastWords(),
      [GamePhase.DAY_END]: () => this.handleDayEnd()
    }

    const handler = handlers[phase]
    if (handler) {
      return await handler()
    }

    return { phase, message: `阶段: ${phase}` }
  }

  /**
   * 夜晚开始
   */
  async handleNightStart() {
    this.state.round += 1
    this.state.nightKillTarget = null
    this.state.nightSaved = false
    this.state.nightPoisonTarget = null
    this.state.votes = {}
    this.state.voteResult = null

    this.addEvent('night_start', `第${this.state.round}个夜晚降临`)
    return {
      phase: GamePhase.NIGHT_START,
      message: `🌙 第${this.state.round}个夜晚降临，请闭眼...`
    }
  }

  /**
   * 狼人行动
   */
  async handleWerewolfTurn() {
    const werewolves = this.getPlayersByRole(RoleType.WEREWOLF)
    if (werewolves.length === 0) {
      return { phase: GamePhase.WEREWOLF_TURN, message: '狼人已全部死亡' }
    }

    // 获取可击杀目标
    const targets = this.getAlivePlayers().filter(p => !isWerewolf(p))

    let killTarget = null
    for (const wolf of werewolves) {
      const agent = this.agents[wolf.id]
      if (agent) {
        const teammates = werewolves.filter(w => w.id !== wolf.id).map(w => w.id)
        killTarget = await agent.chooseKillTarget(
          targets.map(t => t.id),
          teammates,
          this.getPublicState()
        )
        if (killTarget) break
      }
    }

    if (killTarget === null && targets.length > 0) {
      killTarget = this.randomChoice(targets).id
    }

    this.state.nightKillTarget = killTarget
    this.addEvent('werewolf_kill', `狼人选择击杀玩家${killTarget}`, { target: killTarget })

    return {
      phase: GamePhase.WEREWOLF_TURN,
      message: `🐺 狼人睁眼，选择了目标...`,
      data: { target: killTarget }
    }
  }

  /**
   * 预言家行动
   */
  async handleSeerTurn() {
    const seers = this.getPlayersByRole(RoleType.SEER)
    if (seers.length === 0) {
      return { phase: GamePhase.SEER_TURN, message: '预言家已死亡' }
    }

    const seer = seers[0]
    const agent = this.agents[seer.id]
    const targets = this.getAlivePlayers().filter(p => p.id !== seer.id)

    let checkTarget = null
    if (agent) {
      checkTarget = await agent.chooseCheckTarget(
        targets.map(t => t.id),
        this.state.seerChecks,
        this.getPublicState()
      )
    }

    if (checkTarget === null && targets.length > 0) {
      const unchecked = targets.filter(t => !(t.id in this.state.seerChecks))
      checkTarget = unchecked.length > 0
        ? this.randomChoice(unchecked).id
        : this.randomChoice(targets).id
    }

    if (checkTarget) {
      const targetPlayer = this.getPlayer(checkTarget)
      const isWolf = isWerewolf(targetPlayer)
      this.state.seerChecks[checkTarget] = isWolf

      const resultText = isWolf ? '狼人' : '好人'
      this.addEvent('seer_check', `预言家查验玩家${checkTarget}，结果是${resultText}`, {
        target: checkTarget,
        isWerewolf: isWolf
      })

      if (agent) {
        await agent.receiveCheckResult(checkTarget, isWolf)
      }
    }

    return {
      phase: GamePhase.SEER_TURN,
      message: `🔮 预言家睁眼，查验了一名玩家...`
    }
  }

  /**
   * 女巫行动
   */
  async handleWitchTurn() {
    const witches = this.getPlayersByRole(RoleType.WITCH)
    if (witches.length === 0) {
      return { phase: GamePhase.WITCH_TURN, message: '女巫已死亡' }
    }

    const witch = witches[0]
    const agent = this.agents[witch.id]
    const killedPlayer = this.state.nightKillTarget
    const potions = this.state.witchPotions

    let useAntidote = false
    let poisonTarget = null

    if (agent) {
      // 是否使用解药
      if (potions.hasAntidote && killedPlayer) {
        useAntidote = await agent.decideUseAntidote(killedPlayer, this.getPublicState())
      }

      // 是否使用毒药
      if (potions.hasPoison && !useAntidote) {
        const targets = this.getAlivePlayers().filter(p => p.id !== witch.id)
        poisonTarget = await agent.decideUsePoison(targets.map(t => t.id), this.getPublicState())
      }
    }

    if (useAntidote) {
      this.state.nightSaved = true
      this.state.witchPotions.hasAntidote = false
      this.addEvent('witch_save', `女巫使用解药救了玩家${killedPlayer}`, { savedPlayer: killedPlayer })
    }

    if (poisonTarget) {
      this.state.nightPoisonTarget = poisonTarget
      this.state.witchPotions.hasPoison = false
      this.addEvent('witch_poison', `女巫使用毒药毒杀玩家${poisonTarget}`, { poisonedPlayer: poisonTarget })
    }

    return {
      phase: GamePhase.WITCH_TURN,
      message: `🧙 女巫睁眼，做出了选择...`
    }
  }

  /**
   * 夜晚结束
   */
  async handleNightEnd() {
    const deaths = []

    if (this.state.nightKillTarget && !this.state.nightSaved) {
      this.killPlayer(this.state.nightKillTarget, '被狼人击杀')
      deaths.push(this.state.nightKillTarget)
    }

    if (this.state.nightPoisonTarget) {
      this.killPlayer(this.state.nightPoisonTarget, '被女巫毒杀')
      deaths.push(this.state.nightPoisonTarget)
    }

    this.addEvent('night_end', '夜晚结束', { deaths })

    return {
      phase: GamePhase.NIGHT_END,
      message: '夜晚结束...',
      data: { deaths }
    }
  }

  /**
   * 白天开始
   */
  async handleDayStart() {
    this.addEvent('day_start', `第${this.state.round}天，天亮了`)
    return {
      phase: GamePhase.DAY_START,
      message: `☀️ 天亮了，第${this.state.round}天开始`
    }
  }

  /**
   * 死亡公告
   */
  async handleAnnouncement() {
    const nightDeaths = []
    if (this.state.nightKillTarget && !this.state.nightSaved) {
      nightDeaths.push(this.state.nightKillTarget)
    }
    if (this.state.nightPoisonTarget) {
      nightDeaths.push(this.state.nightPoisonTarget)
    }

    let message
    if (nightDeaths.length > 0) {
      const deathStr = nightDeaths.map(d => `玩家${d}`).join('、')
      message = `☠️ 昨晚，${deathStr}死亡`
    } else {
      message = '🌅 昨晚是平安夜，没有人死亡'
    }

    this.addEvent('announcement', message, { deaths: nightDeaths })

    return {
      phase: GamePhase.ANNOUNCEMENT,
      message,
      data: { deaths: nightDeaths }
    }
  }

  /**
   * 发言阶段
   */
  async handleSpeech() {
    const alivePlayers = this.getAlivePlayers()
    this.shuffle(alivePlayers)

    this.state.speeches = []

    for (const player of alivePlayers) {
      const agent = this.agents[player.id]
      let speech = ''

      if (agent) {
        speech = await agent.makeSpeech(this.getPublicState(), this.state.speeches)
      } else {
        speech = `我是玩家${player.id}，我觉得我们需要仔细分析。`
      }

      const speechRecord = { playerId: player.id, content: speech }
      this.state.speeches.push(speechRecord)
      this.addEvent('speech', `玩家${player.id}发言`, speechRecord)
    }

    return {
      phase: GamePhase.SPEECH,
      message: '💬 发言阶段结束',
      data: { speeches: this.state.speeches }
    }
  }

  /**
   * 投票阶段
   */
  async handleVote() {
    const alivePlayers = this.getAlivePlayers()
    this.state.votes = {}

    for (const player of alivePlayers) {
      const agent = this.agents[player.id]
      const targets = alivePlayers.filter(p => p.id !== player.id).map(p => p.id)

      let voteTarget = null
      if (agent) {
        voteTarget = await agent.vote(targets, this.state.speeches, this.getPublicState())
      }

      if (voteTarget === null) {
        voteTarget = this.randomChoice(targets)
      }

      this.state.votes[player.id] = voteTarget
      this.addEvent('vote', `玩家${player.id}投票给玩家${voteTarget}`, {
        voter: player.id,
        target: voteTarget
      })
    }

    return {
      phase: GamePhase.VOTE,
      message: '🗳️ 投票阶段结束',
      data: { votes: this.state.votes }
    }
  }

  /**
   * 投票结果
   */
  async handleVoteResult() {
    const voteCount = {}
    for (const target of Object.values(this.state.votes)) {
      voteCount[target] = (voteCount[target] || 0) + 1
    }

    const maxVotes = Math.max(...Object.values(voteCount), 0)
    const topPlayers = Object.entries(voteCount)
      .filter(([_, count]) => count === maxVotes)
      .map(([pid, _]) => parseInt(pid))

    let message
    if (topPlayers.length === 1) {
      const eliminated = topPlayers[0]
      this.state.voteResult = eliminated
      this.killPlayer(eliminated, '被投票出局')
      message = `⚖️ 玩家${eliminated}以${maxVotes}票被投出`
    } else {
      this.state.voteResult = null
      message = `⚖️ 平票！玩家${topPlayers.join('、')}各${maxVotes}票，无人出局`
    }

    this.addEvent('vote_result', message, { voteCount, eliminated: this.state.voteResult })

    return {
      phase: GamePhase.VOTE_RESULT,
      message,
      data: { voteCount, eliminated: this.state.voteResult }
    }
  }

  /**
   * 遗言
   */
  async handleLastWords() {
    if (this.state.voteResult === null) {
      return { phase: GamePhase.LAST_WORDS, message: '无人发表遗言' }
    }

    const player = this.getPlayer(this.state.voteResult)
    const agent = this.agents[this.state.voteResult]

    let lastWords = ''
    if (agent) {
      lastWords = await agent.makeLastWords(this.getPublicState())
    } else {
      lastWords = `我是${player.role.name}，希望好人能赢。`
    }

    this.addEvent('last_words', `玩家${this.state.voteResult}的遗言`, {
      playerId: this.state.voteResult,
      role: player.role.type,
      content: lastWords
    })

    return {
      phase: GamePhase.LAST_WORDS,
      message: `📜 玩家${this.state.voteResult}(${player.role.name})的遗言: ${lastWords}`,
      data: { playerId: this.state.voteResult, content: lastWords }
    }
  }

  /**
   * 白天结束
   */
  async handleDayEnd() {
    this.addEvent('day_end', `第${this.state.round}天结束`)
    return {
      phase: GamePhase.DAY_END,
      message: `🌆 第${this.state.round}天结束，夜幕即将降临...`
    }
  }

  /**
   * 获取公开的游戏状态
   */
  getPublicState() {
    return {
      round: this.state.round,
      phase: this.state.phase,
      alivePlayers: this.getAlivePlayers().map(p => p.id),
      deadPlayers: this.state.players
        .filter(p => !p.isAlive)
        .map(p => ({ id: p.id, role: p.role.type })),
      speeches: this.state.speeches,
      events: this.state.events.slice(-20).map(e => ({
        type: e.eventType,
        message: e.message
      }))
    }
  }

  /**
   * 获取完整游戏状态
   */
  getFullState() {
    return { ...this.state, gameId: this.gameId }
  }

  // 工具方法
  shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]]
    }
    return array
  }

  randomChoice(array) {
    return array[Math.floor(Math.random() * array.length)]
  }
}
