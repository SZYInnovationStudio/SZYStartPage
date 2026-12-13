import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 无操作计时：鼠标/触控/键盘静默 ms 毫秒后进入 idle。
 * 时间与页脚共享此计时器。
 */
export function useIdle(ms = 3000) {
  const idle = ref(false)
  let timer: number | undefined

  const reset = () => {
    idle.value = false
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      idle.value = true
    }, ms)
  }

  const events: Array<keyof WindowEventMap> = [
    'pointermove',
    'pointerdown',
    'keydown',
    'wheel',
    'touchstart',
    'focus',
  ]

  onMounted(() => {
    for (const event of events) window.addEventListener(event, reset, { passive: true })
    reset()
  })

  onBeforeUnmount(() => {
    for (const event of events) window.removeEventListener(event, reset)
    window.clearTimeout(timer)
  })

  return idle
}
