<script setup lang="ts">
import { computed } from 'vue'
import ClockDigits from './ClockDigits.vue'
import { useClock } from '../composables/useClock'
import { useSettings } from '../composables/useSettings'

const props = defineProps<{ mode: 'simple' | 'wallpaper'; idle: boolean }>()

const { settings } = useSettings()
const { hm, second, dayPeriod, iso, dateText } = useClock()

// 壁纸模式：无操作 3 秒后时间轻微降透明度，交互后恢复；始终可见
const dimmed = computed(() => props.mode === 'wallpaper' && props.idle)
</script>

<template>
  <div class="clock" :class="[`clock--${mode}`, { 'is-dimmed': dimmed }]">
    <time class="clock__time" :datetime="iso">
      <ClockDigits class="clock__hm" :text="hm" />
      <ClockDigits v-if="settings.showSeconds" class="clock__sec" :text="':' + second" />
      <span v-if="settings.hour12 && dayPeriod" class="clock__period">{{ dayPeriod }}</span>
    </time>
    <p v-if="settings.showDate" class="clock__date">{{ dateText }}</p>
  </div>
</template>

<style scoped>
.clock {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  text-align: center;
  color: var(--ink);
  transition: opacity var(--dur-slow) var(--ease-in-out);
}

.clock.is-dimmed {
  opacity: 0.85;
}

.clock__time {
  display: inline-flex;
  align-items: baseline;
  font-family: var(--font-time);
  font-size: var(--fs-time);
  font-weight: 390;
  line-height: 1.05;
  color: var(--ink);
}

.clock__hm { --digit-spacing: -0.035em; }

.clock__sec {
  margin-left: 0.1em;
  font-size: 0.49em;
  font-weight: 400;
  color: var(--ink-2);
}

.clock__period {
  margin-left: 0.32em;
  font-size: 0.3em;
  font-weight: 500;
  letter-spacing: 0.02em;
  color: var(--ink-2);
}

.clock__date {
  color: var(--ink-2);
  font-size: clamp(0.875rem, 1.25vw, 1rem);
  letter-spacing: 0.09em;
  font-weight: 500;
}

html[data-backdrop='wallpaper'] .clock__time {
  text-shadow: var(--time-shadow);
}
html[data-backdrop='wallpaper'] .clock__date {
  color: var(--ink);
  text-shadow: var(--time-shadow-strong);
}

/* 壁纸模式：大号时间像锁屏；日期跟随「显示日期」开关，用与时间相同的颜色与投影保证可读 */
.clock--wallpaper {
  gap: calc(var(--space-2) * 1.5);
}

.clock--wallpaper .clock__time {
  font-size: var(--fs-time-wallpaper);
  font-weight: 300;
  color: var(--time-color);
  text-shadow: var(--time-shadow);
}

.clock--wallpaper .clock__sec { font-size: 0.52em; }

.clock--wallpaper .clock__date {
  color: var(--time-color);
  font-size: clamp(1rem, 2vw, 1.375rem);
  letter-spacing: 0.08em;
  text-shadow: var(--time-shadow-strong);
}
</style>
