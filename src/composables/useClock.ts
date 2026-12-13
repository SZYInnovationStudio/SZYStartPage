import { computed, inject, onBeforeUnmount, onMounted, provide, ref, watch, type InjectionKey } from 'vue'
import { useSettings } from './useSettings'

const clockKey: InjectionKey<ReturnType<typeof createClock>> = Symbol('clock')

// 主时钟和设置预览共用同一时间。语言或制式变化时才重建格式化器。
function createClock() {
  const { settings, locale } = useSettings()
  const now = ref(new Date())
  let timer: number | undefined

  function tick() {
    window.clearTimeout(timer)
    if (document.hidden) return
    now.value = new Date()
    const interval = settings.value.showSeconds ? 1000 : 60000
    timer = window.setTimeout(tick, interval - Date.now() % interval + 8)
  }

  watch(() => settings.value.showSeconds, tick)
  onMounted(() => {
    tick()
    document.addEventListener('visibilitychange', tick)
  })
  onBeforeUnmount(() => {
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', tick)
  })

  const timeFormat = computed(() => new Intl.DateTimeFormat(locale.value, {
    hour: settings.value.hour12 ? 'numeric' : '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: settings.value.hour12 ? 'h12' : 'h23',
  }))
  const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }))

  const parts = computed(() => {
    const list = timeFormat.value.formatToParts(now.value)
    const get = (type: string) => list.find(part => part.type === type)?.value ?? ''
    return { hour: get('hour'), minute: get('minute'), second: get('second'), dayPeriod: get('dayPeriod') }
  })
  const hm = computed(() => `${parts.value.hour}:${parts.value.minute}`)
  const second = computed(() => parts.value.second)
  const dayPeriod = computed(() => parts.value.dayPeriod)
  const iso = computed(() => now.value.toISOString())
  const dateText = computed(() => dateFormat.value.format(now.value).replace(/(\d+日)(?=\S)/, '$1 '))

  return { parts, hm, second, dayPeriod, iso, dateText }
}

export function provideClock() {
  provide(clockKey, createClock())
}

export function useClock() {
  const clock = inject(clockKey)
  if (!clock) throw new Error('Missing clock provider')
  return clock
}
