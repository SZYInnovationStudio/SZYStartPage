<script setup lang="ts">
import { vLens } from '../lib/lens'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Icon from '../icons/Icon.vue'
import EngineMenu from './EngineMenu.vue'
import TranslateMenu from './TranslateMenu.vue'
import { useI18n } from '../i18n'
import { useIsCoarsePointer } from '../composables/useMedia'
import { useSettings } from '../composables/useSettings'
import { ENGINES, getEngine } from '../lib/engines'
import { storeBuild } from '../lib/site'
import { parseInput } from '../lib/input'
import { buildTranslateUrl } from '../lib/translate'
import type { EngineId } from '../types'

const { settings } = useSettings()
const { t } = useI18n()
const isCoarse = useIsCoarsePointer()

const query = ref('')
const editing = ref(false)
const menu = ref<'engine' | 'translate' | null>(null)
const notice = ref('')
const root = ref<HTMLElement | null>(null)
const bar = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const engineButton = ref<HTMLButtonElement | null>(null)
const translateButton = ref<HTMLButtonElement | null>(null)
const composing = ref(false)
/** 下拉菜单的最大高度：按搜索框下方实际可用空间算，保证任何屏幕高度都不溢出视口 */
const menuMax = ref('380px')
const menuAbove = ref(false)

const engine = computed(() => storeBuild ? null : getEngine(settings.value.engine))
const parsed = computed(() => parseInput(query.value))
const hint = computed(() => (parsed.value.type === 'url' ? parsed.value.display : ''))

function openTab(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

async function submit() {
  // 输入法组字中的回车只是上屏，不应该触发跳转
  if (composing.value) return
  const value = query.value.trim()
  if (!value) return

  const result = parsed.value
  if (result.type === 'url') {
    openTab(result.url)
    return
  }
  if (!storeBuild) {
    openTab(getEngine(settings.value.engine).build(value))
    return
  }
  // 商店版尊重浏览器当前设置，不修改或代选默认搜索引擎。
  try {
    await chrome.search.query({ text: value, disposition: 'NEW_TAB' })
  } catch {
    notice.value = t('search.unavailable')
  }
}

function goDirect() {
  if (parsed.value.type === 'url') openTab(parsed.value.url)
}

function clear() {
  query.value = ''
  notice.value = ''
  focusInput()
}

function updateMenuSpace() {
  const rect = bar.value?.getBoundingClientRect()
  if (!rect) return
  const view = window.visualViewport
  const top = view?.offsetTop ?? 0
  const bottom = top + (view?.height ?? window.innerHeight)
  const below = bottom - rect.bottom - 20
  const above = rect.top - top - 20
  menuAbove.value = below < 220 && above > below
  menuMax.value = `${Math.max(0, Math.min(menuAbove.value ? above : below, 540))}px`
}

function toggleMenu(name: 'engine' | 'translate') {
  if (name === 'translate' && !query.value.trim()) {
    notice.value = t('search.translateEmpty')
    focusInput()
    return
  }
  notice.value = ''
  if (menu.value === name) {
    menu.value = null
    return
  }
  updateMenuSpace()
  menu.value = name
}

function closeMenu(restoreFocus = false) {
  const current = menu.value
  menu.value = null
  if (!restoreFocus || !current) return
  nextTick(() => {
    ;(current === 'engine' ? engineButton.value : translateButton.value)?.focus({ preventScroll: true })
  })
}

function selectEngine(id: EngineId) {
  settings.value.engine = id
  if (isCoarse.value) closeMenu(true)
  else focusInput()
}

/** 只构造翻译页地址并交给新标签页，页面内不请求任何翻译接口 */
function translate(target: string) {
  const value = query.value.trim()
  if (!value) return

  settings.value.translateTarget = target
  const url = buildTranslateUrl({
    value: parsed.value.type === 'url' ? parsed.value.url : value,
    target,
    service: settings.value.translateService,
    isUrl: parsed.value.type === 'url',
  })
  openTab(url)
  closeMenu(true)
}

function onFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !root.value?.contains(event.relatedTarget)) closeMenu()
}

function onDocumentPointerDown(event: PointerEvent) {
  if (!menu.value) return
  if ((event.target as Element).closest?.('.menu, .search__engine, .search__translate')) return
  closeMenu()
}

function onInputKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.isComposing || composing.value) return
  event.preventDefault()
  if (menu.value) closeMenu(true)
  else if (notice.value) notice.value = ''
  else input.value?.blur()
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (settings.value.mode !== 'simple') return
  if (event.defaultPrevented || event.isComposing || document.documentElement.classList.contains('is-scroll-locked')) return
  const active = document.activeElement
  const typing =
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    (active instanceof HTMLElement && active.isContentEditable)

  // 按菜单顺序切换。使用物理数字键，兼容 Option + 数字产生特殊字符的键盘布局。
  if (!storeBuild && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    if (composing.value || (typing && active !== input.value)) return
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1] ?? event.key
    const target = ENGINES[Number(digit) - 1]
    if (!target) return
    event.preventDefault()
    if (!event.repeat) selectEngine(target.id)
    return
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    focusInput()
    return
  }

  if (event.key === 'Escape' && menu.value) {
    closeMenu(true)
    return
  }
  if (menu.value || typing || event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  focusInput()
}

/** 移动端键盘弹出后，把搜索框滚回可视区域 */
function keepVisible() {
  if (!isCoarse.value || document.activeElement !== input.value) return
  const viewport = window.visualViewport
  if (viewport && viewport.height < window.innerHeight * 0.8) {
    root.value?.scrollIntoView({ block: 'center' })
  }
}

function onWindowResize() {
  if (menu.value) updateMenuSpace()
}

let focusTimer: number | undefined
function onFocus() {
  editing.value = true
  if (!isCoarse.value) return
  window.clearTimeout(focusTimer)
  focusTimer = window.setTimeout(() => {
    if (document.activeElement === input.value) root.value?.scrollIntoView({ block: 'nearest' })
  }, 280)
}

function focusInput() {
  closeMenu()
  input.value?.focus({ preventScroll: true })
  // 桌面端自动聚焦后再次点击或按快捷键，不会再触发 focus 事件。
  editing.value = true
}

function autoFocusSearch() {
  if (settings.value.mode !== 'simple' || isCoarse.value) return
  input.value?.focus({ preventScroll: true })
  editing.value = false
}

watch(() => settings.value.mode, mode => {
  if (mode === 'wallpaper') {
    closeMenu()
    notice.value = ''
    input.value?.blur()
  } else {
    nextTick(autoFocusSearch)
  }
})

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onGlobalKeydown)
  window.addEventListener('resize', onWindowResize)
  window.visualViewport?.addEventListener('resize', keepVisible)
  window.visualViewport?.addEventListener('resize', onWindowResize)
  window.visualViewport?.addEventListener('scroll', onWindowResize)
  window.addEventListener('scroll', onWindowResize, { passive: true })
  // 桌面端进入页面即可输入；触控端不自动聚焦，避免一打开就弹键盘
  autoFocusSearch()
})

onBeforeUnmount(() => {
  window.clearTimeout(focusTimer)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onGlobalKeydown)
  window.removeEventListener('resize', onWindowResize)
  window.visualViewport?.removeEventListener('resize', keepVisible)
  window.visualViewport?.removeEventListener('resize', onWindowResize)
  window.visualViewport?.removeEventListener('scroll', onWindowResize)
  window.removeEventListener('scroll', onWindowResize)
})

watch(query, () => {
  if (notice.value) notice.value = ''
})
</script>

<template>
  <div ref="root" @focusout="onFocusOut" class="search" :class="{ 'menu-above': menuAbove, 'has-hint': !menu && (hint || notice) }" :style="{ '--menu-max': menuMax }">
    <div ref="bar" class="search__bar">
      <form
        v-lens
        class="search__pill glass glass--refract"
        :class="{ 'is-editing': editing }"
        role="search"
        @click.self="focusInput"
        @submit.prevent="submit"
      >
        <button
          v-if="engine"
          ref="engineButton"
          type="button"
          class="search__btn search__engine"
          :aria-label="t('search.engine') + ' · ' + engine.name"
          :title="t('search.engine') + ' · ' + engine.name"
          aria-haspopup="listbox"
          :aria-expanded="menu === 'engine'"
          @click="toggleMenu('engine')"
        >
          <img class="engine-icon" :src="engine.icon" width="22" height="22" alt="" draggable="false" />
          <Icon name="chevronDown" :size="14" />
        </button>
        <span v-else class="search__engine search__default" aria-hidden="true">
          <Icon name="globe" :size="21" />
        </span>

        <input
          ref="input"
          v-model="query"
          class="search__input"
          type="text"
          size="1"
          :placeholder="t('search.placeholder')"
          :aria-label="t(storeBuild ? 'search.default' : 'search.placeholder')"
          :title="storeBuild ? t('search.default') : undefined"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="search"
          @compositionstart="composing = true; editing = true"
          @compositionend="composing = false"
          @keydown="onInputKeydown"
          @focus="onFocus"
          @blur="editing = false"
          @input="editing = true"
          @click="editing = true"
          @pointerdown="closeMenu()"
        />

        <button
          v-if="query"
          type="button"
          class="search__btn search__btn--clear"
          :aria-label="t('search.clear')"
          :title="t('search.clear')"
          @click="clear"
        >
          <Icon name="x" :size="16" />
        </button>

        <button
          ref="translateButton"
          type="button"
          class="search__btn search__translate"
          :aria-label="t('search.translate')"
          :title="t('search.translate')"
          aria-haspopup="menu"
          :aria-expanded="menu === 'translate'"
          @click="toggleMenu('translate')"
        >
          <Icon name="translate" :size="21" />
        </button>
        <button type="submit" class="search__btn search__submit" :aria-label="t('search.submit')"
          :title="t('search.submit')" @click="!query.trim() && focusInput()">
          <Icon :name="query.trim() ? 'arrowRight' : 'search'" :size="22" />
        </button>
      </form>

      <!-- 下拉菜单与胶囊是兄弟节点，不是子节点：避免嵌套 backdrop-filter 造成滚动掉帧 -->
      <Transition name="menu-pop">
        <EngineMenu
          v-if="!storeBuild && menu === 'engine'"
          :active="settings.engine"
          @select="selectEngine"
          @close="closeMenu(true)"
        />
      </Transition>
      <Transition name="menu-pop">
        <TranslateMenu
          v-if="menu === 'translate'"
          :is-url="parsed.type === 'url'"
          @select="translate"
          @close="closeMenu(true)"
        />
      </Transition>
    </div>

    <div v-show="!menu" class="hint-row" :class="{ 'is-visible': hint || notice }">
      <div>
        <button
          v-if="hint"
          type="button"
          class="hint glass glass--interactive"
          @click="goDirect"
        >
          <Icon name="enter" :size="14" />
          <span class="hint__label">{{ t('search.direct') }}</span>
          <span class="hint__url">{{ hint }}</span>
        </button>
        <p v-else-if="notice" class="hint hint--notice glass" role="status">
          {{ notice }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.search {
  position: relative;
  z-index: 32;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: min(100%, 616px);
  scroll-margin-block: 12px;
}

.search__bar {
  position: relative;
  width: 100%;
}

.search__pill {
  --focus-glow: 178 235 255;
  --focus-fill: rgb(12 24 30 / 0.54);
  --focus-ring: 1px rgb(var(--focus-glow) / 0.64);
  display: flex;
  align-items: center;
  gap: 2px;
  height: 60px;
  padding-inline: 14px 10px;
  border-radius: var(--radius-pill);
  cursor: text;
  transition:
    background-color 240ms ease,
    transform 300ms var(--ease-spring);
}

html[data-tone='light'] .search__pill {
  --focus-glow: 37 122 135;
  --focus-fill: rgb(255 255 255 / 0.76);
}

/* 外沿柔光单独淡入，保留原有高光、折射和按钮的点击区域。 */
.search__pill::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow:
    inset 0 0 3px 1px rgb(255 255 255 / 0.46),
    0 0 0 var(--focus-ring),
    0 0 0 4px rgb(var(--focus-glow) / 0.14),
    0 5px 26px rgb(var(--focus-glow) / 0.2);
  opacity: 0;
  transition: opacity 220ms ease;
}

.search__pill.is-editing::after { opacity: 1; }
.search__input:focus-visible { outline: none; }
html[data-kb] .search__pill { --focus-ring: 2px var(--focus); }

@media (prefers-reduced-motion: no-preference) {
  .search__pill.is-editing { transform: translateY(-2px); }
}

.search__pill.is-editing { background-color: var(--focus-fill); }

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .search__pill.is-editing { background-color: var(--page-bg); }
}

@media (forced-colors: active), (prefers-contrast: more) {
  .search__pill.is-editing { outline: 2px solid currentColor; }
}

.search__btn {
  display: inline-grid;
  place-items: center;
  width: var(--hit);
  height: var(--hit);
  flex: none;
  border-radius: var(--radius-pill);
  color: var(--ink-2);
  transition:
    color var(--dur-fast) var(--ease-spring),
    background-color var(--dur-fast) var(--ease-spring);
}

@media (hover: hover) {
  .search__btn:hover {
    color: var(--ink);
    background-color: var(--field);
  }
}

.search__engine {
  position: relative;
  display: flex;
  justify-content: center;
  gap: 4px;
  width: 54px;
  margin-right: 10px;
}

.search__default {
  flex: none;
  align-items: center;
  color: var(--ink-2);
  height: var(--hit);
  pointer-events: none;
}

.search__engine::after {
  content: '';
  position: absolute;
  right: -5px;
  width: 1px;
  height: 20px;
  background: currentColor;
  opacity: 0.3;
}

.search__submit { color: var(--ink); }
.search__input:not(:placeholder-shown) ~ .search__submit {
  color: var(--page-bg);
  background: var(--ink);
}

html[data-backdrop='wallpaper'] .search__pill {
  text-shadow: 0 1px 6px rgb(var(--shade) / 0.35);
}
.search__input, .search__input::placeholder { text-shadow: inherit; }
.search__input::placeholder { color: var(--ink-2); }
.search__btn--clear {
  color: var(--ink-3);
}

.search__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  text-overflow: ellipsis;
  padding-inline: 6px;
  /* 不小于 16px：iOS 聚焦时不会放大页面 */
  font-size: 16px;
  letter-spacing: 0.035em;
  color: var(--ink);
}

.hint-row {
  position: absolute;
  top: 100%;
  max-width: 100%;
  pointer-events: none;
}
.hint-row.is-visible { pointer-events: auto; }
.hint-row > div { display: flex; justify-content: center; min-width: 0; }

.hint {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  min-height: 44px;
  margin-top: 8px;
  padding-inline: 14px;
  border-radius: var(--radius-pill);
  color: var(--ink-2);
  font-size: var(--fs-small);
}

.hint__label {
  flex: none;
}

.hint__url {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink);
}

.hint--notice {
  cursor: default;
  color: var(--ink-3);
}

@media (max-width: 720px), (max-height: 500px) {
  .search { width: min(calc(100% - 12px), 616px); }
  .search__pill {
    height: 52px;
    padding-inline: 6px;
    gap: 0;
  }
  .search__engine { width: 46px; margin-right: 6px; gap: 1px; }
  .search__input { letter-spacing: 0; }
  .engine-icon { width: 20px; height: 20px; }
}
@media (max-width: 380px) {
  .search { width: 100%; }
  .search__submit {
    display: none;
  }
}
</style>
