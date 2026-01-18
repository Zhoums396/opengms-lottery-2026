<template>
  <div class="personal-lottery">
    <!-- 顶部导航 -->
    <header class="page-header">
      <button class="btn btn-secondary back-btn" @click="goBack">
        ← 返回首页
      </button>
      <h1 class="page-title">🎁 个人奖抽取</h1>
      <button class="btn btn-secondary" @click="showSettings = !showSettings">
        ⚙️ 设置
      </button>
    </header>

    <!-- 设置面板 -->
    <transition name="slide">
      <div v-if="showSettings" class="settings-panel card">
        <h3>抽奖设置</h3>
        
        <div class="setting-row">
          <label>参与人数（序号范围 00001 - {{ String(store.totalParticipants).padStart(5, '0') }}）</label>
          <input 
            type="number" 
            class="input"
            v-model.number="store.totalParticipants"
            min="1"
            max="99999"
          />
        </div>

        <div class="prizes-config">
          <div class="prizes-header">
            <h4>奖项配置</h4>
            <button class="btn btn-secondary btn-sm" @click="store.addPrize()">+ 添加奖项</button>
          </div>
          
          <div class="prize-list">
            <div v-for="prize in store.prizes" :key="prize.id" class="prize-item">
              <input 
                type="text" 
                class="input prize-name"
                v-model="prize.name"
                placeholder="奖项名称"
              />
              <div class="prize-count-control">
                <span>数量:</span>
                <input 
                  type="number" 
                  class="input count-input"
                  v-model.number="prize.count"
                  min="1"
                />
              </div>
              <input 
                type="color" 
                class="color-picker"
                v-model="prize.color"
              />
              <button 
                v-if="store.prizes.length > 1"
                class="btn-delete"
                @click="store.removePrize(prize.id)"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        <div class="setting-actions">
          <button class="btn btn-secondary" @click="confirmReset">重置所有数据</button>
        </div>
      </div>
    </transition>

    <!-- 主抽奖区域 -->
    <main class="lottery-main">
      <!-- 奖项选择 - 多选模式 -->
      <div class="prize-selector">
        <div class="selector-header">
          <span>选择本轮要抽取的奖项（可多选）</span>
          <button class="btn btn-secondary btn-sm" @click="clearSelection">清空选择</button>
        </div>
        <div class="prize-tabs">
          <div 
            v-for="prize in store.prizes" 
            :key="prize.id"
            class="prize-tab"
            :class="{ active: selectedPrizes[prize.id]?.selected, disabled: getRemainingCount(prize) === 0 }"
            :style="{ '--prize-color': prize.color }"
            @click="togglePrize(prize)"
          >
            <div class="prize-checkbox">
              <span v-if="selectedPrizes[prize.id]?.selected">✓</span>
            </div>
            <div class="prize-info">
              <span class="prize-name">{{ prize.name }}</span>
              <span class="prize-remain">剩余: {{ getRemainingCount(prize) }} / {{ prize.count }}</span>
            </div>
            <div class="prize-draw-count" v-if="selectedPrizes[prize.id]?.selected" @click.stop>
              <button class="count-btn-sm" @click.stop="adjustCount(prize.id, -1)">-</button>
              <span>{{ selectedPrizes[prize.id]?.count || 1 }}</span>
              <button class="count-btn-sm" @click.stop="adjustCount(prize.id, 1)">+</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 抽奖控制区 -->
      <div class="draw-control card">
        <div class="selected-summary" v-if="hasSelection">
          <h3>本轮抽取</h3>
          <div class="summary-items">
            <div 
              v-for="item in selectionSummary" 
              :key="item.id"
              class="summary-item"
              :style="{ borderColor: item.color }"
            >
              <span class="item-name">{{ item.name }}</span>
              <span class="item-count">× {{ item.count }}</span>
            </div>
          </div>
          <p class="total-count">共 {{ totalDrawCount }} 人</p>
        </div>
        <div v-else class="no-selection">
          <p>请选择要抽取的奖项</p>
        </div>
        
        <button 
          class="btn btn-primary draw-btn"
          :disabled="!hasSelection || isDrawing"
          @click="startDraw"
        >
          {{ isDrawing ? '抽取中...' : '开始抽奖 🎊' }}
        </button>
      </div>

      <!-- 抽奖动画区域 -->
      <div class="draw-animation" v-if="isDrawing || drawnResults.length > 0">
        <div class="rolling-numbers" v-if="isDrawing">
          <div v-for="(num, idx) in rollingNumbers" :key="idx" class="rolling-number">
            {{ String(num).padStart(5, '0') }}
          </div>
        </div>
        
        <div class="result-display" v-if="!isDrawing && drawnResults.length > 0">
          <h3>🎉 恭喜中奖 🎉</h3>
          <div class="result-groups">
            <div 
              v-for="group in drawnResults" 
              :key="group.prizeId"
              class="result-group"
            >
              <h4 :style="{ color: group.color }">{{ group.prizeName }}</h4>
              <div class="winner-numbers">
                <div 
                  v-for="num in group.numbers" 
                  :key="num" 
                  class="winner-number"
                  :style="{ borderColor: group.color }"
                >
                  {{ String(num).padStart(5, '0') }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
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
            <span class="history-prize">{{ record.prizeName }}</span>
            <span class="history-time">{{ formatTime(record.timestamp) }}</span>
          </div>
          <div class="history-numbers">
            <span v-for="num in record.numbers" :key="num" class="history-num">
              {{ String(num).padStart(5, '0') }}
            </span>
          </div>
          <button class="btn-delete-small" @click="deleteRecord(record.id)">🗑️</button>
        </div>
        
        <div v-if="store.personalHistory.length === 0" class="empty-history">
          暂无抽奖记录
        </div>
      </div>
    </aside>

    <!-- 抽奖结果弹窗 -->
    <transition name="modal">
      <div v-if="showResultModal" class="modal-overlay" @click.self="closeModal">
        <div class="result-modal">
          <div class="modal-header">
            <h2>🎊 抽奖结果 🎊</h2>
            <button class="modal-close" @click="closeModal">✕</button>
          </div>
          <div class="modal-body">
            <div 
              v-for="group in drawnResults" 
              :key="group.prizeId"
              class="modal-prize-group"
            >
              <h3 :style="{ color: group.color }">{{ group.prizeName }}</h3>
              <div class="modal-numbers">
                <div 
                  v-for="(num, idx) in group.numbers" 
                  :key="num" 
                  class="modal-number"
                  :style="{ 
                    borderColor: group.color,
                    animationDelay: `${idx * 0.1}s`
                  }"
                >
                  {{ String(num).padStart(5, '0') }}
                </div>
              </div>
            </div>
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
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import confetti from 'canvas-confetti'
import { lotteryStore as store } from '../stores/lotteryStore'

const router = useRouter()

// 状态
const showSettings = ref(false)
const selectedPrizes = reactive({}) // { prizeId: { selected: true, count: 1 } }
const isDrawing = ref(false)
const drawnResults = ref([]) // [{ prizeId, prizeName, color, numbers: [] }]
const rollingNumbers = ref([])
const showResultModal = ref(false)

// 计算属性
const reversedHistory = computed(() => {
  return [...store.personalHistory].reverse()
})

const hasSelection = computed(() => {
  return Object.values(selectedPrizes).some(p => p.selected && p.count > 0)
})

const selectionSummary = computed(() => {
  return store.prizes
    .filter(p => selectedPrizes[p.id]?.selected && selectedPrizes[p.id]?.count > 0)
    .map(p => ({
      id: p.id,
      name: p.name,
      color: p.color,
      count: selectedPrizes[p.id].count
    }))
})

const totalDrawCount = computed(() => {
  return selectionSummary.value.reduce((sum, item) => sum + item.count, 0)
})

// 方法
const goBack = () => {
  router.push('/')
}

const togglePrize = (prize) => {
  const remaining = getRemainingCount(prize)
  if (remaining === 0) return
  
  if (!selectedPrizes[prize.id]) {
    selectedPrizes[prize.id] = { selected: true, count: 1 }
  } else {
    selectedPrizes[prize.id].selected = !selectedPrizes[prize.id].selected
    if (selectedPrizes[prize.id].selected) {
      selectedPrizes[prize.id].count = 1
    }
  }
}

const adjustCount = (prizeId, delta) => {
  if (!selectedPrizes[prizeId]) return
  const prize = store.prizes.find(p => p.id === prizeId)
  const remaining = getRemainingCount(prize)
  const newCount = selectedPrizes[prizeId].count + delta
  selectedPrizes[prizeId].count = Math.max(1, Math.min(remaining, newCount))
}

const clearSelection = () => {
  Object.keys(selectedPrizes).forEach(key => {
    selectedPrizes[key].selected = false
    selectedPrizes[key].count = 1
  })
}

const getRemainingCount = (prize) => {
  if (!prize) return 0
  const drawnForPrize = store.personalHistory
    .filter(h => h.prizeId === prize.id)
    .reduce((sum, h) => sum + h.numbers.length, 0)
  return Math.max(0, prize.count - drawnForPrize)
}

const startDraw = async () => {
  if (!hasSelection.value || isDrawing.value) return
  
  isDrawing.value = true
  drawnResults.value = []
  
  // 先保存选择的奖项信息（避免后续变化）
  const selectedItems = selectionSummary.value.map(item => ({ ...item }))
  
  // 计算总抽取数量
  const totalCount = totalDrawCount.value
  
  // 滚动动画
  const duration = 3000
  const interval = 50
  const steps = duration / interval
  
  rollingNumbers.value = Array(totalCount).fill(0)
  
  for (let i = 0; i < steps; i++) {
    rollingNumbers.value = rollingNumbers.value.map(() => 
      Math.floor(Math.random() * store.totalParticipants) + 1
    )
    await new Promise(r => setTimeout(r, interval))
  }
  
  // 实际抽奖 - 按奖项依次抽取
  const results = []
  let allSuccess = true
  
  for (const item of selectedItems) {
    const result = store.drawPersonalPrize(item.id, item.count)
    if (result.success) {
      results.push({
        prizeId: item.id,
        prizeName: item.name,
        color: item.color,
        numbers: result.numbers
      })
    } else {
      allSuccess = false
      alert(`${item.name}: ${result.message}`)
    }
  }
  
  if (results.length > 0) {
    drawnResults.value = results
    console.log('抽奖结果:', drawnResults.value)
    showResultModal.value = true
    
    // 庆祝动画
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.6 },
      colors: ['#ffd700', '#ff6b6b', '#ff0000', '#ffaa00']
    })
  }
  
  isDrawing.value = false
  
  // 清空选择
  if (allSuccess) {
    clearSelection()
  }
}

const closeModal = () => {
  showResultModal.value = false
  drawnResults.value = []
}

const handleUndo = () => {
  const result = store.undo()
  if (result.success) {
    drawnResults.value = []
    showResultModal.value = false
  }
}

const deleteRecord = (recordId) => {
  if (confirm('确定要删除这条记录吗？对应的号码将重新进入抽奖池。')) {
    store.deletePersonalHistory(recordId)
    drawnResults.value = []
  }
}

const confirmReset = () => {
  if (confirm('确定要重置所有数据吗？这将清除所有抽奖记录。')) {
    store.resetAll()
    drawnResults.value = []
    clearSelection()
  }
}

const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}
</script>

<style lang="scss" scoped>
.personal-lottery {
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
  
  .back-btn {
    padding: 8px 20px;
  }
}

.settings-panel {
  grid-column: 1 / -1;
  
  h3 {
    color: var(--text-gold);
    margin-bottom: 20px;
    font-size: 20px;
  }
  
  .setting-row {
    margin-bottom: 20px;
    
    label {
      display: block;
      color: var(--text-light);
      margin-bottom: 8px;
    }
    
    .input {
      width: 200px;
    }
  }
  
  .prizes-config {
    .prizes-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      
      h4 {
        color: var(--text-light);
      }
    }
    
    .prize-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .prize-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 8px;
      
      .prize-name {
        width: 120px;
      }
      
      .prize-count-control {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--text-light);
        
        .count-input {
          width: 80px;
        }
      }
      
      .color-picker {
        width: 40px;
        height: 40px;
        border: none;
        border-radius: 8px;
        cursor: pointer;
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
  
  .setting-actions {
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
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
  gap: 20px;
}

.prize-selector {
  background: rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  padding: 20px;
  
  .selector-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    
    span {
      color: var(--text-light);
      font-size: 14px;
    }
  }
  
  .prize-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  
  .prize-tab {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: rgba(255, 255, 255, 0.05);
    border: 2px solid transparent;
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.3s ease;
    min-width: 180px;
    
    &:hover:not(.disabled) {
      background: rgba(255, 255, 255, 0.1);
    }
    
    &.active {
      border-color: var(--prize-color);
      background: rgba(255, 255, 255, 0.1);
      box-shadow: 0 0 20px rgba(255, 255, 255, 0.1);
    }
    
    &.disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    
    .prize-checkbox {
      width: 24px;
      height: 24px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--primary-gold);
      font-weight: bold;
      transition: all 0.3s;
    }
    
    &.active .prize-checkbox {
      background: var(--primary-gold);
      border-color: var(--primary-gold);
      color: #1a0a0a;
    }
    
    .prize-info {
      flex: 1;
      
      .prize-name {
        display: block;
        color: var(--text-gold);
        font-weight: 600;
        font-size: 16px;
      }
      
      .prize-remain {
        display: block;
        color: var(--text-light);
        font-size: 12px;
        opacity: 0.7;
        margin-top: 2px;
      }
    }
    
    .prize-draw-count {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.3);
      padding: 6px 10px;
      border-radius: 8px;
      
      span {
        color: var(--primary-gold);
        font-weight: 600;
        min-width: 20px;
        text-align: center;
      }
      
      .count-btn-sm {
        width: 24px;
        height: 24px;
        border: none;
        background: rgba(255, 255, 255, 0.1);
        color: var(--text-light);
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        transition: all 0.2s;
        
        &:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      }
    }
  }
}

.draw-control {
  text-align: center;
  padding: 40px;
  
  .selected-summary {
    margin-bottom: 30px;
    
    h3 {
      font-size: 24px;
      color: var(--text-gold);
      margin-bottom: 16px;
    }
    
    .summary-items {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }
    
    .summary-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid;
      border-radius: 10px;
      
      .item-name {
        color: var(--text-light);
        font-weight: 600;
      }
      
      .item-count {
        color: var(--primary-gold);
        font-weight: 700;
        font-size: 18px;
      }
    }
    
    .total-count {
      color: var(--text-light);
      opacity: 0.8;
    }
  }
  
  .no-selection {
    margin-bottom: 30px;
    
    p {
      color: var(--text-light);
      opacity: 0.6;
      font-size: 18px;
    }
  }
  
  .draw-btn {
    font-size: 24px;
    padding: 20px 60px;
    border-radius: 16px;
  }
}

.draw-animation {
  padding: 40px;
  text-align: center;
  
  .rolling-numbers {
    display: flex;
    justify-content: center;
    gap: 20px;
    flex-wrap: wrap;
    
    .rolling-number {
      font-size: 48px;
      font-weight: 700;
      color: var(--primary-gold);
      font-family: 'Courier New', monospace;
      padding: 20px 30px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 12px;
      animation: pulse 0.1s infinite;
    }
  }
  
  .result-display {
    h3 {
      font-size: 32px;
      color: var(--text-gold);
      margin-bottom: 24px;
    }
    
    .result-groups {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    
    .result-group {
      h4 {
        font-size: 24px;
        margin-bottom: 12px;
      }
    }
    
    .winner-numbers {
      display: flex;
      justify-content: center;
      gap: 16px;
      flex-wrap: wrap;
      
      .winner-number {
        font-size: 36px;
        font-weight: 700;
        color: var(--primary-gold);
        font-family: 'Courier New', monospace;
        padding: 16px 24px;
        background: rgba(255, 215, 0, 0.1);
        border: 3px solid var(--primary-gold);
        border-radius: 12px;
        animation: scaleIn 0.5s ease;
      }
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

@keyframes scaleIn {
  0% { transform: scale(0); opacity: 0; }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); opacity: 1; }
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
    position: relative;
    
    .history-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
      
      .history-prize {
        color: var(--text-gold);
        font-weight: 600;
      }
      
      .history-time {
        color: var(--text-light);
        opacity: 0.5;
        font-size: 12px;
      }
    }
    
    .history-numbers {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      
      .history-num {
        font-size: 12px;
        font-family: 'Courier New', monospace;
        padding: 4px 8px;
        background: rgba(255, 215, 0, 0.1);
        border-radius: 4px;
        color: var(--primary-gold);
      }
    }
    
    .btn-delete-small {
      position: absolute;
      top: 8px;
      right: 8px;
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
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(5px);
}

.result-modal {
  background: linear-gradient(145deg, #2d1414 0%, #1a0a0a 100%);
  border: 2px solid var(--primary-gold);
  border-radius: 24px;
  width: 90%;
  max-width: 700px;
  max-height: 80vh;
  overflow: hidden;
  box-shadow: 0 0 60px rgba(255, 215, 0, 0.3);
  animation: modalAppear 0.4s ease;
}

@keyframes modalAppear {
  0% {
    opacity: 0;
    transform: scale(0.8) translateY(20px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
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
  padding: 32px;
  max-height: 50vh;
  overflow-y: auto;
}

.modal-prize-group {
  margin-bottom: 32px;
  
  &:last-child {
    margin-bottom: 0;
  }
  
  h3 {
    font-size: 24px;
    margin-bottom: 16px;
    text-align: center;
  }
}

.modal-numbers {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 16px;
}

.modal-number {
  font-size: 42px;
  font-weight: 700;
  color: #fff;
  font-family: 'Courier New', monospace;
  padding: 20px 28px;
  background: linear-gradient(145deg, rgba(255, 215, 0, 0.15) 0%, rgba(255, 107, 107, 0.1) 100%);
  border: 3px solid var(--primary-gold);
  border-radius: 16px;
  text-shadow: 0 0 20px rgba(255, 215, 0, 0.5);
  animation: numberPop 0.5s ease forwards;
  opacity: 0;
  transform: scale(0);
}

@keyframes numberPop {
  0% {
    opacity: 0;
    transform: scale(0) rotate(-10deg);
  }
  50% {
    transform: scale(1.1) rotate(5deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0);
  }
}

.modal-footer {
  padding: 24px 32px;
  border-top: 1px solid rgba(255, 215, 0, 0.2);
  display: flex;
  justify-content: center;
  
  .btn {
    min-width: 150px;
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
