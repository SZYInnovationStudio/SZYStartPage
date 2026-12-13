<script setup lang="ts">
import { computed } from 'vue'
import type { SegmentedOption } from '../../types'

const props = defineProps<{ modelValue: string; options: SegmentedOption[]; label: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const index = computed(() =>
  Math.max(
    0,
    props.options.findIndex((option) => option.value === props.modelValue),
  ),
)

function onKeydown(event: KeyboardEvent) {
  const options = props.options.filter(option => !option.disabled)
  if (!options.length) return
  const position = options.findIndex(option => option.value === props.modelValue)
  const delta = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1
    : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0
  if (!delta && !['Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
    : (position + delta + options.length) % options.length
  emit('update:modelValue', options[next].value)
  const group = event.currentTarget as HTMLElement
  group.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')[next]?.focus()
}
</script>

<template>
  <div
    class="seg"
    role="radiogroup"
    @keydown="onKeydown"
    :aria-label="label"
    :style="{ '--count': props.options.length, '--index': index }"
  >
    <span class="seg__thumb" aria-hidden="true" />
    <button
      v-for="option in props.options"
      :key="option.value"
      type="button"
      class="seg__item"
      role="radio"
      :tabindex="option.value === props.modelValue ? 0 : -1"
      :aria-checked="option.value === props.modelValue"
      :disabled="option.disabled"
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.seg {
  position: relative;
  /* 选项的 z-index 只在本控件内部比较，不参与外部的堆叠层级 */
  isolation: isolate;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  min-width: min(195px, 63%);
  padding: 2px;
  border-radius: var(--radius-pill);
  background-color: var(--set-track, var(--field));
}

/* 滑块用 transform 位移：弹簧曲线在这里才显得出「到位即停」 */
.seg__thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--count, 2));
  border-radius: var(--radius-pill);
  background-color: var(--set-thumb, var(--chip-hover));
  transform: translateX(calc(var(--index, 0) * 100%));
}

.seg__item {
  position: relative;
  z-index: 1;
  min-width: var(--hit);
  min-height: var(--hit);
  padding-inline: 9px;
  border-radius: var(--radius-pill);
  color: var(--set-muted, var(--ink-2));
  white-space: nowrap;
  transition:
    color var(--dur-fast) var(--ease-in-out),
    transform var(--dur-fast) var(--ease-press);
}

.seg__item[aria-checked='true'] {
  color: var(--set-accent, var(--ink));
  font-weight: 600;
}

.seg__item:disabled {
  opacity: 0.4;
  cursor: default;
}

.seg__item:not(:disabled):active {
  transform: scale(0.98);
}

@media (max-width: 720px) {
  .seg {
    font-size: 0.875rem;
  }

  .seg__item {
    padding-inline: 7px;
  }
}
</style>
