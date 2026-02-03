/**
 * 游戏阶段
 */
export const GamePhase = {
  WAITING: 'waiting',
  NIGHT_START: 'night_start',
  WEREWOLF_TURN: 'werewolf_turn',
  SEER_TURN: 'seer_turn',
  WITCH_TURN: 'witch_turn',
  NIGHT_END: 'night_end',
  DAY_START: 'day_start',
  ANNOUNCEMENT: 'announcement',
  SPEECH: 'speech',
  VOTE: 'vote',
  VOTE_RESULT: 'vote_result',
  LAST_WORDS: 'last_words',
  DAY_END: 'day_end',
  GAME_OVER: 'game_over'
}

/**
 * 夜晚阶段顺序
 */
const NIGHT_PHASES = [
  GamePhase.NIGHT_START,
  GamePhase.WEREWOLF_TURN,
  GamePhase.SEER_TURN,
  GamePhase.WITCH_TURN,
  GamePhase.NIGHT_END
]

/**
 * 白天阶段顺序
 */
const DAY_PHASES = [
  GamePhase.DAY_START,
  GamePhase.ANNOUNCEMENT,
  GamePhase.SPEECH,
  GamePhase.VOTE,
  GamePhase.VOTE_RESULT,
  GamePhase.LAST_WORDS,
  GamePhase.DAY_END
]

/**
 * 获取下一个阶段
 */
export function getNextPhase(currentPhase, hasDeath = false) {
  if (currentPhase === GamePhase.WAITING) {
    return GamePhase.NIGHT_START
  }

  if (currentPhase === GamePhase.GAME_OVER) {
    return GamePhase.GAME_OVER
  }

  // 夜晚阶段流转
  if (NIGHT_PHASES.includes(currentPhase)) {
    const idx = NIGHT_PHASES.indexOf(currentPhase)
    if (idx < NIGHT_PHASES.length - 1) {
      return NIGHT_PHASES[idx + 1]
    }
    return GamePhase.DAY_START
  }

  // 白天阶段流转
  if (DAY_PHASES.includes(currentPhase)) {
    const idx = DAY_PHASES.indexOf(currentPhase)

    // 投票结果后，如果有人死亡则进入遗言阶段，否则跳过
    if (currentPhase === GamePhase.VOTE_RESULT) {
      return hasDeath ? GamePhase.LAST_WORDS : GamePhase.DAY_END
    }

    if (idx < DAY_PHASES.length - 1) {
      return DAY_PHASES[idx + 1]
    }
    return GamePhase.NIGHT_START
  }

  return GamePhase.NIGHT_START
}
