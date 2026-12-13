<script setup lang="ts">
import Icon from '../../icons/Icon.vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min: number
    max: number
    label: string
    step?: number
    unit?: string
  }>(),
  { step: 1, unit: '' },
)
const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

function step(delta: number) {
  const next = Math.min(props.max, Math.max(props.min, props.modelValue + delta * props.step))
  if (next !== props.modelValue) emit('update:modelValue', next)
}
</script>

<template>
  <div class="stepper" role="group" :aria-label="props.label">
    <button
      type="button"
      class="icon-btn"
      :aria-label="`${props.label} −`"
      :disabled="props.modelValue <= props.min"
      @click="step(-1)"
    >
      <Icon name="minus" :size="18" />
    </button>
    <output class="stepper__value" aria-live="polite">{{ props.modelValue }}{{ props.unit }}</output>
    <button
      type="button"
      class="icon-btn"
      :aria-label="`${props.label} +`"
      :disabled="props.modelValue >= props.max"
      @click="step(1)"
    >
      <Icon name="plus" :size="18" />
    </button>
  </div>
</template>

<style scoped>
.stepper {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--radius-pill);
  background-color: var(--field);
}

.stepper__value {
  min-width: 28px;
  text-align: center;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
</style>
