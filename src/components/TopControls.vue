<script setup lang="ts">
import { vLens } from '../lib/lens'
import Icon from '../icons/Icon.vue'
import { useSettings } from '../composables/useSettings'
import { useI18n } from '../i18n'

const { settings } = useSettings()
const { t } = useI18n()
defineEmits<{ 'open-settings': [] }>()

function toggleMode() {
  settings.value.mode = settings.value.mode === 'simple' ? 'wallpaper' : 'simple'
}
</script>

<template>
  <header class="topbar">
    <div v-lens class="topbar__inner glass glass--refract">
      <button
        type="button"
        class="icon-btn"
        :aria-label="settings.mode === 'simple' ? t('mode.toWallpaper') : t('mode.toSimple')"
        :title="settings.mode === 'simple' ? t('mode.toWallpaper') : t('mode.toSimple')"
        @click="toggleMode"
      >
        <Transition name="icon-swap" mode="out-in">
          <Icon :key="settings.mode" :name="settings.mode === 'simple' ? 'image' : 'search'" :size="21" />
        </Transition>
      </button>
      <button
        type="button"
        class="icon-btn"
        :aria-label="t('settings.title')"
        :title="t('settings.title')"
        @click="$emit('open-settings')"
      >
        <Icon name="sliders" :size="21" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + clamp(14px, 3.2vh, 32px));
  right: max(env(safe-area-inset-right, 0px), clamp(18px, 3vw, 52px));
  z-index: 30;
}

.topbar__inner {
  display: flex;
  align-items: center;
  padding: 3px 6px;
  gap: 5px;
  border-radius: var(--radius-pill);
}

.topbar__inner::after {
  content: '';
  position: absolute;
  left: 50%;
  width: 1px;
  height: 18px;
  background: currentColor;
  opacity: 0.25;
}
.icon-btn { color: var(--ink); }
</style>
