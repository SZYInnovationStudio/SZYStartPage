<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '../i18n'
import { useSettings } from '../composables/useSettings'
import { repositoryUrl, studioUrl } from '../lib/site'

const { settings } = useSettings()
const { t } = useI18n()

// 壁纸模式下页脚只极淡显示，无操作时完全隐去
const props = defineProps<{ idle: boolean }>()
const faint = computed(() => settings.value.mode === 'wallpaper')
const hidden = computed(() => faint.value && props.idle)
</script>

<template>
  <footer class="footer" :class="{ 'is-faint': faint, 'is-hidden': hidden }">
    <div class="footer__inner">
      <span>京ICP备2024098823号-4</span>
      <span class="footer__sep" aria-hidden="true">·</span>
      <a
        class="footer__link"
        :href="studioUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ t('footer.by') }}
      </a>
      <span class="footer__sep" aria-hidden="true">·</span>
      <a
        class="footer__link"
        :href="repositoryUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ t('footer.opensource') }}
      </a>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  flex: none;
  padding-top: var(--space-2);
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
  transition: opacity var(--dur-slow) var(--ease-in-out);
}

.footer__inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 2px 10px;
  max-width: var(--content-max);
  margin-inline: auto;
  padding-inline: max(var(--gutter), env(safe-area-inset-left, 0px))
    max(var(--gutter), env(safe-area-inset-right, 0px));
  color: var(--ink-3);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.7;
}

.footer__sep {
  opacity: 0.6;
}

html[data-backdrop='wallpaper'] .footer__inner {
  text-shadow: var(--time-shadow-strong);
}
.footer__link {
  position: relative;
  color: inherit;
  transition: color var(--dur-fast) var(--ease-in-out);
}

/* 文字很小，热区补到 44px 级 */
.footer__link::after {
  content: '';
  position: absolute;
  inset: -12px -6px;
}

@media (hover: hover) {
  .footer__link:hover {
    color: var(--ink-2);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

.footer__link:focus-visible {
  color: var(--ink-2);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* 壁纸模式：极淡 */
.footer.is-faint {
  opacity: 0.75;
}

.footer.is-hidden:not(:focus-within) {
  opacity: 0;
  pointer-events: none;
}

/* 窄屏隐藏分隔点，避免换行后行首出现一个孤零零的「·」 */
@media (max-width: 520px) {
  .footer__sep {
    display: none;
  }

  .footer__inner {
    gap: 4px 14px;
    padding-inline: 14px;
    font-size: 11px;
  }
}
</style>
