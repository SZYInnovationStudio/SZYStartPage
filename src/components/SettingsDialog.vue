<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import DialogShell from './DialogShell.vue'
import ClockDigits from './ClockDigits.vue'
import BookmarkIcon from './BookmarkIcon.vue'
import UiSegmented from './ui/UiSegmented.vue'
import UiSwitch from './ui/UiSwitch.vue'
import Icon from '../icons/Icon.vue'
import { extensionBuild, pluginUrl, repositoryUrl, studioUrl } from '../lib/site'
import { LOCALES, useI18n } from '../i18n'
import { BLUR_MAX, BLUR_MIN, FONT_IDS, PINNED_MAX, PINNED_MIN, useSettings } from '../composables/useSettings'
import { useBookmarks } from '../composables/useBookmarks'
import { MAX_UPLOAD_MB, useWallpaper } from '../composables/useWallpaper'
import { useClock } from '../composables/useClock'
import type { FontId, Locale, Material, SegmentedOption, ThemePreference, WallpaperSource } from '../types'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ 'update:open': [boolean]; 'open-bookmarks': [] }>()

const { settings, locale, font, refractSupported } = useSettings()
const {
  wallpaper, currentUrl, status, imageTone: previewTone, loading, onImageError,
  loadBing, useDefault, setFromUpload, setFromUrl, cancelPending,
} = useWallpaper()
const source = ref(settings.value.wallpaperSource)
const { pinned } = useBookmarks()
const { t, messages } = useI18n()

const fileInput = ref<HTMLInputElement | null>(null)
const linkInput = ref('')
const message = ref('')
const { parts: clock, dateText: previewDate } = useClock()
const blur = ref(settings.value.simpleBackdropBlur)

const sections = ['appearance', 'wallpaper', 'time', 'bookmarks', 'about'] as const
const tab = ref<(typeof sections)[number]>('appearance')
const tabList = ref<HTMLElement>()
const direction = ref(0)
let tabObserver: ResizeObserver | undefined
const downloading = ref(false)
const downloadFailed = ref(false)

async function downloadPlugin(event: MouseEvent) {
  if (extensionBuild || location.protocol === 'file:' || event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()
  if (downloading.value) return
  downloading.value = true
  downloadFailed.value = false
  try {
    // 一些静态服务在文件尚未发布时会返回首页，不能把 HTML 保存为 ZIP。
    const response = await fetch(pluginUrl)
    if (!response.ok) throw new Error('Unavailable')
    const file = await response.blob()
    if (await file.slice(0, 2).text() !== 'PK') throw new Error('Invalid ZIP')
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = 'plugin.zip'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
  } catch {
    downloadFailed.value = true
  } finally {
    downloading.value = false
  }
}

const themeOptions = computed<SegmentedOption[]>(() => [
  { value: 'system', label: t('theme.system') },
  { value: 'light', label: t('theme.light') },
  { value: 'dark', label: t('theme.dark') },
])
const materialOptions = computed<SegmentedOption[]>(() => [
  { value: 'frosted', label: t('material.frosted') },
  { value: 'liquid', label: t('material.liquid') },
])
const timeOptions = computed<SegmentedOption[]>(() => [
  { value: '24', label: t('time.hour24') },
  { value: '12', label: t('time.hour12') },
])
const sourceOptions = computed<SegmentedOption[]>(() => [
  { value: 'default', label: t('wallpaper.default') },
  { value: 'bing', label: t('wallpaper.bing') },
  { value: 'upload', label: t('wallpaper.upload') },
  { value: 'url', label: t('wallpaper.link') },
])
const toneOptions = computed<SegmentedOption[]>(() => [
  { value: 'auto', label: t('wallpaper.tone.auto') },
  { value: 'dark', label: t('wallpaper.tone.dark') },
  { value: 'light', label: t('wallpaper.tone.light') },
])
const backdropOptions = computed<SegmentedOption[]>(() => [
  { value: 'solid', label: t('wallpaper.backdrop.solid') },
  { value: 'soft', label: t('wallpaper.backdrop.soft') },
])
const pinnedCounts = Array.from({ length: PINNED_MAX - PINNED_MIN + 1 }, (_, index) => PINNED_MIN + index)

const hourValue = computed(() => (settings.value.hour12 ? '12' : '24'))

const statusText = computed(() => {
  switch (status.value) {
    case 'loading':
      return t('wallpaper.status.loading')
    case 'ok':
      return t('wallpaper.status.ok')
    case 'mirror':
      return t('wallpaper.status.mirror')
    case 'fallback':
      return t('wallpaper.status.fallback')
    case 'custom':
      return t('wallpaper.status.custom')
    default:
      return ''
  }
})

const previewDigits = computed(() =>
  [clock.value.hour, clock.value.minute, settings.value.showSeconds ? clock.value.second : '']
    .filter(Boolean)
    .join(':'),
)
const previewPinned = computed(() => pinned.value.slice(0, settings.value.pinnedCount))
const previewBlur = computed(() => (settings.value.simpleBackdrop === 'soft' ? blur.value * 0.45 : 0))
function positionIndicator() {
  const tabs = tabList.value
  const active = tabs?.querySelector<HTMLElement>('[aria-selected="true"]')
  if (!tabs || !active?.offsetWidth) return
  tabs.style.setProperty('--tab-x', `${active.offsetLeft}px`)
  tabs.style.setProperty('--tab-width', `${active.offsetWidth}px`)
}

watch(tab, (value, old) => {
  downloadFailed.value = false
  tabList.value?.closest('.dialog__body')?.scrollTo({ top: 0 })
  direction.value = Math.sign(sections.indexOf(value) - sections.indexOf(old))
})
watch(tab, positionIndicator, { flush: 'post' })

watch(
  () => props.open,
  async (open) => {
    tabObserver?.disconnect()
    if (!open) return
    downloadFailed.value = false
    direction.value = 0
    if (!loading.value) source.value = settings.value.wallpaperSource
    message.value = ''
    linkInput.value = wallpaper.value.source === 'url' ? wallpaper.value.url : ''
    await nextTick()
    if (!props.open) return
    positionIndicator()
    tabObserver = new ResizeObserver(positionIndicator)
    tabList.value?.querySelectorAll('button').forEach((button) => tabObserver?.observe(button))
  },
)

onBeforeUnmount(() => {
  tabObserver?.disconnect()
})

watch(
  () => settings.value.simpleBackdropBlur,
  (value) => {
    blur.value = value
  },
)
watch(blur, (value) => {
  document.documentElement.style.setProperty('--soft-blur', `${value}px`)
})

function switchTab(event: KeyboardEvent) {
  const index = sections.indexOf(tab.value)
  const targets: Record<string, number> = {
    ArrowRight: (index + 1) % sections.length,
    ArrowLeft: (index + sections.length - 1) % sections.length,
    Home: 0,
    End: sections.length - 1,
  }
  if (!Object.hasOwn(targets, event.key)) return
  event.preventDefault()
  tab.value = sections[targets[event.key]]
  const tabs = event.currentTarget as HTMLElement
  tabs.querySelectorAll('button')[targets[event.key]]?.focus()
}

function saveBlur(event: Event) {
  settings.value.simpleBackdropBlur = Number((event.target as HTMLInputElement).value)
}

function setLocale(value: string) {
  locale.value = value as Locale
}

function setTheme(value: string) {
  settings.value.theme = value as ThemePreference
}

function setMaterial(value: string) {
  settings.value.material = value as Material
}

function setHour(value: string) {
  settings.value.hour12 = value === '12'
}

function setFont(id: FontId) {
  font.value = id
}

async function showResult(operation: ReturnType<typeof loadBing>) {
  message.value = ''
  const result = await operation
  if (result === 'cancelled') return
  if (result === 'ok') source.value = wallpaper.value.source
  if (result === 'too-large') message.value = t('wallpaper.tooLarge', { n: MAX_UPLOAD_MB })
  if (result === 'save-failed') message.value = t('wallpaper.saveFailed')
  if (result === 'load-failed') message.value = t('wallpaper.loadFailed')
  if (result === 'url-invalid') message.value = t('wallpaper.urlInvalid')
}

function setSource(value: string) {
  cancelPending()
  source.value = value as WallpaperSource
  message.value = ''
  if (value === 'bing') void showResult(loadBing())
  if (value === 'default') void showResult(useDefault())
}

function setTone(value: string) {
  settings.value.wallpaperTone = value === 'light' || value === 'dark' ? value : 'auto'
}

function setBackdrop(value: string) {
  settings.value.simpleBackdrop = value === 'soft' ? 'soft' : 'solid'
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void showResult(setFromUpload(file))
  input.value = ''
}
</script>

<template>
  <DialogShell :open="props.open" :title="t('settings.title')" @update:open="emit('update:open', $event)">
    <div class="settings-content" :class="{ 'has-switched': direction !== 0 }" :style="{ '--direction': direction }">
      <div
        ref="tabList"
        class="settings-tabs"
        role="tablist"
        :aria-label="t('settings.title')"
        @keydown="switchTab"
      >
        <button
          v-for="id in sections"
          :id="`tab-${id}`"
          :key="id"
          type="button"
          role="tab"
          :aria-selected="tab === id"
          :tabindex="tab === id ? 0 : -1"
          :aria-controls="`panel-${id}`"
          @click="tab = id"
        >
          {{ t(`group.${id}`) }}
        </button>
      </div>

      <div class="wall-preview" :class="{ 'preview-light': previewTone === 'dark' }" :aria-hidden="tab !== 'about'">
        <Transition name="wall">
          <img
            v-if="currentUrl"
            :key="currentUrl"
            :src="currentUrl"
            @error="onImageError"
            alt=""
            :style="{ filter: `blur(${previewBlur}px)` }"
          />
        </Transition>
        <div v-if="tab === 'about'" class="about-brand">
          <h3 lang="zh-CN">{{ messages['zh-CN']['app.title'] }}</h3>
          <span lang="en">{{ messages.en['app.title'] }}</span>
        </div>
        <span v-else class="preview-time">
          <ClockDigits :text="previewDigits" />
          <small v-if="clock.dayPeriod">{{ clock.dayPeriod }}</small>
        </span>
        <span
          v-if="settings.mode === 'wallpaper' && tab !== 'bookmarks' && tab !== 'about' && settings.showDate"
          class="preview-date"
        >
          {{ previewDate }}
        </span>
        <div v-if="tab === 'bookmarks' && previewPinned.length" class="preview-bookmarks">
          <BookmarkIcon
            v-for="item in previewPinned"
            :key="item.id"
            :title="item.title"
            :url="item.url"
            :icon="item.icon"
          />
        </div>
      </div>

      <!-- 外观 -->
      <section
        v-show="tab === 'appearance'"
        id="panel-appearance"
        role="tabpanel"
        aria-labelledby="tab-appearance"
      >
        <label class="settings-row">
          <span id="language-label">{{ t('settings.language') }}</span>
          <select
            class="text-field select-field"
            aria-labelledby="language-label"
            :value="locale"
            @change="setLocale(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="value in LOCALES" :key="value" :value="value">{{ t(`lang.${value}`) }}</option>
          </select>
        </label>

        <div class="settings-row">
          <span id="theme-label">{{ t('theme.label') }}</span>
          <UiSegmented
            :model-value="settings.theme"
            :options="themeOptions"
            :label="t('theme.label')"
            @update:model-value="setTheme"
          />
        </div>

        <div class="settings-row">
          <span id="material-label">{{ t('group.material') }}</span>
          <UiSegmented
            :model-value="settings.material"
            :options="materialOptions"
            :label="t('group.material')"
            @update:model-value="setMaterial"
          />
        </div>

        <Transition name="fold">
          <div v-if="settings.material === 'liquid'" class="fold">
            <div>
              <label class="settings-row">
                <span>{{ t('material.refract') }}</span>
                <UiSwitch
                  :model-value="settings.refract && refractSupported"
                  :label="t('material.refract')"
                  :disabled="!refractSupported"
                  @update:model-value="settings.refract = $event"
                />
              </label>
              <p v-if="!refractSupported" class="setting-note">{{ t('material.refractUnsupported') }}</p>
            </div>
          </div>
        </Transition>

        <label class="settings-row">
          <span id="font-label">{{ t('group.font') }}</span>
          <select
            class="text-field select-field"
            aria-labelledby="font-label"
            :value="font"
            @change="setFont(($event.target as HTMLSelectElement).value as FontId)"
          >
            <option v-for="id in FONT_IDS" :key="id" :value="id">{{ t(`font.${id}`) }}</option>
          </select>
        </label>
        <label class="settings-row">
          <span>{{ t('settings.quote') }}</span>
          <UiSwitch v-model="settings.showQuote" :label="t('settings.quote')" />
        </label>
      </section>

      <!-- 壁纸 -->
      <section
        v-show="tab === 'wallpaper'"
        id="panel-wallpaper"
        role="tabpanel"
        aria-labelledby="tab-wallpaper"
      >
        <label class="settings-row">
          <span id="wallpaper-source-label">{{ t('wallpaper.source') }}</span>
          <select
            class="text-field select-field"
            aria-labelledby="wallpaper-source-label"
            :value="source"
            @change="setSource(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="option in sourceOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>

        <Transition name="fold" mode="out-in">
          <div v-if="source === 'bing'" key="bing" class="fold">
            <div class="daily-message">
              <span class="setting-note">{{ loading || wallpaper.source === source ? statusText : '' }}</span>
              <button type="button" class="pill-button" :disabled="status === 'loading'" @click="showResult(loadBing())">
                <Icon name="refresh" :size="16" />
                {{ t('wallpaper.refresh') }}
              </button>
            </div>
          </div>

          <div v-else-if="source === 'upload'" key="upload" class="fold">
            <div class="upload-field">
              <input
                ref="fileInput"
                class="sr-only"
                type="file"
                accept="image/*"
                :aria-label="t('wallpaper.choose')"
                @change="onFileChange"
              />
              <button type="button" class="pill-button" @click="fileInput?.click()">
                <Icon name="upload" :size="16" />
                {{ t('wallpaper.choose') }}
              </button>
              <p class="setting-note">{{ t('wallpaper.sizeHint') }}</p>
            </div>
          </div>

          <form v-else-if="source === 'url'" key="url" class="fold" @submit.prevent="showResult(setFromUrl(linkInput))">
            <div class="wallpaper-form">
              <input
                v-model="linkInput"
                class="text-field"
                type="text"
                inputmode="url"
                autocomplete="off"
                required
                :aria-label="t('wallpaper.link')"
                :placeholder="t('wallpaper.linkPlaceholder')"
                @input="message = ''"
              />
              <button class="pill-button primary-button" type="submit">{{ t('wallpaper.apply') }}</button>
            </div>
          </form>
        </Transition>

        <p v-if="status === 'fallback' && source !== 'bing'" class="setting-note" role="status">
          {{ t('wallpaper.status.fallback') }}
        </p>
        <p v-if="message" class="form-message error-message" role="status">{{ message }}</p>

        <div class="settings-row">
          <span id="tone-label">{{ t('wallpaper.tone') }}</span>
          <UiSegmented
            :model-value="settings.wallpaperTone"
            :options="toneOptions"
            :label="t('wallpaper.tone')"
            @update:model-value="setTone"
          />
        </div>

        <div class="settings-row">
          <span id="backdrop-label">{{ t('wallpaper.backdrop') }}</span>
          <UiSegmented
            :model-value="settings.simpleBackdrop"
            :options="backdropOptions"
            :label="t('wallpaper.backdrop')"
            @update:model-value="setBackdrop"
          />
        </div>

        <Transition name="fold">
          <div v-if="settings.simpleBackdrop === 'soft'" class="fold">
            <div>
              <label class="settings-row blur-row">
                <span>{{ t('wallpaper.blur') }} · {{ blur }} px</span>
                <input
                  v-model.number="blur"
                  type="range"
                  :min="BLUR_MIN"
                  :max="BLUR_MAX"
                  step="1"
                  @change="saveBlur"
                />
              </label>
            </div>
          </div>
        </Transition>

        <div v-if="source === 'bing'" class="mirror-row">
          <label for="szy-bing-mirror">{{ t('wallpaper.mirror') }}</label>
          <input
            id="szy-bing-mirror"
            v-model="settings.bingMirror"
            class="text-field"
            type="url"
            inputmode="url"
            autocomplete="off"
            spellcheck="false"
            :placeholder="t('wallpaper.linkPlaceholder')"
            @change="showResult(loadBing())"
          />
          <p class="setting-note">{{ t('wallpaper.mirrorHint') }}</p>
        </div>
      </section>

      <!-- 时间 -->
      <section v-show="tab === 'time'" id="panel-time" role="tabpanel" aria-labelledby="tab-time">
        <div class="settings-row">
          <span id="clock-format-label">{{ t('time.format') }}</span>
          <UiSegmented
            :model-value="hourValue"
            :options="timeOptions"
            :label="t('time.format')"
            @update:model-value="setHour"
          />
        </div>

        <label class="settings-row">
          <span>{{ t('time.seconds') }}</span>
          <UiSwitch
            :model-value="settings.showSeconds"
            :label="t('time.seconds')"
            @update:model-value="settings.showSeconds = $event"
          />
        </label>

        <label class="settings-row">
          <span>{{ t('time.date') }}</span>
          <UiSwitch
            :model-value="settings.showDate"
            :label="t('time.date')"
            @update:model-value="settings.showDate = $event"
          />
        </label>
      </section>

      <!-- 书签 -->
      <section
        v-show="tab === 'bookmarks'"
        id="panel-bookmarks"
        role="tabpanel"
        aria-labelledby="tab-bookmarks"
      >
        <label class="settings-row">
          <span id="pinned-count-label">{{ t('bookmarks.pinnedCount') }}</span>
          <select
            class="text-field select-field"
            aria-labelledby="pinned-count-label"
            :value="settings.pinnedCount"
            @change="settings.pinnedCount = Number(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="count in pinnedCounts" :key="count" :value="count">{{ count }}</option>
          </select>
        </label>

        <button type="button" class="pill-button primary-button manage-button" @click="emit('open-bookmarks')">
          <Icon name="bookmark" :size="17" />
          {{ t('bookmarks.manage') }}
          <Icon name="arrowRight" :size="18" />
        </button>
      </section>

      <section v-show="tab === 'about'" id="panel-about" role="tabpanel" aria-labelledby="tab-about">
        <a class="settings-row about-link" :href="studioUrl" target="_blank" rel="noopener noreferrer">
          <span>{{ t('about.developer') }}</span>
          <span class="about-destination">
            <span lang="zh-CN">SZY创新工作室<small>www.szystudio.cn</small></span>
            <Icon name="external" :size="16" />
          </span>
        </a>
        <a class="settings-row about-link" :href="repositoryUrl" target="_blank" rel="noopener noreferrer">
          <span>{{ t('footer.opensource') }}</span>
          <span class="about-destination">
            <span>GitHub<small>SZYInnovationStudio/SZYStartPage</small></span>
            <Icon name="external" :size="16" />
          </span>
        </a>
        <a
          v-if="!extensionBuild"
          class="pill-button primary-button plugin-button"
          :href="pluginUrl"
          download="plugin.zip"
          :aria-busy="downloading"
          @click="downloadPlugin"
        >
          <Icon name="download" :size="18" />
          {{ t('about.download') }}
        </a>
        <a v-else class="pill-button plugin-button" href="./privacy.html" target="_blank" rel="noopener noreferrer">
          <Icon name="info" :size="18" />
          {{ t('about.privacy') }}
        </a>
        <p v-if="downloadFailed" class="setting-note" role="status">{{ t('about.unavailable') }}</p>
      </section>
    </div>
  </DialogShell>
</template>

<style scoped>
.settings-content {
  --preview-height: clamp(100px, 16dvh, 144px);
  --set-track: rgba(50, 75, 73, 0.1);
  --set-tabs: #eaece9;
  --set-thumb: rgba(255, 255, 255, 0.72);
  --set-accent: #3b5647;
  --set-accent-fill: #e4ebe2;
  --set-accent-fill-hover: #dce7d9;
  --set-muted: #5a635e;
  --set-line: #dde1db;
  --set-surface: #fcfcf9;
  --set-field: #eef0ec;
  --set-switch-on: rgba(48, 100, 86, 0.81);
  --set-switch-off: #85928b;
  --set-switch-border: #c3cec1;
  --set-error: #873e32;
  --set-preview-text: #223436;
  /* 对齐外观分区的标签、预览和六行设置，切换分区时保持标签位置稳定。 */
  min-height: min(80dvh - 92px, 404px + var(--preview-height));
}

html[data-panel-tone='dark'] .settings-content {
  --set-track: rgba(255, 255, 255, 0.1);
  --set-tabs: rgba(46, 48, 51, 0.97);
  --set-thumb: rgba(255, 255, 255, 0.18);
  --set-accent: #cfe3d6;
  --set-accent-fill: rgba(120, 170, 140, 0.24);
  --set-accent-fill-hover: rgba(120, 170, 140, 0.34);
  --set-muted: rgba(255, 255, 255, 0.62);
  --set-line: rgba(255, 255, 255, 0.16);
  --set-surface: rgba(255, 255, 255, 0.08);
  --set-field: rgba(255, 255, 255, 0.12);
  --set-switch-on: rgba(110, 165, 135, 0.92);
  --set-switch-off: rgba(255, 255, 255, 0.5);
  --set-switch-border: rgba(255, 255, 255, 0.22);
  --set-error: #e9a79b;
}

.settings-tabs {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  justify-content: space-around;
  padding: 2px;
  border-radius: var(--radius-pill);
  /* 面板本身已经是背景根，这里的 backdrop-filter 模糊不到滚到下方的行，所以用不透明的底色盖住它们 */
  background-color: var(--set-tabs);
}

.settings-tabs button {
  position: relative;
  flex: 1 0 auto;
  min-height: var(--hit);
  padding-inline: 4px;
  border-radius: var(--radius-pill);
  color: var(--set-muted);
  white-space: nowrap;
  transition:
    color var(--dur-fast) var(--ease-spring),
    transform var(--dur-fast) var(--ease-press);
}

.settings-tabs button[aria-selected='true'] {
  color: var(--set-accent);
  font-weight: 640;
}

.settings-tabs button:focus-visible {
  outline-offset: -2px;
}

.settings-tabs button:active {
  transform: scale(0.98);
}

.settings-tabs::before {
  position: absolute;
  content: '';
  inset: 3px auto 3px 0;
  width: var(--tab-width, 0);
  transform: translateX(var(--tab-x, 0));
  border-radius: var(--radius-pill);
  background: var(--set-thumb);
  pointer-events: none;
}

.wall-preview {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 9px;
  height: var(--preview-height);
  margin-block: 18px 14px;
  border-radius: var(--radius-panel);
  background: var(--set-surface);
  color: var(--set-preview-text);
}

.wall-preview::before {
  content: '';
  position: absolute;
  inset: 0;
  background: rgb(255 255 255 / 0.18);
  z-index: -1;
}
.wall-preview.preview-light::before { background: rgb(5 14 17 / 0.26); }
.wall-preview img {
  position: absolute;
  inset: -5px;
  z-index: -2;
  width: calc(100% + 10px);
  height: calc(100% + 10px);
  object-fit: cover;
}

.preview-time {
  font-size: clamp(2.1rem, 5dvh, 2.7rem);
  line-height: 1;
  font-weight: 405;
  --digit-spacing: -0.04em;
  text-shadow: 0 1px 5px rgba(255, 255, 255, 0.54);
}

.preview-time small {
  font-size: var(--fs-small);
  letter-spacing: 0;
}

.preview-date {
  font-size: var(--fs-small);
  letter-spacing: 0.06em;
}

.preview-light :is(.preview-time, .preview-date, .about-brand) {
  color: #fff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.44);
}

.about-brand {
  text-align: center;
  font-size: 0.875rem;
  letter-spacing: 0.08em;
}
.about-brand h3 {
  font-size: clamp(1.375rem, 3.5dvh, 1.875rem);
  font-weight: 600;
  letter-spacing: 0.04em;
}
.about-link { border-bottom: 1px solid var(--set-line); }
.about-destination {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-align: right;
  color: var(--set-accent);
  font-weight: 550;
}
.about-destination small {
  display: block;
  margin-top: 4px;
  font: 400 0.75rem/1.4 var(--font-system);
  color: var(--set-muted);
}
.about-link:hover .about-destination { text-decoration: underline; text-underline-offset: 4px; }
.pill-button.plugin-button {
  width: 100%;
  margin: 28px 0 6px;
  padding-block: 9px;
  white-space: normal;
  text-align: center;
}
.plugin-button[aria-busy='true'] { cursor: progress; }

@media (max-height: 640px), (max-width: 375px) {
  .about-destination small { display: none; }
  .pill-button.plugin-button { margin-top: 14px; }
}

.preview-bookmarks {
  display: flex;
  gap: 9px;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  color: #28312e;
  background: rgba(255, 255, 255, 0.83);
}

.settings-content [role='tabpanel'] {
  scroll-margin-top: 46px;
}

.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 54px;
  padding-block: 2px;
}

@media (min-height: 641px) and (min-width: 376px) {
  .settings-row.about-link { min-height: 84px; }
}

.settings-row > span:first-child {
  min-width: 0;
}

.text-field {
  min-width: 0;
  min-height: var(--hit);
  padding: 0 13px;
  border: 1px solid var(--set-line);
  border-radius: var(--radius-pill);
  background: var(--set-surface);
  font-size: var(--fs-ui);
}

.text-field::placeholder {
  color: var(--set-muted);
}

.select-field {
  width: min(195px, 63%);
}

select.text-field {
  appearance: none;
  padding-right: 34px;
  cursor: pointer;
  text-overflow: ellipsis;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%238a938e' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
}

.setting-note {
  color: var(--set-muted);
  font-size: var(--fs-small);
  line-height: 1.55;
}

.settings-content .setting-note {
  margin-block: 4px;
}

.pill-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: var(--hit);
  min-width: var(--hit);
  padding: 0 13px;
  border: 1px solid var(--set-line);
  border-radius: var(--radius-pill);
  background: var(--set-surface);
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color var(--dur-fast) var(--ease-spring),
    transform var(--dur-fast) var(--ease-press);
}

.primary-button {
  background: var(--set-accent-fill);
  color: var(--set-accent);
  font-weight: 580;
}

.pill-button:disabled {
  opacity: 0.62;
  cursor: default;
}

.pill-button:not(:disabled):active {
  transform: scale(0.98);
}

.manage-button {
  width: 100%;
  margin-block: 16px;
}

.form-message {
  padding-block: 7px;
  color: var(--set-accent);
  font-size: var(--fs-small);
}

.error-message {
  color: var(--set-error);
}

.daily-message {
  display: flex;
  align-items: center;
  gap: 8px;
}

.daily-message .setting-note {
  flex: 1;
  min-width: 0;
}

.daily-message .pill-button {
  flex: none;
}

.upload-field {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-block: 6px;
}

.wallpaper-form {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-block: 6px;
}

.wallpaper-form .text-field {
  flex: 1;
}

.blur-row input {
  width: min(195px, 57%);
  min-height: var(--hit);
  margin: 0;
  accent-color: var(--set-accent);
  cursor: pointer;
}

.mirror-row {
  display: grid;
  gap: 6px;
  padding-block: 10px 4px;
}

.fold {
  display: grid;
  grid-template-rows: 1fr;
  min-width: 0;
}

.fold > div {
  display: flow-root;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  overflow: clip;
  overflow-clip-margin: 3px;
}

@media (hover: hover) {
  .pill-button:hover:not(:disabled) {
    background-color: var(--set-field);
  }

  .primary-button:hover:not(:disabled) {
    background-color: var(--set-accent-fill-hover);
  }
}

@media (max-width: 720px), (max-height: 560px) and (hover: none) and (pointer: coarse) {
  .settings-content {
    --preview-height: clamp(96px, 14dvh, 130px);
    min-height: min(85dvh - 84px - env(safe-area-inset-bottom, 0px), 404px + var(--preview-height));
  }
  .wall-preview {
    margin-block: 14px 10px;
  }

  .settings-tabs {
    overflow-x: auto;
  }

  .settings-tabs button {
    min-width: 44px;
  }

  .settings-tabs:lang(en) button {
    font: 500 clamp(0.75rem, 3.4vw, 0.95rem)/1.2 var(--font-system);
    padding-inline: 3px;
  }

  .settings-row {
    flex-wrap: wrap;
    gap: 5px;
  }

  .settings-row:has(.seg) {
    padding-block: 5px;
  }

  .setting-note,
  .form-message {
    font-size: 0.75rem;
  }

  .text-field {
    font-size: 1rem;
  }
}

@media (max-width: 380px) {
  .settings-tabs:lang(ja) button { font-size: 0.875rem; }
  .pill-button.plugin-button { font-size: 0.875rem; padding-inline: 8px; }
  .settings-tabs:lang(en) button {
    padding-inline: 2px;
    font-size: 0.75rem;
    min-width: 36px;
  }

  .settings-row:lang(en):has(select) > span:first-child {
    max-width: 34%;
  }

  .settings-row:has(.seg):lang(en) {
    padding-block: 5px;
    gap: 4px;
  }
  .settings-tabs:lang(en) { font-family: var(--font-system); }
  .preview-bookmarks { --favicon-size: 16px; gap: 6px; }
}

@media (max-height: 600px) and (max-width: 480px) {
  .settings-content { --preview-height: 82px; }
  .wall-preview {
    margin-block: 10px 6px;
  }

  .settings-row {
    min-height: 48px;
  }

  .settings-row:has(.seg) {
    padding-block: 0;
  }

  .settings-content .setting-note {
    margin-block: 2px;
  }
}

@media (orientation: landscape) and (max-height: 560px) and (min-width: 545px) {
  .settings-content {
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(300px, 1.4fr);
    grid-template-rows: auto 1fr;
    column-gap: 24px;
  }

  .settings-tabs {
    grid-column: 1 / -1;
  }

  .wall-preview {
    position: sticky;
    top: 58px;
    align-self: start;
    height: clamp(104px, 32dvh, 165px);
  }

  .settings-content [role='tabpanel'] {
    grid-column: 2;
    padding-top: 10px;
  }

  .preview-bookmarks {
    --favicon-size: 14px;
    flex-wrap: wrap;
    justify-content: center;
    gap: 5px;
  }
}
</style>
