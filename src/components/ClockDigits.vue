<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <span class="digits">
    <span v-for="(char, index) in text" :key="index" :class="{ number: char !== ':' }">{{ char }}</span>
  </span>
</template>

<style scoped>
/* 思源宋体中 1 比 0 窄。每位按 0 的宽度居中，冒号保留自然字宽。 */
.digits {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--digit-spacing, 0em);
}

.number {
  display: inline-block;
  width: calc(1ch + var(--digit-spacing, 0em));
  text-align: center;
}
</style>
