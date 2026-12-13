<script setup lang="ts">
import { computed } from 'vue'
import { ICONS, type IconName } from './paths'

const props = withDefaults(defineProps<{ name: IconName; size?: number | string }>(), {
  size: 20,
})

// 图标内容是本文件里手写的静态路径，不含任何外部输入
const inner = computed(() => ICONS[props.name])
</script>

<template>
  <svg
    class="icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    v-html="inner"
  />
</template>
