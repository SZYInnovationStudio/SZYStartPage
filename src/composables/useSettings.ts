import { computed, ref, watchEffect } from 'vue'
import { useStoredRef } from './useStorage'
import { ENGINES } from '../lib/engines'
import { TRANSLATE_LANGS } from '../lib/translate'
import type { FontId, Locale, Settings } from '../types'

export const DEFAULT_SETTINGS: Settings = {
  mode: 'simple',
  material: 'liquid',
  refract: true,
  theme: 'system',
  hour12: false,
  showSeconds: true,
  showDate: true,
  showQuote: true,
  pinnedCount: 6,
  engine: 'google',
  translateTarget: 'en',
  translateService: 'google',
  wallpaperSource: 'default',
  wallpaperTone: 'auto',
  simpleBackdrop: 'soft',
  simpleBackdropBlur: 3,
  bingMirror: 'https://60s.viki.moe/v2/bing',
}

export const FONT_IDS: FontId[] = ['inter', 'rubik', 'noto-sans', 'noto-serif', 'system']
export const PINNED_MIN = 4
export const PINNED_MAX = 8
export const BLUR_MIN = 0
export const BLUR_MAX = 60
export const LOCALES: Locale[] = ['zh-CN', 'zh-TW', 'en', 'ja']

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** 旧存档或被手工改坏的存档都收敛到合法取值 */
function normalize(raw: Partial<Settings> | null | undefined): Settings {
  const s: Settings = { ...DEFAULT_SETTINGS, ...(raw ?? {}) }

  if (s.mode !== 'wallpaper') s.mode = 'simple'
  if (s.material !== 'frosted') s.material = 'liquid'
  if (s.theme !== 'light' && s.theme !== 'dark') s.theme = 'system'
  if (!ENGINES.some((engine) => engine.id === s.engine)) s.engine = DEFAULT_SETTINGS.engine
  if (!TRANSLATE_LANGS.some((lang) => lang.id === s.translateTarget)) {
    s.translateTarget = DEFAULT_SETTINGS.translateTarget
  }
  if (s.translateService !== 'baidu') s.translateService = 'google'
  if (!['upload', 'url', 'bing'].includes(s.wallpaperSource)) s.wallpaperSource = 'default'
  if (s.wallpaperTone !== 'light' && s.wallpaperTone !== 'dark') s.wallpaperTone = 'auto'
  if (s.simpleBackdrop !== 'solid') s.simpleBackdrop = 'soft'
  if (typeof s.bingMirror !== 'string') s.bingMirror = DEFAULT_SETTINGS.bingMirror

  s.pinnedCount = clamp(Math.round(Number(s.pinnedCount) || DEFAULT_SETTINGS.pinnedCount), PINNED_MIN, PINNED_MAX)
  s.simpleBackdropBlur = clamp(Math.round(Number(s.simpleBackdropBlur) || 0), BLUR_MIN, BLUR_MAX)
  for (const key of ['hour12', 'showSeconds', 'showDate', 'showQuote', 'refract'] as const) {
    if (typeof s[key] !== 'boolean') s[key] = DEFAULT_SETTINGS[key]
  }

  return s
}

function detectLocale(): Locale {
  const language = (navigator.language || 'zh-CN').toLowerCase()
  if (language.startsWith('zh-hant') || language.startsWith('zh-tw') || language.startsWith('zh-hk') || language.startsWith('zh-mo')) {
    return 'zh-TW'
  }
  if (language.startsWith('zh')) return 'zh-CN'
  if (language.startsWith('ja')) return 'ja'
  return 'en'
}

/**
 * 折射增强层只在 Chromium 生效：Safari / iOS 不支持 `backdrop-filter: url(#…)`，
 * Firefox 同样不解析 SVG 滤镜引用。@supports 只能证明「语法被接受」，
 * 所以再叠加一次内核判断，避免在不支持的引擎上白白创建合成层。
 */
function detectRefractSupport(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false
  if (!CSS.supports('backdrop-filter', 'url(#szy-liquid-refract)')) return false

  const ua = navigator.userAgent
  if (/Firefox\//.test(ua)) return false
  const chromiumByUA = /(Chrome|Chromium|Edg|OPR)\//.test(ua)
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } })
    .userAgentData?.brands
  const chromiumByBrand = Boolean(
    brands?.some((brand) => /Chromium|Google Chrome|Microsoft Edge|Opera/i.test(brand.brand)),
  )
  if (!chromiumByUA && !chromiumByBrand) return false

  // 低内存设备默认不启用：位移滤镜在移动端 GPU 上开销明显
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  if (typeof memory === 'number' && memory <= 2) return false

  return true
}

const settings = useStoredRef<Settings>('settings', { ...DEFAULT_SETTINGS }, normalize)
const locale = useStoredRef<Locale>('lang', detectLocale(), value => LOCALES.includes(value) ? value : detectLocale())
const font = useStoredRef<FontId>('font', 'noto-serif', value => FONT_IDS.includes(value) ? value : 'noto-serif')

const systemDark = ref(false)
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
systemDark.value = darkQuery.matches
darkQuery.addEventListener('change', (event) => {
  systemDark.value = event.matches
})

const resolvedTheme = computed<'light' | 'dark'>(() => {
  if (settings.value.theme === 'system') return systemDark.value ? 'dark' : 'light'
  return settings.value.theme
})

export const refractSupported = detectRefractSupport()

/** 把外观状态写到 <html> 上，CSS 只认属性，不关心它从哪来 */
function applyToDocument() {
  const el = document.documentElement
  const s = settings.value
  el.dataset.mode = s.mode
  el.dataset.material = s.material
  el.dataset.theme = resolvedTheme.value
  el.dataset.font = font.value
  el.dataset.lang = locale.value
  el.lang = locale.value
  el.dataset.refract = s.material === 'liquid' && s.refract && refractSupported ? 'on' : 'off'
}

watchEffect(applyToDocument)

export function useSettings() {
  return {
    settings,
    locale,
    font,
    resolvedTheme,
    refractSupported,
    FONT_IDS,
    PINNED_MIN,
    PINNED_MAX,
    BLUR_MIN,
    BLUR_MAX,
  }
}
