<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import AppFooter from './components/AppFooter.vue'
import PageQuote from './components/PageQuote.vue'
import BookmarkBar from './components/BookmarkBar.vue'
import BookmarkDialog from './components/BookmarkDialog.vue'
import ClockDisplay from './components/ClockDisplay.vue'
import LiquidRefractionDefs from './components/LiquidRefractionDefs.vue'
import SearchBox from './components/SearchBox.vue'
import SettingsDialog from './components/SettingsDialog.vue'
import TopControls from './components/TopControls.vue'
import WallpaperLayer from './components/WallpaperLayer.vue'
import { useSettings } from './composables/useSettings'
import { useWallpaper } from './composables/useWallpaper'
import { provideClock } from './composables/useClock'
import { useIdle } from './composables/useIdle'
import { useMediaQuery } from './composables/useMedia'

const { settings } = useSettings()
const { init } = useWallpaper()

provideClock()
const idle = useIdle()

const settingsOpen = ref(false)
const bookmarksOpen = ref(false)
const stage = ref<HTMLElement | null>(null)
const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
// 实际淡入的是内部玻璃。显式告诉 Vue 等多久再清理过渡类、隐藏外层。
const homeDuration = computed(() => reduceMotion.value
  ? { enter: 100, leave: 100 }
  : { enter: 360, leave: 145 })

function openBookmarks() {
  settingsOpen.value = false
  bookmarksOpen.value = true
}

function closeDialog() {
  settingsOpen.value = false
  bookmarksOpen.value = false
}

watch(
  () => settings.value.mode,
  async (mode) => {
    const root = stage.value
    const targets = [
      root?.querySelector<HTMLElement>('.clock__time'),
      root?.querySelector<HTMLElement>('.clock__date'),
    ].filter((el): el is HTMLElement => Boolean(el))
    if (!targets.length) return

    if (mode === 'wallpaper') {
      for (const el of root?.querySelectorAll<HTMLElement>('.search, .bookmarks') ?? []) {
        const rect = el.getBoundingClientRect()
        el.style.setProperty('--exit-top', `${rect.top}px`)
        el.style.setProperty('--exit-left', `${rect.left}px`)
        el.style.setProperty('--exit-width', `${rect.width}px`)
      }
    }

    if (reduceMotion.value) return

    const before = targets.map((el) => el.getBoundingClientRect())
    await nextTick()
    const easing = getComputedStyle(targets[0]).getPropertyValue('--ease-spring').trim()
    targets.forEach((el, index) => {
      el.getAnimations()
        .filter((animation) => animation.id === 'clock-mode')
        .forEach((animation) => animation.cancel())
      const from = before[index]
      const to = el.getBoundingClientRect()
      if (!to.height || !from.height) return
      const dy = from.top - to.top + (from.height - to.height) / 2
      el.animate(
        [{ transform: `translateY(${dy}px) scale(${from.height / to.height})` }, { transform: 'none' }],
        { id: 'clock-mode', duration: 440, easing },
      )
    })
  },
)

onMounted(() => {
  void init()
})
</script>

<template>
  <div class="app">
    <WallpaperLayer />
    <TopControls @open-settings="settingsOpen = true" />

    <main class="main" :class="{ 'main--simple': settings.mode === 'simple' }">
      <div ref="stage" class="stage">
        <ClockDisplay :mode="settings.mode" :idle="idle" />
        <Transition name="home" :duration="homeDuration">
          <SearchBox v-show="settings.mode === 'simple'" />
        </Transition>
        <Transition name="home" :duration="homeDuration">
          <BookmarkBar v-show="settings.mode === 'simple'" @open-all="bookmarksOpen = true" />
        </Transition>
      </div>
      <div class="main__below">
        <Transition name="fade">
          <PageQuote v-if="settings.mode === 'simple' && settings.showQuote" />
        </Transition>
      </div>
    </main>

    <AppFooter :idle="idle" />

    <!-- 两个面板共用一层遮罩。从设置进入书签管理时保持背景亮度不变。 -->
    <Teleport to="body">
      <Transition name="dialog-dim">
        <div
          v-if="settingsOpen || bookmarksOpen"
          class="dialog__scrim"
          aria-hidden="true"
          @click="closeDialog"
        ></div>
      </Transition>
    </Teleport>
    <SettingsDialog v-model:open="settingsOpen" @open-bookmarks="openBookmarks" />
    <BookmarkDialog v-model:open="bookmarksOpen" />
    <LiquidRefractionDefs />
  </div>
</template>

<style scoped>
.app {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.main {
  --above: 48;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
}

/* 与时钟同步切换布局，保证模式切换前能量出旧位置。 */
.main--simple { --above: 43; }

/* 分开限制上下留白。短屏时顶部控件所需的空间不会再强制底部留出相同高度。 */
.main::before {
  content: '';
  flex: var(--above) 0 0;
  min-height: calc(env(safe-area-inset-top, 0px) + 82px);
}
.main__below {
  flex: calc(100 - var(--above)) 0 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  min-height: min-content;
}
.main__below:empty { min-height: 24px; }

/* 短屏出现直达提示时，给下移的书签让出空间。 */
@media (max-height: 680px) {
  .main--simple .stage:has(.search.has-hint) + .main__below { opacity: 0; visibility: hidden; }
  .main__below { transition: opacity var(--dur-fast) ease, visibility var(--dur-fast); }
}

@media (orientation: landscape) and (max-height: 500px) {
  .main::before { min-height: calc(env(safe-area-inset-top, 0px) + 10px); }
  .main__below:empty { min-height: 10px; }
}

.dialog__scrim {
  position: fixed;
  inset: 0;
  z-index: 99;
  background: var(--scrim);
}

.stage {
  --home-enter: v-bind('homeDuration.enter + "ms"');
  --home-leave: v-bind('homeDuration.leave + "ms"');
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--rhythm);
  width: 100%;
  min-width: 0;
  max-width: var(--content-max);
  margin-inline: auto;
  padding-inline: max(var(--gutter), env(safe-area-inset-left, 0px))
    max(var(--gutter), env(safe-area-inset-right, 0px));
}
</style>
