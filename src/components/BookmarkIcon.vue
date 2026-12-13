<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { hostOf } from '../lib/input'
import { extensionBuild } from '../lib/site'

const props = defineProps<{ title: string; url: string; icon?: string }>()
const failed = ref(false)
const host = computed(() => hostOf(props.url).replace(/^www\./, ''))
// 默认书签采用本地单色图形，首屏不向六个站点发起请求。用户指定的图标优先。
const sites = ['github.com', 'zhihu.com', 'bilibili.com', 'juejin.cn', 'weibo.com', 'google.com']
const mark = computed(() => !props.icon && sites.includes(host.value) ? host.value : '')
// 扩展不自动访问用户添加的站点。无内置图标时使用首字母。
const src = computed(() => extensionBuild ? '' : props.icon || (host.value ? `https://${hostOf(props.url)}/favicon.ico` : ''))
const letter = computed(() => ([...props.title.trim()][0] ?? '?').toUpperCase())
watch(src, () => { failed.value = false })
</script>

<template>
  <span class="favicon" aria-hidden="true">
    <span v-if="mark === 'zhihu.com'" class="zhihu">知</span>
    <svg v-else-if="mark" viewBox="0 0 24 24" fill="currentColor">
      <path v-if="mark === 'github.com'" d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-2.05c-3.06.67-3.7-1.29-3.7-1.29-.5-1.27-1.22-1.61-1.22-1.61-1-.69.08-.67.08-.67 1.11.08 1.69 1.14 1.69 1.14.99 1.69 2.58 1.2 3.21.92.1-.72.39-1.2.7-1.48-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.02 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.6 1.51.22 2.63.11 2.91.7.77 1.13 1.75 1.13 2.95 0 4.23-2.58 5.16-5.03 5.43.4.34.75 1.01.75 2.04v3.01c0 .29.2.64.76.53A11 11 0 0 0 12 1Z" />
      <g v-else-if="mark === 'bilibili.com'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2">
        <rect x="2" y="6.5" width="20" height="14" rx="4"/>
        <path d="M7 2.5l4 4m6-4-4 4M8 12v3m8-3v3"/>
      </g>
      <path v-else-if="mark === 'juejin.cn'" d="m12 2 3.3 2.7L12 7.4 8.7 4.7Zm-5.6 5L12 11.4 17.6 7l2.3 1.9-7.9 6.3-7.9-6.3ZM3 12l9 7.1 9-7.1 2.3 1.9-11.3 9L.7 13.9Z"/>
      <g v-else-if="mark === 'weibo.com'">
        <path fill-rule="evenodd" d="M2 13C5 7 12 3 12 8l-.4 1.4c4.4-2.3 6.7-1.4 5.9 1.8C25 14 18.5 21.4 10 21.4 4 21.4-.8 18.2 2 13Zm2.1 3.2c.6 5.1 14.6 3.8 13.3-1.7C16.3 9.5 3.6 11 4.1 16.2Zm3.1.2c-.7-3.6 5.9-5.1 6.6-1.5.7 3.5-5.9 5-6.6 1.5Zm1.3-.2c.2 1.3 2.5.7 2.2-.6-.3-1.2-2.5-.7-2.2.6Z"/>
        <path d="M16 3.2c4.1-.5 7.3 3.4 6.1 7.1M16.4 6a3 3 0 0 1 3 3.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/>
      </g>
      <path v-else d="M22 10.2H12v4h5.8c-.7 2.6-2.8 4.1-5.8 4.1a6.3 6.3 0 1 1 0-12.6c1.7 0 3 .6 4.1 1.6l3-3A10.5 10.5 0 1 0 12 22.5c6.3 0 10.3-4.4 10.3-10.4 0-.7-.1-1.3-.3-1.9Z"/>
    </svg>
    <img v-else-if="src && !failed" :key="src" :src="src" alt="" loading="lazy" decoding="async"
      referrerpolicy="no-referrer" @error="failed = true" />
    <span v-else>{{ letter }}</span>
  </span>
</template>

<style scoped>
.favicon {
  display: inline-grid;
  place-items: center;
  width: var(--favicon-size, 20px);
  height: var(--favicon-size, 20px);
  font: 600 var(--favicon-size, 20px)/1 var(--font-system);
  flex: none;
}
.favicon :is(img, svg) { width: 100%; height: 100%; object-fit: contain; }
.zhihu { font-weight: 500; }
</style>
