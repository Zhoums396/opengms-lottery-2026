<template>
  <div class="home-container">
    <!-- 头部区域 -->
    <header class="home-header">
      <img src="/OpenGMS.png" alt="OpenGMS Logo" class="logo" />
      <div class="title-area">
        <h1 class="main-title">
          <span class="year">2026</span>
          <span class="title-text">OpenGMS 年会抽奖</span>
        </h1>
        <p class="subtitle">🐴 马年大吉 · 万事如意 🐴</p>
      </div>
    </header>

    <!-- 马年装饰 -->
    <div class="horse-decoration">
      <div class="horse-icon">🐎</div>
    </div>

    <!-- 模块选择区域 -->
    <main class="module-selection">
      <div class="module-card" @click="navigateTo('/personal')">
        <div class="card-icon">🎁</div>
        <h2 class="card-title">个人奖抽取</h2>
        <div class="card-footer">
          <span class="enter-btn">进入抽奖 →</span>
        </div>
      </div>

      <div class="module-card" @click="navigateTo('/team')">
        <div class="card-icon">🎯</div>
        <h2 class="card-title">团体奖抽取</h2>
        <div class="card-footer">
          <span class="enter-btn">进入抽奖 →</span>
        </div>
      </div>
    </main>

    <!-- 底部信息 -->
    <footer class="home-footer">
      <p>© 2026 OpenGMS · 年会抽奖系统</p>
    </footer>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const navigateTo = (path) => {
  router.push(path)
}
</script>

<style lang="scss" scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
  position: relative;
  z-index: 1;
}

.home-header {
  text-align: center;
  margin-bottom: 40px;
  
  .logo {
    height: 80px;
    margin-bottom: 20px;
    filter: drop-shadow(0 0 20px rgba(251, 191, 36, 0.5));
    animation: float 3s ease-in-out infinite;
  }
  
  .title-area {
    .main-title {
      font-size: 48px;
      font-weight: 800;
      margin-bottom: 16px;
      
      .year {
        display: block;
        font-size: 72px;
        background: linear-gradient(135deg, #ffd700 0%, #ff6b6b 50%, #ffd700 100%);
        background-size: 200% 200%;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        animation: shimmer 3s linear infinite;
        text-shadow: none;
      }
      
      .title-text {
        color: var(--text-gold);
        text-shadow: 0 0 30px rgba(247, 211, 84, 0.5);
      }
    }
    
    .subtitle {
      font-size: 24px;
      color: var(--text-light);
      opacity: 0.9;
    }
  }
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

@keyframes shimmer {
  0% { background-position: 200% center; }
  100% { background-position: -200% center; }
}

.horse-decoration {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0.05;
  z-index: -1;
  
  .horse-icon {
    font-size: 400px;
    animation: horseRun 2s ease-in-out infinite;
  }
}

@keyframes horseRun {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.module-selection {
  display: flex;
  gap: 40px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 900px;
  margin-bottom: 60px;
}

.module-card {
  width: 380px;
  padding: 40px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 24px;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  text-align: center;
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 215, 0, 0.1), transparent);
    transition: left 0.5s;
  }
  
  &:hover {
    transform: translateY(-10px) scale(1.02);
    border-color: rgba(255, 215, 0, 0.6);
    box-shadow: 
      0 20px 40px rgba(220, 38, 38, 0.3),
      0 0 60px rgba(255, 215, 0, 0.2);
    
    &::before {
      left: 100%;
    }
    
    .card-icon {
      transform: scale(1.2) rotate(10deg);
    }
    
    .enter-btn {
      background: linear-gradient(135deg, var(--primary-gold) 0%, #f59e0b 100%);
      color: #1a0a0a;
    }
  }
  
  .card-icon {
    font-size: 64px;
    margin-bottom: 20px;
    transition: transform 0.4s ease;
  }
  
  .card-title {
    font-size: 28px;
    font-weight: 700;
    color: var(--text-gold);
    margin-bottom: 16px;
  }
  
  .card-desc {
    font-size: 16px;
    color: var(--text-light);
    opacity: 0.8;
    line-height: 1.6;
    margin-bottom: 24px;
  }
  
  .card-footer {
    .enter-btn {
      display: inline-block;
      padding: 12px 32px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      color: var(--text-gold);
      font-weight: 600;
      transition: all 0.3s ease;
    }
  }
}

.home-footer {
  margin-top: auto;
  text-align: center;
  color: var(--text-light);
  opacity: 0.5;
  font-size: 14px;
}
</style>
