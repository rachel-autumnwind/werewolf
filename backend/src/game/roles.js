/**
 * 角色类型
 */
export const RoleType = {
  WEREWOLF: 'werewolf',   // 狼人
  SEER: 'seer',           // 预言家
  WITCH: 'witch',         // 女巫
  VILLAGER: 'villager'    // 平民
}

/**
 * 阵营
 */
export const Camp = {
  WEREWOLF: 'werewolf',   // 狼人阵营
  VILLAGER: 'villager'    // 好人阵营
}

/**
 * 角色定义
 */
export const Roles = {
  [RoleType.WEREWOLF]: {
    type: RoleType.WEREWOLF,
    camp: Camp.WEREWOLF,
    name: '狼人',
    description: '夜晚可以与同伴协商击杀一名玩家，白天需要伪装成好人'
  },
  [RoleType.SEER]: {
    type: RoleType.SEER,
    camp: Camp.VILLAGER,
    name: '预言家',
    description: '每晚可以查验一名玩家的身份（好人/狼人）'
  },
  [RoleType.WITCH]: {
    type: RoleType.WITCH,
    camp: Camp.VILLAGER,
    name: '女巫',
    description: '拥有一瓶解药和一瓶毒药，解药可以救活当晚被杀的人，毒药可以毒死一名玩家'
  },
  [RoleType.VILLAGER]: {
    type: RoleType.VILLAGER,
    camp: Camp.VILLAGER,
    name: '平民',
    description: '没有特殊能力，通过发言和投票帮助好人阵营获胜'
  }
}

/**
 * 创建玩家
 */
export function createPlayer(id, roleType) {
  const role = Roles[roleType]
  return {
    id,
    role,
    isAlive: true,
    isProtected: false
  }
}

/**
 * 判断是否是狼人
 */
export function isWerewolf(player) {
  return player.role.camp === Camp.WEREWOLF
}

/**
 * 判断是否是好人
 */
export function isVillager(player) {
  return player.role.camp === Camp.VILLAGER
}
