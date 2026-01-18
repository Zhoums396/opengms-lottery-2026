<template>
  <div class="app-container">
    <!-- 背景装饰 -->
    <div class="bg-decorations">
      <div class="lantern left"></div>
      <div class="lantern right"></div>
      <div class="firework fw1"></div>
      <div class="firework fw2"></div>
      <div class="firework fw3"></div>
    </div>
    
    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </div>
</template>

<script setup>
</script>

<style lang="scss">
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --primary-red: #dc2626;
  --primary-gold: #fbbf24;
  --deep-red: #991b1b;
  --bg-dark: #1a0a0a;
  --bg-gradient: linear-gradient(135deg, #1a0a0a 0%, #2d1414 50%, #1a0a0a 100%);
  --text-gold: #f7d354;
  --text-light: #fef3c7;
}

body {
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: var(--bg-gradient);
  min-height: 100vh;
  overflow-x: hidden;
}

.app-container {
  min-height: 100vh;
  position: relative;
}

.bg-decorations {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}

// 灯笼样式
.lantern {
  position: absolute;
  width: 60px;
  height: 80px;
  background: radial-gradient(ellipse at center, #ff4444 0%, #cc0000 70%, #990000 100%);
  border-radius: 50%;
  top: -20px;
  animation: swing 3s ease-in-out infinite;
  box-shadow: 0 0 30px rgba(255, 68, 68, 0.5);
  
  &::before {
    content: '';
    position: absolute;
    width: 30px;
    height: 15px;
    background: linear-gradient(to bottom, #ffd700, #daa520);
    top: -10px;
    left: 50%;
    transform: translateX(-50%);
    border-radius: 5px 5px 0 0;
  }
  
  &::after {
    content: '';
    position: absolute;
    width: 20px;
    height: 30px;
    border-left: 2px solid #ffd700;
    border-right: 2px solid #ffd700;
    bottom: -25px;
    left: 50%;
    transform: translateX(-50%);
  }
  
  &.left { left: 5%; animation-delay: 0s; }
  &.right { right: 5%; animation-delay: 1.5s; }
}

@keyframes swing {
  0%, 100% { transform: rotate(-5deg); }
  50% { transform: rotate(5deg); }
}

// 烟花效果
.firework {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  animation: firework 2s ease-out infinite;
  
  &.fw1 { top: 20%; left: 15%; animation-delay: 0s; }
  &.fw2 { top: 30%; right: 20%; animation-delay: 0.7s; }
  &.fw3 { top: 15%; left: 60%; animation-delay: 1.4s; }
}

@keyframes firework {
  0% {
    transform: scale(0);
    opacity: 1;
    box-shadow: 
      0 0 0 #ff0, 0 0 0 #ff0, 0 0 0 #ff0, 0 0 0 #ff0,
      0 0 0 #ff0, 0 0 0 #ff0, 0 0 0 #ff0, 0 0 0 #ff0;
  }
  50% {
    opacity: 1;
    box-shadow: 
      0 -30px 0 #ffd700, 21px -21px 0 #ff6b6b, 30px 0 0 #ffd700, 21px 21px 0 #ff6b6b,
      0 30px 0 #ffd700, -21px 21px 0 #ff6b6b, -30px 0 0 #ffd700, -21px -21px 0 #ff6b6b;
  }
  100% {
    transform: scale(1);
    opacity: 0;
    box-shadow: 
      0 -60px 0 transparent, 42px -42px 0 transparent, 60px 0 0 transparent, 42px 42px 0 transparent,
      0 60px 0 transparent, -42px 42px 0 transparent, -60px 0 0 transparent, -42px -42px 0 transparent;
  }
}

// 页面切换动画
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

// 通用按钮样式
.btn {
  padding: 12px 32px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  
  &-primary {
    background: linear-gradient(135deg, var(--primary-red) 0%, #ef4444 100%);
    color: white;
    box-shadow: 0 4px 15px rgba(220, 38, 38, 0.4);
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(220, 38, 38, 0.6);
    }
    
    &:active {
      transform: translateY(0);
    }
  }
  
  &-gold {
    background: linear-gradient(135deg, var(--primary-gold) 0%, #f59e0b 100%);
    color: #1a0a0a;
    box-shadow: 0 4px 15px rgba(251, 191, 36, 0.4);
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(251, 191, 36, 0.6);
    }
  }
  
  &-secondary {
    background: rgba(255, 255, 255, 0.1);
    color: var(--text-light);
    border: 1px solid rgba(255, 255, 255, 0.2);
    
    &:hover {
      background: rgba(255, 255, 255, 0.2);
    }
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none !important;
  }
}

// 卡片样式
.card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  backdrop-filter: blur(10px);
  padding: 24px;
}

// 输入框样式
.input {
  padding: 12px 16px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-light);
  font-size: 14px;
  transition: all 0.3s ease;
  
  &:focus {
    outline: none;
    border-color: var(--primary-gold);
    box-shadow: 0 0 10px rgba(251, 191, 36, 0.3);
  }
  
  &::placeholder {
    color: rgba(255, 255, 255, 0.4);
  }
}

// 滚动条样式
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
}

::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  
  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
}
</style>
