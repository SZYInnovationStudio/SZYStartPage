import { createApp } from 'vue'
import App from './App.vue'
import './styles/index.css'
import fontsUrl from './styles/fonts.css?url'

// Tab 导航时加强焦点轮廓，改用鼠标或触屏时恢复常规柔光。
const root = document.documentElement
window.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Tab') root.dataset.kb = '1'
  },
  true,
)
window.addEventListener(
  'pointerdown',
  () => {
    delete root.dataset.kb
  },
  true,
)

createApp(App).mount('#app')

// 字体样式单独成片：首屏不被 200 来个 @font-face 的 unicode-range 列表阻塞。
// 字体本身带 font-display: swap，到位后平滑替换，不会出现不可见文本。
const fonts = document.createElement('link')
fonts.rel = 'stylesheet'
fonts.href = fontsUrl
document.head.appendChild(fonts)
