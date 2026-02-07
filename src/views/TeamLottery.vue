<template>
  <div class="team-lottery">
    <!-- 顶部导航 -->
    <header class="page-header">
      <button class="btn btn-secondary back-btn" @click="goBack">
        ← 返回首页
      </button>
      <h1 class="page-title">🎯 团体奖抽取</h1>
      <button class="btn btn-secondary" @click="showSettings = !showSettings">
        ⚙️ 设置
      </button>
    </header>

    <!-- 设置面板 -->
    <transition name="slide">
      <div v-if="showSettings" class="settings-panel card">
        <h3>团队设置</h3>
        
        <div class="teams-config">
          <div class="teams-header">
            <h4>团队列表</h4>
            <div class="teams-header-actions">
              <button class="btn btn-secondary btn-sm" @click="store.resetTeamWeights()" title="重置所有团队占比为均等">🔄 重置占比</button>
              <button class="btn btn-secondary btn-sm" @click="store.addTeam()">+ 添加团队</button>
            </div>
          </div>
          
          <div class="team-list">
            <div v-for="team in store.teams" :key="team.id" class="team-item">
              <input 
                type="text" 
                class="input team-name"
                v-model="team.name"
                placeholder="团队名称"
              />
              <div class="team-percentage">
                <span>当前占比: {{ getTeamPercentage(team) }}%</span>
              </div>
              <div class="team-boost-input">
                <input 
                  type="number" 
                  class="input boost-input"
                  v-model.number="boostAmounts[team.id]"
                  placeholder="5"
                  step="0.1"
                />
                <span class="boost-unit">%</span>
                <button 
                  class="btn btn-gold btn-sm boost-btn"
                  @click="boostTeam(team.id)"
                  title="增加指定百分比"
                >
                  +增加
                </button>
              </div>
              <button 
                v-if="store.teams.length > 2"
                class="btn-delete"
                @click="store.removeTeam(team.id)"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 主抽奖区域 -->
    <main class="lottery-main">
      <!-- 转盘区域 -->
      <div class="wheel-container">
        <div class="wheel-wrapper">
          <!-- 指针 -->
          <div class="wheel-pointer">▼</div>
          
          <!-- 转盘 -->
          <svg 
            class="wheel" 
            viewBox="0 0 400 400"
            :style="{ transform: `rotate(${rotation}deg)` }"
          >
            <g v-for="(segment, index) in wheelSegments" :key="index">
              <path 
                :d="segment.path"
                :fill="segment.color"
                stroke="#ffd700"
                stroke-width="2"
              />
              <text
                :x="segment.textX"
                :y="segment.textY"
                :transform="`rotate(${segment.textAngle}, ${segment.textX}, ${segment.textY})`"
                text-anchor="middle"
                dominant-baseline="middle"
                fill="#fff"
                font-size="14"
                font-weight="bold"
              >
                {{ segment.name }}
              </text>
            </g>
            <circle cx="200" cy="200" r="40" fill="#1a0a0a" stroke="#ffd700" stroke-width="3" />
            <text x="200" y="200" text-anchor="middle" dominant-baseline="middle" fill="#ffd700" font-size="12" font-weight="bold">
              抽奖
            </text>
          </svg>
        </div>
        
        <!-- 抽奖按钮 -->
        <button 
          class="btn btn-primary spin-btn"
          :disabled="isSpinning"
          @click="spinWheel"
        >
          {{ isSpinning ? '抽取中...' : '开始转动 🎰' }}
        </button>
      </div>

      <!-- 结果显示 -->
      <transition name="scale">
        <div v-if="winner" class="winner-display">
          <h2>🎊 恭喜 🎊</h2>
          <div class="winner-name">{{ winner.name }}</div>
          <p>获得团体奖！</p>
        </div>
      </transition>
    </main>

    <!-- 抽奖历史记录 -->
    <aside class="history-panel card">
      <div class="history-header">
        <h3>📋 抽奖记录</h3>
        <button 
          class="btn btn-secondary btn-sm"
          :disabled="store.undoStack.length === 0"
          @click="handleUndo"
        >
          ↩️ 撤销
        </button>
      </div>
      
      <div class="history-list">
        <div 
          v-for="record in reversedHistory" 
          :key="record.id"
          class="history-item"
        >
          <div class="history-info">
            <span class="history-team">{{ record.teamName }}</span>
            <span class="history-time">{{ formatTime(record.timestamp) }}</span>
          </div>
          <button class="btn-delete-small" @click="deleteRecord(record.id)">🗑️</button>
        </div>
        
        <div v-if="store.teamHistory.length === 0" class="empty-history">
          暂无抽奖记录
        </div>
      </div>
    </aside>

    <!-- 抽奖结果弹窗 -->
    <transition name="modal">
      <div v-if="showResultModal" class="modal-overlay" @click.self="closeModal">
        <div class="result-modal">
          <div class="modal-header">
            <h2>🎊 恭喜获奖 🎊</h2>
            <button class="modal-close" @click="closeModal">✕</button>
          </div>
          <div class="modal-body">
            <div class="modal-trophy">🏆</div>
            <div class="modal-winner-name" :style="{ color: winnerColor }">
              {{ winner?.name }}
            </div>
            <p class="modal-subtitle">获得团体奖！</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-gold" @click="closeModal">确认</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import confetti from 'canvas-confetti'
import { lotteryStore as store } from '../stores/lotteryStore'

const router = useRouter()

// 状态
const showSettings = ref(false)
const isSpinning = ref(false)
const rotation = ref(0)
const winner = ref(null)
const showResultModal = ref(false)
const winnerColor = ref('#ffd700')
const boostAmounts = ref({}) // 存储每个团队要增加的百分比

// 颜色列表
const colors = [
  '#dc2626', '#ea580c', '#d97706', '#65a30d', 
  '#0891b2', '#2563eb', '#7c3aed', '#db2777',
  '#0d9488', '#4f46e5', '#c026d3', '#e11d48'
]

// 计算转盘片段
const wheelSegments = computed(() => {
  const totalWeight = store.teams.reduce((sum, t) => sum + t.weight, 0)
  const segments = []
  let currentAngle = 0
  
  store.teams.forEach((team, index) => {
    const percentage = team.weight / totalWeight
    const angle = percentage * 360
    
    const startAngle = currentAngle
    const endAngle = currentAngle + angle
    
    // 计算SVG路径
    const startRad = (startAngle - 90) * Math.PI / 180
    const endRad = (endAngle - 90) * Math.PI / 180
    
    const x1 = 200 + 160 * Math.cos(startRad)
    const y1 = 200 + 160 * Math.sin(startRad)
    const x2 = 200 + 160 * Math.cos(endRad)
    const y2 = 200 + 160 * Math.sin(endRad)
    
    const largeArc = angle > 180 ? 1 : 0
    
    const path = `M 200 200 L ${x1} ${y1} A 160 160 0 ${largeArc} 1 ${x2} ${y2} Z`
    
    // 计算文字位置
    const midAngle = startAngle + angle / 2
    const midRad = (midAngle - 90) * Math.PI / 180
    const textX = 200 + 100 * Math.cos(midRad)
    const textY = 200 + 100 * Math.sin(midRad)
    
    segments.push({
      team,
      name: team.name,
      path,
      color: colors[index % colors.length],
      textX,
      textY,
      textAngle: midAngle,
      startAngle,
      endAngle
    })
    
    currentAngle = endAngle
  })
  
  return segments
})

// 计算属性
const reversedHistory = computed(() => {
  return [...store.teamHistory].reverse()
})

// 方法
const goBack = () => {
  router.push('/')
}

const getTeamPercentage = (team) => {
  const totalWeight = store.teams.reduce((sum, t) => sum + t.weight, 0)
  return ((team.weight / totalWeight) * 100).toFixed(1)
}

// 增加指定百分比的概率
const boostTeam = (teamId) => {
  const amount = boostAmounts.value[teamId] || 5 // 默认5%
  if (amount <= 0) return
  
  const team = store.teams.find(t => t.id === teamId)
  if (!team) return
  
  const totalWeight = store.teams.reduce((sum, t) => sum + t.weight, 0)
  const boostWeight = totalWeight * (amount / 100)
  
  // 增加目标团队权重
  team.weight += boostWeight
  
  // 其他团队平均减少
  const otherTeams = store.teams.filter(t => t.id !== teamId)
  const decreasePerTeam = boostWeight / otherTeams.length
  otherTeams.forEach(t => {
    t.weight = Math.max(0.1, t.weight - decreasePerTeam)
  })
}

// 密码学安全的随机数生成器
const cryptoRandom = () => {
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return array[0] / (0xFFFFFFFF + 1)
}

const spinWheel = () => {
  if (isSpinning.value) return
  
  isSpinning.value = true
  winner.value = null
  
  // 使用密码学安全的随机数根据权重选择获胜者
  const totalWeight = store.teams.reduce((sum, t) => sum + t.weight, 0)
  let random = cryptoRandom() * totalWeight
  let selectedTeam = null
  
  for (const team of store.teams) {
    random -= team.weight
    if (random <= 0) {
      selectedTeam = team
      break
    }
  }
  
  if (!selectedTeam) {
    selectedTeam = store.teams[store.teams.length - 1]
  }
  
  // 找到对应的角度区间
  const segment = wheelSegments.value.find(s => s.team.id === selectedTeam.id)
  if (!segment) return
  
  // 计算目标角度（停在该区间中间）
  const targetAngle = segment.startAngle + (segment.endAngle - segment.startAngle) / 2
  
  // 转盘需要转多圈后停在目标位置
  // 指针在顶部（12点钟位置），转盘是顺时针旋转的
  // SVG绘制时起始角度是从12点钟位置开始（因为用了 startAngle - 90）
  // 要让目标区间对准顶部指针，需要将转盘旋转使得 targetAngle 位置对准顶部
  // 转盘顺时针旋转后，原来在角度 A 的位置会移动到 A + rotation 的位置
  // 我们要让 targetAngle 移到 360 度的位置（顶部），所以需要旋转 360 - targetAngle
  const spins = 5 + Math.floor(Math.random() * 3) // 5-7圈
  
  // 计算当前转盘角度（归一化到 0-360）
  const currentAngle = rotation.value % 360
  // 计算目标停止角度（让 targetAngle 对准顶部）
  const targetStopAngle = 360 - targetAngle
  // 计算需要旋转的增量
  let delta = targetStopAngle - currentAngle
  if (delta < 0) delta += 360
  const finalRotation = spins * 360 + delta
  
  // 从当前角度开始
  const startRotation = rotation.value
  
  // 动画
  const duration = 5000
  const startTime = Date.now()
  
  const animate = () => {
    const elapsed = Date.now() - startTime
    const progress = Math.min(elapsed / duration, 1)
    
    // 缓动函数 - easeOutCubic
    const easeProgress = 1 - Math.pow(1 - progress, 3)
    
    rotation.value = startRotation + finalRotation * easeProgress
    
    if (progress < 1) {
      requestAnimationFrame(animate)
    } else {
      // 动画结束
      isSpinning.value = false
      winner.value = selectedTeam
      winnerColor.value = segment.color
      showResultModal.value = true
      
      // 记录抽奖结果
      store.recordTeamDraw(selectedTeam.id)
      
      // 庆祝动画
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: ['#ffd700', '#ff6b6b', '#ff0000', '#ffaa00']
      })
    }
  }
  
  requestAnimationFrame(animate)
}

const closeModal = () => {
  showResultModal.value = false
}

const handleUndo = () => {
  const result = store.undo()
  if (result.success) {
    winner.value = null
    showResultModal.value = false
  }
}

const deleteRecord = (recordId) => {
  if (confirm('确定要删除这条记录吗？')) {
    store.deleteTeamHistory(recordId)
  }
}

const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}
</script>

<style lang="scss" scoped>
.team-lottery {
  min-height: 100vh;
  padding: 20px;
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr 320px;
  grid-template-rows: auto 1fr;
  gap: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  backdrop-filter: blur(10px);
  
  .page-title {
    font-size: 28px;
    color: var(--text-gold);
  }
}

.settings-panel {
  grid-column: 1 / -1;
  
  h3 {
    color: var(--text-gold);
    margin-bottom: 20px;
    font-size: 20px;
  }
  
  .teams-config {
    .teams-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      
      h4 {
        color: var(--text-light);
      }
      
      .teams-header-actions {
        display: flex;
        gap: 8px;
      }
    }
    
    .team-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(450px, 1fr));
      gap: 12px;
    }
    
    .team-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 8px;
      
      .team-name {
        flex: 1;
        min-width: 100px;
      }
      
      .team-percentage {
        color: var(--text-light);
        font-size: 14px;
        min-width: 120px;
        
        span {
          color: var(--gold);
          font-weight: bold;
        }
      }
      
      .team-boost-input {
        display: flex;
        align-items: center;
        gap: 4px;
        
        .boost-input {
          width: 60px;
          padding: 6px 8px;
          text-align: center;
        }
        
        .boost-unit {
          color: var(--text-light);
          font-size: 14px;
        }
        
        .boost-btn {
          padding: 6px 10px;
          font-size: 12px;
          white-space: nowrap;
        }
      }
      
      .btn-delete {
        width: 32px;
        height: 32px;
        border: none;
        background: rgba(239, 68, 68, 0.2);
        color: #ef4444;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.3s;
        
        &:hover {
          background: rgba(239, 68, 68, 0.4);
        }
      }
    }
  }
}

.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

.lottery-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  padding: 20px;
}

.wheel-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  
  .wheel-wrapper {
    position: relative;
    width: 400px;
    height: 400px;
    
    .wheel-pointer {
      position: absolute;
      top: -20px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 40px;
      color: #ffd700;
      z-index: 10;
      text-shadow: 0 0 10px rgba(255, 215, 0, 0.8);
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5));
    }
    
    .wheel {
      width: 100%;
      height: 100%;
      transition: transform 0.1s linear;
      filter: drop-shadow(0 0 30px rgba(255, 215, 0, 0.3));
    }
  }
  
  .spin-btn {
    font-size: 24px;
    padding: 20px 60px;
    border-radius: 16px;
  }
}

.winner-display {
  text-align: center;
  padding: 40px;
  background: linear-gradient(145deg, rgba(255, 215, 0, 0.2) 0%, rgba(255, 107, 107, 0.1) 100%);
  border: 3px solid var(--primary-gold);
  border-radius: 24px;
  animation: glow 2s infinite;
  
  h2 {
    font-size: 32px;
    color: var(--text-gold);
    margin-bottom: 16px;
  }
  
  .winner-name {
    font-size: 48px;
    font-weight: 800;
    color: #fff;
    text-shadow: 0 0 30px rgba(255, 215, 0, 0.8);
    margin-bottom: 16px;
  }
  
  p {
    font-size: 20px;
    color: var(--text-light);
  }
}

@keyframes glow {
  0%, 100% { box-shadow: 0 0 30px rgba(255, 215, 0, 0.3); }
  50% { box-shadow: 0 0 60px rgba(255, 215, 0, 0.6); }
}

.scale-enter-active,
.scale-leave-active {
  transition: all 0.5s ease;
}

.scale-enter-from,
.scale-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

.history-panel {
  height: fit-content;
  max-height: calc(100vh - 140px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  
  .history-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    
    h3 {
      color: var(--text-gold);
      font-size: 18px;
    }
  }
  
  .history-list {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .history-item {
    padding: 12px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .history-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      
      .history-team {
        color: var(--text-gold);
        font-weight: 600;
      }
      
      .history-time {
        color: var(--text-light);
        opacity: 0.5;
        font-size: 12px;
      }
    }
    
    .btn-delete-small {
      background: none;
      border: none;
      cursor: pointer;
      opacity: 0.5;
      transition: opacity 0.3s;
      
      &:hover {
        opacity: 1;
      }
    }
  }
  
  .empty-history {
    text-align: center;
    color: var(--text-light);
    opacity: 0.5;
    padding: 40px 0;
  }
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

// 弹窗样式
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(8px);
}

.result-modal {
  background: linear-gradient(145deg, #2d1414 0%, #1a0a0a 100%);
  border: 3px solid var(--primary-gold);
  border-radius: 24px;
  width: 90%;
  max-width: 500px;
  overflow: hidden;
  box-shadow: 0 0 80px rgba(255, 215, 0, 0.4);
  animation: modalAppear 0.5s ease;
}

@keyframes modalAppear {
  0% {
    opacity: 0;
    transform: scale(0.5) rotate(-10deg);
  }
  50% {
    transform: scale(1.05) rotate(2deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 32px;
  border-bottom: 1px solid rgba(255, 215, 0, 0.2);
  
  h2 {
    font-size: 28px;
    color: var(--text-gold);
    margin: 0;
  }
  
  .modal-close {
    width: 36px;
    height: 36px;
    border: none;
    background: rgba(255, 255, 255, 0.1);
    color: var(--text-light);
    border-radius: 50%;
    font-size: 18px;
    cursor: pointer;
    transition: all 0.3s;
    
    &:hover {
      background: rgba(255, 255, 255, 0.2);
    }
  }
}

.modal-body {
  padding: 48px 32px;
  text-align: center;
  
  .modal-trophy {
    font-size: 80px;
    margin-bottom: 24px;
    animation: bounce 1s ease infinite;
  }
  
  .modal-winner-name {
    font-size: 56px;
    font-weight: 800;
    margin-bottom: 16px;
    text-shadow: 0 0 30px currentColor;
    animation: glow 2s ease infinite;
  }
  
  .modal-subtitle {
    font-size: 24px;
    color: var(--text-light);
    opacity: 0.9;
  }
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-15px); }
}

@keyframes glow {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.8; }
}

.modal-footer {
  padding: 24px 32px;
  border-top: 1px solid rgba(255, 215, 0, 0.2);
  display: flex;
  justify-content: center;
  
  .btn {
    min-width: 150px;
    font-size: 18px;
    padding: 14px 40px;
  }
}

// 弹窗动画
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
