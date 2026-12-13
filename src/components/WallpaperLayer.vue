<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettings } from '../composables/useSettings'
import { DEFAULT_WALLPAPER, useWallpaper } from '../composables/useWallpaper'

const { settings } = useSettings()
const { currentUrl, backdrop, onImageError } = useWallpaper()
const loadedUrl = ref('')
const soft = computed(() => settings.value.simpleBackdrop === 'soft')
</script>

<template>
  <Transition name="wall">
    <div v-if="backdrop === 'wallpaper'" class="wallpaper" :class="{ 'is-preset': currentUrl === DEFAULT_WALLPAPER }" aria-hidden="true">
      <Transition name="wall" appear>
        <img
          :key="currentUrl"
          class="wallpaper__img"
          :class="{ 'wallpaper__img--soft': soft, 'is-ready': loadedUrl === currentUrl }"
          :src="currentUrl"
          alt=""
          decoding="async"
          fetchpriority="high"
          @load="loadedUrl = ($event.target as HTMLImageElement).getAttribute('src') || ''"
          @error="onImageError"
        />
      </Transition>
    </div>
  </Transition>
</template>

<style scoped>
.wallpaper {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  background: var(--page-bg);
}

.wallpaper.is-preset {
  background:
    radial-gradient(ellipse at 85% 14%, #879d4b, transparent 44%),
    radial-gradient(ellipse at 25% 95%, #586148, transparent 48%),
    linear-gradient(135deg, #162913, #374829 50%, #17201e);
}

.wallpaper__img {
  opacity: 0;
  transition: opacity 400ms ease;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.wallpaper__img.is-ready { opacity: 1; }
.wallpaper__img.wall-leave-to { opacity: 0; }

.wallpaper__img--soft {
  /* 只处理一个位图。外扩模糊半径以避免屏幕四边漏底。 */
  inset: calc(var(--soft-blur) * -2);
  width: calc(100% + var(--soft-blur) * 4);
  height: calc(100% + var(--soft-blur) * 4);
  filter: blur(var(--soft-blur));
}

.wallpaper::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% 46%, rgb(var(--shade) / 0.32), rgb(var(--shade) / 0.12) 53%, transparent 90%),
    linear-gradient(to top, rgb(var(--shade) / 0.36), transparent 23%, transparent 80%, rgb(var(--shade) / 0.15));
}
</style>
