import { reactive, watch } from 'vue'

// 从localStorage加载数据
const loadFromStorage = (key, defaultValue) => {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : defaultValue
  } catch {
    return defaultValue
  }
}

// 保存到localStorage
const saveToStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.error('Failed to save to localStorage:', e)
  }
}

// 密码学安全的随机数生成器
const cryptoRandom = () => {
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return array[0] / (0xFFFFFFFF + 1)
}

// Fisher-Yates (Knuth) 洗牌算法 - 数学证明完全均匀
const fisherYatesShuffle = (array) => {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    // 使用密码学安全的随机数
    const j = Math.floor(cryptoRandom() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// 默认奖项配置
const defaultPrizes = [
  { id: 1, name: '特等奖', count: 1, color: '#ff0000' },
  { id: 2, name: '一等奖', count: 2, color: '#ff4444' },
  { id: 3, name: '二等奖', count: 3, color: '#ff6666' },
  { id: 4, name: '三等奖', count: 5, color: '#ff8888' },
  { id: 5, name: '四等奖', count: 8, color: '#ffaaaa' },
  { id: 6, name: '五等奖', count: 10, color: '#ffcccc' }
]

// 默认团队配置
const defaultTeams = [
  { id: 1, name: '团队1', weight: 1 },
  { id: 2, name: '团队2', weight: 1 },
  { id: 3, name: '团队3', weight: 1 },
  { id: 4, name: '团队4', weight: 1 }
]

// 创建响应式store
export const lotteryStore = reactive({
  // 个人奖配置
  totalParticipants: loadFromStorage('totalParticipants', 70),
  prizes: loadFromStorage('prizes', defaultPrizes),
  drawnNumbers: loadFromStorage('drawnNumbers', []), // 已抽中的号码
  personalHistory: loadFromStorage('personalHistory', []), // 个人奖抽奖历史
  
  // 团队奖配置
  teams: loadFromStorage('teams', defaultTeams),
  teamHistory: loadFromStorage('teamHistory', []), // 团队奖抽奖历史
  
  // 回溯栈
  undoStack: loadFromStorage('undoStack', []),
  
  // 方法：更新参与人数
  setTotalParticipants(count) {
    this.totalParticipants = Math.max(1, count)
  },
  
  // 方法：更新奖项配置
  updatePrize(prizeId, updates) {
    const prize = this.prizes.find(p => p.id === prizeId)
    if (prize) {
      Object.assign(prize, updates)
    }
  },
  
  // 方法：添加奖项
  addPrize() {
    const maxId = Math.max(...this.prizes.map(p => p.id), 0)
    this.prizes.push({
      id: maxId + 1,
      name: `${this.prizes.length + 1}等奖`,
      count: 1,
      color: '#ffdddd'
    })
  },
  
  // 方法：删除奖项
  removePrize(prizeId) {
    const index = this.prizes.findIndex(p => p.id === prizeId)
    if (index > -1) {
      this.prizes.splice(index, 1)
    }
  },
  
  // 方法：抽取个人奖
  drawPersonalPrize(prizeId, count = 1) {
    const availableNumbers = []
    for (let i = 1; i <= this.totalParticipants; i++) {
      if (!this.drawnNumbers.includes(i)) {
        availableNumbers.push(i)
      }
    }
    
    if (availableNumbers.length < count) {
      return { success: false, message: '可抽取人数不足' }
    }
    
    // 使用密码学安全的 Fisher-Yates 洗牌算法随机抽取
    const drawn = []
    const shuffled = fisherYatesShuffle(availableNumbers)
    for (let i = 0; i < count; i++) {
      drawn.push(shuffled[i])
    }
    
    // 保存到回溯栈
    this.undoStack.push({
      type: 'personal',
      prizeId,
      numbers: [...drawn],
      timestamp: Date.now()
    })
    
    // 更新已抽中号码
    this.drawnNumbers.push(...drawn)
    
    // 添加到历史记录
    const prize = this.prizes.find(p => p.id === prizeId)
    this.personalHistory.push({
      id: Date.now(),
      prizeId,
      prizeName: prize?.name || '未知奖项',
      numbers: [...drawn],
      timestamp: Date.now()
    })
    
    return { success: true, numbers: drawn }
  },
  
  // 方法：撤销上一次抽奖
  undo() {
    if (this.undoStack.length === 0) {
      return { success: false, message: '没有可撤销的操作' }
    }
    
    const lastAction = this.undoStack.pop()
    
    if (lastAction.type === 'personal') {
      // 从已抽中号码中移除
      this.drawnNumbers = this.drawnNumbers.filter(
        n => !lastAction.numbers.includes(n)
      )
      // 从历史记录中移除最后一条
      const historyIndex = this.personalHistory.findIndex(
        h => h.numbers.every(n => lastAction.numbers.includes(n))
      )
      if (historyIndex > -1) {
        this.personalHistory.splice(historyIndex, 1)
      }
    } else if (lastAction.type === 'team') {
      // 从团队历史中移除
      const historyIndex = this.teamHistory.findIndex(
        h => h.id === lastAction.historyId
      )
      if (historyIndex > -1) {
        this.teamHistory.splice(historyIndex, 1)
      }
    }
    
    return { success: true, action: lastAction }
  },
  
  // 方法：删除特定历史记录
  deletePersonalHistory(historyId) {
    const history = this.personalHistory.find(h => h.id === historyId)
    if (history) {
      // 从已抽中号码中移除
      this.drawnNumbers = this.drawnNumbers.filter(
        n => !history.numbers.includes(n)
      )
      // 从历史记录中移除
      const index = this.personalHistory.findIndex(h => h.id === historyId)
      if (index > -1) {
        this.personalHistory.splice(index, 1)
      }
    }
  },
  
  // 团队方法：更新团队
  updateTeam(teamId, updates) {
    const team = this.teams.find(t => t.id === teamId)
    if (team) {
      Object.assign(team, updates)
    }
  },
  
  // 团队方法：添加团队
  addTeam() {
    const maxId = Math.max(...this.teams.map(t => t.id), 0)
    this.teams.push({
      id: maxId + 1,
      name: `团队${this.teams.length + 1}`,
      weight: 1
    })
  },
  
  // 团队方法：删除团队
  removeTeam(teamId) {
    const index = this.teams.findIndex(t => t.id === teamId)
    if (index > -1 && this.teams.length > 2) {
      this.teams.splice(index, 1)
    }
  },
  
  // 团队方法：增加团队权重（+5%）
  boostTeamWeight(teamId) {
    const team = this.teams.find(t => t.id === teamId)
    if (!team) return
    
    const totalWeight = this.teams.reduce((sum, t) => sum + t.weight, 0)
    const boostAmount = totalWeight * 0.05
    
    // 增加目标团队权重
    team.weight += boostAmount
    
    // 其他团队平均减少
    const otherTeams = this.teams.filter(t => t.id !== teamId)
    const decreasePerTeam = boostAmount / otherTeams.length
    otherTeams.forEach(t => {
      t.weight = Math.max(0.1, t.weight - decreasePerTeam)
    })
  },

  // 团队方法：重置所有团队权重为均等
  resetTeamWeights() {
    this.teams.forEach(team => {
      team.weight = 1
    })
  },
  
  // 团队方法：记录团队抽奖结果
  recordTeamDraw(teamId) {
    const team = this.teams.find(t => t.id === teamId)
    if (team) {
      const historyEntry = {
        id: Date.now(),
        teamId,
        teamName: team.name,
        timestamp: Date.now()
      }
      
      this.teamHistory.push(historyEntry)
      
      // 保存到回溯栈
      this.undoStack.push({
        type: 'team',
        historyId: historyEntry.id,
        timestamp: Date.now()
      })
    }
  },
  
  // 团队方法：删除团队历史记录
  deleteTeamHistory(historyId) {
    const index = this.teamHistory.findIndex(h => h.id === historyId)
    if (index > -1) {
      this.teamHistory.splice(index, 1)
    }
  },
  
  // 重置所有数据
  resetAll() {
    this.drawnNumbers = []
    this.personalHistory = []
    this.teamHistory = []
    this.undoStack = []
    this.prizes = JSON.parse(JSON.stringify(defaultPrizes))
    this.teams = JSON.parse(JSON.stringify(defaultTeams))
    this.totalParticipants = 70
  }
})

// 监听变化并保存到localStorage
watch(() => lotteryStore.totalParticipants, (val) => saveToStorage('totalParticipants', val))
watch(() => lotteryStore.prizes, (val) => saveToStorage('prizes', val), { deep: true })
watch(() => lotteryStore.drawnNumbers, (val) => saveToStorage('drawnNumbers', val), { deep: true })
watch(() => lotteryStore.personalHistory, (val) => saveToStorage('personalHistory', val), { deep: true })
watch(() => lotteryStore.teams, (val) => saveToStorage('teams', val), { deep: true })
watch(() => lotteryStore.teamHistory, (val) => saveToStorage('teamHistory', val), { deep: true })
watch(() => lotteryStore.undoStack, (val) => saveToStorage('undoStack', val), { deep: true })
