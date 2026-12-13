<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Icon from '../icons/Icon.vue'
import { useI18n } from '../i18n'
import { useMenuNavigation } from '../composables/useMenuNav'
import { useSettings } from '../composables/useSettings'
import { TRANSLATE_LANGS } from '../lib/translate'
import type { TranslateService } from '../types'

const props = defineProps<{ isUrl: boolean }>()
const emit = defineEmits<{ select: [string]; close: [] }>()

const { t, locale } = useI18n()
const { settings } = useSettings()

const list = ref<HTMLElement | null>(null)
const { onKeydown, focusCurrent } = useMenuNavigation(list, () => emit('close'))

const services: Array<{ id: TranslateService; name: string }> = [
  { id: 'google', name: 'Google' },
  { id: 'baidu', name: '百度' },
]

function setService(id: TranslateService) {
  settings.value.translateService = id
}

onMounted(() => focusCurrent('[aria-current="true"]'))
</script>

<template>
  <div class="menu menu--translate glass glass--panel glass--float glass--refract" @keydown="onKeydown">
    <p class="menu__title">{{ t('search.translateTo') }}</p>

    <div ref="list" class="menu__list" role="menu">
      <button
        v-for="lang in TRANSLATE_LANGS"
        :key="lang.id"
        type="button"
        class="menu__item"
        role="menuitem"
        data-menu-item
        :aria-current="lang.id === settings.translateTarget"
        @click="emit('select', lang.id)"
      >
        <span class="menu__label">{{ lang.names[locale] }}</span>
        <Icon v-if="lang.id === settings.translateTarget" name="check" :size="16" class="menu__check" />
      </button>
    </div>

    <div class="menu__footer">
      <p class="menu__title">{{ t('search.service') }}</p>
      <div class="menu__services" role="radiogroup" :aria-label="t('search.service')">
        <button
          v-for="service in services"
          :key="service.id"
          type="button"
          class="menu__service"
          role="radio"
          :aria-checked="(props.isUrl ? 'google' : settings.translateService) === service.id"
          :disabled="props.isUrl && service.id === 'baidu'"
          @click="setService(service.id)"
        >
          {{ service.name }}
        </button>
      </div>
      <p v-if="props.isUrl" class="menu__note">{{ t('search.urlModeNote') }}</p>
    </div>
  </div>
</template>

<style scoped>
.menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 40;
  transform-origin: top right;
  width: min(268px, calc(100vw - 2 * var(--gutter)));
  /* 高度由搜索框按下方可用空间给出（--menu-max），保证不溢出视口 */
  max-height: var(--menu-max, 380px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border-radius: var(--radius-panel);
}

.menu__title {
  padding: 8px 10px 4px;
  color: var(--ink-3);
  font-size: var(--fs-small);
}

.menu__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: var(--hit);
  padding-inline: 10px;
  border-radius: var(--radius-pill);
  color: var(--ink);
  font-size: var(--fs-ui);
  text-align: left;
  transition: background-color var(--dur-fast) var(--ease-spring);
}

.menu__item:hover,
.menu__item:focus-visible {
  background-color: var(--field);
}

.menu__label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu__check {
  color: var(--ink-2);
}

.menu__footer {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--hairline);
}

.menu__services {
  display: flex;
  gap: 6px;
  padding: 2px 4px 4px;
}

.menu__service {
  flex: 1;
  min-height: var(--hit);
  border-radius: var(--radius-pill);
  background-color: var(--field);
  color: var(--ink-2);
  font-size: var(--fs-small);
  transition:
    background-color var(--dur-fast) var(--ease-spring),
    color var(--dur-fast) var(--ease-in-out);
}

.menu__service[aria-checked='true'] {
  background-color: var(--field-hover);
  color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--ink-3);
}

.menu__service:disabled {
  opacity: 0.4;
  cursor: default;
}

.menu__note {
  padding: 2px 10px 6px;
  color: var(--ink-3);
  font-size: var(--fs-small);
  line-height: 1.45;
}
</style>
