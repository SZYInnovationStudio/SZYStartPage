<script setup lang="ts">
const props = defineProps<{ modelValue: boolean; label: string; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <button
    type="button"
    class="switch"
    role="switch"
    :aria-checked="props.modelValue"
    :aria-label="props.label"
    :disabled="props.disabled"
    @click="emit('update:modelValue', !props.modelValue)"
  >
    <span class="switch__thumb" aria-hidden="true" />
  </button>
</template>

<style scoped>
.switch {
  position: relative;
  flex: none;
  width: 42px;
  height: 25px;
  padding: 2px;
  border: 1px solid var(--set-switch-border, var(--hairline));
  border-radius: var(--radius-pill);
  background-color: var(--set-field, var(--field));
  transition: background-color 180ms var(--ease-spring);
}

/* 视觉 42×25，热区扩到 50×47 */
.switch::after {
  content: '';
  position: absolute;
  inset: -11px -4px;
}

.switch__thumb {
  display: block;
  width: 19px;
  height: 19px;
  border-radius: var(--radius-pill);
  background-color: var(--set-switch-off, var(--ink-3));
  transition:
    background-color 180ms var(--ease-spring),
    transform 200ms var(--ease-spring);
}

.switch[aria-checked='true'] {
  background-color: var(--set-switch-on, var(--ink));
  border-color: transparent;
}

.switch[aria-checked='true'] .switch__thumb {
  background-color: #fff;
  transform: translateX(17px);
}

.switch:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
