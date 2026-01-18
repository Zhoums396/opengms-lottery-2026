# 🎊 OpenGMS 2026 年会抽奖系统

![Vue](https://img.shields.io/badge/Vue-3.x-4FC08D?style=flat-square&logo=vue.js)
![Vite](https://img.shields.io/badge/Vite-7.x-646CFF?style=flat-square&logo=vite)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

一个专为 OpenGMS 2026 年会（马年）设计的现代化抽奖系统，支持个人奖多轮抽取和团体奖转盘抽取。

## ✨ 功能特点

### 🎁 个人奖抽取
- 支持特等奖、一等奖至五等奖等多个奖项
- **多奖项同时抽取**：可一次性选择多个奖项同时抽出
- 奖项数量可动态调整
- 参与人数可配置（序号范围 00001-99999）
- 已中奖号码自动排除，不会重复中奖
- 抽奖结果以精美弹窗展示

### 🎯 团体奖抽取
- 可视化转盘抽奖
- 团队名称可自定义
- **权重调整**：可为指定团队增加 5% 中奖概率
- 动态转盘动画效果

### 🔄 记录与回溯
- 完整的抽奖历史记录
- **撤销功能**：支持撤销上一次抽奖
- **删除记录**：可删除任意历史记录，号码重新进入奖池
- 数据本地持久化（localStorage）

### 🎨 视觉效果
- 2026 马年主题设计
- 灯笼、烟花等年会氛围装饰
- 抽奖时的数字滚动动画
- 中奖时的彩带庆祝特效

## 🎲 随机算法说明

本系统采用**最高级别的随机算法**，确保抽奖的绝对公平性：

### 1. 密码学安全随机数生成器

使用 Web Crypto API 的 `crypto.getRandomValues()` 替代传统的 `Math.random()`：

```javascript
const cryptoRandom = () => {
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return array[0] / (0xFFFFFFFF + 1)
}
```

**熵源来自操作系统底层：**
- 🖱️ 鼠标移动轨迹
- ⌨️ 键盘输入时间间隔
- 💾 磁盘 I/O 时序
- 🌡️ CPU 温度波动
- 📡 网络数据包到达时间
- 🎲 硬件随机数生成器（如有）

### 2. Fisher-Yates (Knuth) 洗牌算法

数学上唯一被证明能产生**完全均匀分布**的洗牌算法：

```javascript
const fisherYatesShuffle = (array) => {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(cryptoRandom() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
```

**数学保证：** 对于 n 个元素，每种排列出现的概率完全相等（均为 1/n!）

### 算法对比

| 特性 | Math.random() + sort() | Crypto + Fisher-Yates |
|------|------------------------|----------------------|
| 随机源 | 伪随机数生成器 (PRNG) | 操作系统熵池（真随机） |
| 可预测性 | 理论上可预测 | 密码学安全，不可预测 |
| 分布均匀性 | 存在偏差 | 数学证明完全均匀 |
| 安全级别 | 游戏级 | 银行/密码学级别 |
| 适用场景 | 普通应用 | 抽奖、密码、安全令牌 |

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

## 📁 项目结构

```
lottery-app/
├── public/
│   ├── OpenGMS.png        # Logo
│   └── favicon.ico        # 网站图标
├── src/
│   ├── views/
│   │   ├── Home.vue           # 首页
│   │   ├── PersonalLottery.vue # 个人奖抽取
│   │   └── TeamLottery.vue     # 团体奖抽取
│   ├── stores/
│   │   └── lotteryStore.js    # 状态管理和核心逻辑
│   ├── App.vue
│   ├── main.js
│   └── style.css
├── index.html
└── package.json
```

## 🛠️ 技术栈

- **前端框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **路由**: Vue Router 4
- **样式**: SCSS
- **特效**: canvas-confetti
- **存储**: localStorage

## 📝 使用说明

### 个人奖抽取

1. 点击"设置"配置参与人数和奖项
2. 在奖项列表中**勾选**要抽取的奖项（支持多选）
3. 调整每个奖项本轮抽取的数量
4. 点击"开始抽奖"
5. 等待动画结束，弹窗显示中奖号码

### 团体奖抽取

1. 点击"设置"配置团队名称
2. 可点击"+5%"按钮增加某团队的中奖概率
3. 点击"开始转动"
4. 等待转盘停止，弹窗显示获奖团队

### 撤销操作

- 点击"撤销"按钮可撤销上一次抽奖
- 撤销后，对应的号码会重新进入奖池

## 📄 License

MIT License

---

Made with ❤️ for OpenGMS 2026 年会
