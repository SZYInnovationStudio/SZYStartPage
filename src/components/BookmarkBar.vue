<script setup lang="ts">
import { vLens } from '../lib/lens'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from '../icons/Icon.vue'
import BookmarkIcon from './BookmarkIcon.vue'
import { useBookmarks } from '../composables/useBookmarks'
import { useI18n } from '../i18n'
import { useSettings } from '../composables/useSettings'

defineEmits<{ 'open-all': [] }>()
const { pinned } = useBookmarks()
const { settings } = useSettings()
const { t } = useI18n()

const list = ref<HTMLElement | null>(null)
const width = ref(0)
const capped = computed(() => pinned.value.slice(0, settings.value.pinnedCount))
// 每个快捷方式的宽度固定，与标题、图标加载和语言无关。为管理入口预留一格。
const columns = computed(() => {
  const count = capped.value.length + 1
  if (!width.value) return count
  const available = Math.max(2, Math.floor(width.value / 68))
  return count <= available ? count : Math.min(available, Math.ceil(count / 2))
})
const shown = computed(() => capped.value.slice(0, columns.value * 2 - 1))
const folded = computed(() => capped.value.length - shown.value.length)
let observer: ResizeObserver
onMounted(() => {
  if (!list.value) return
  width.value = list.value.clientWidth
  observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width) width.value = entry.contentRect.width
  })
  observer.observe(list.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <nav ref="list" class="bookmarks" :aria-label="t('bookmarks.all')">
    <ul class="bookmarks__list" :style="{ '--columns': columns }">
      <li v-for="item in shown" :key="item.id">
        <a class="shortcut" :href="item.url" :title="`${item.title} · ${item.url}`" target="_blank" rel="noopener noreferrer">
          <span v-lens class="shortcut__lens glass glass--interactive glass--refract">
            <BookmarkIcon :title="item.title" :url="item.url" :icon="item.icon" />
          </span>
          <span class="shortcut__title">{{ item.title }}</span>
        </a>
      </li>
      <li>
        <button
          type="button"
          class="shortcut chip--all"
          :aria-label="folded ? t('bookmarks.more', { n: folded }) : t('bookmarks.all')"
          :title="t('bookmarks.all')"
          @click="$emit('open-all')"
        >
          <span v-lens class="shortcut__lens glass glass--interactive glass--refract">
            <span v-if="folded">+{{ folded }}</span>
            <Icon v-else name="grid" :size="21" />
          </span>
          <span class="shortcut__title">{{ t('bookmarks.short') }}</span>
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.bookmarks {
  width: min(100%, 760px);
  min-width: 0;
}

.bookmarks__list {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  max-width: calc(var(--columns) * 88px);
  margin: auto;
  row-gap: 18px;
}

.bookmarks__list li {
  width: calc(100% / var(--columns));
  min-width: 0;
}

.shortcut {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  gap: 8px;
  border-radius: 16px;
}

.shortcut__lens {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  --favicon-size: 22px;
}

.shortcut__title {
  display: block;
  max-width: calc(100% - 4px);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13px;
  font-weight: 550;
  line-height: 1.45;
  letter-spacing: 0.015em;
}

html[data-backdrop='wallpaper'] .shortcut__title {
  text-shadow: var(--time-shadow-strong);
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .shortcut:hover .shortcut__lens { transform: translateY(-3px) scale(1.045); }
}

@media (prefers-reduced-motion: no-preference) {
  .shortcut:active .shortcut__lens { transform: scale(0.93); }
}
@media (max-width: 720px), (max-height: 620px) {
  .bookmarks__list { row-gap: 14px; max-width: calc(var(--columns) * 82px); }
  .shortcut { gap: 6px; }
  .shortcut__lens { width: 44px; height: 44px; --favicon-size: 20px; }
}
</style>
