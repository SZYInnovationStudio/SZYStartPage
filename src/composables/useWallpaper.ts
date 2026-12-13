import { computed, ref, watchEffect } from 'vue'
import { readJSON, writeJSON } from './useStorage'
import { useSettings } from './useSettings'
import { fetchBingWallpaper } from '../lib/bing'
import { analyzeTone } from '../lib/tone'
import { normalizeUrl } from '../lib/input'
import localWallpaper from '../../pexels-sargonsama-38440480.jpg'
import type { WallpaperState } from '../types'

export const DEFAULT_WALLPAPER = localWallpaper
export const FALLBACK_WALLPAPER = './wallpapers/fallback.jpg'
export const MAX_UPLOAD_MB = 3

const { settings, resolvedTheme } = useSettings()
const preset: WallpaperState = { source: 'default', url: DEFAULT_WALLPAPER, tone: 'dark', date: '' }

function restore(): WallpaperState {
  const saved = readJSON<WallpaperState | null>('wallpaper', null)
  if (saved?.source === 'default') return preset
  if (saved && typeof saved.url === 'string') {
    const { source, url, date, via } = saved
    const tone = saved.tone === 'light' ? 'light' : 'dark'
    if (source === 'upload' && /^data:image\//i.test(url)) return { source, url, tone, date: '' }
    if ((source === 'bing' || source === 'url') && normalizeUrl(url)) {
      return { source, url, tone, date: typeof date === 'string' ? date : '', via }
    }
  }
  if (settings.value.wallpaperSource === 'bing') {
    return { ...preset, source: 'bing', url: FALLBACK_WALLPAPER }
  }
  return preset
}

const wallpaper = ref(restore())
settings.value.wallpaperSource = wallpaper.value.source
const failed = ref(false)
const loading = ref(false)
const currentUrl = computed(() => failed.value
  ? (wallpaper.value.source === 'default' ? FALLBACK_WALLPAPER : DEFAULT_WALLPAPER)
  : wallpaper.value.url)
const status = computed(() => {
  if (loading.value) return 'loading'
  if (failed.value || currentUrl.value === FALLBACK_WALLPAPER) return 'fallback'
  if (wallpaper.value.source !== 'bing') return 'custom'
  return wallpaper.value.via === 'mirror' ? 'mirror' : 'ok'
})
const backdrop = computed(() =>
  settings.value.mode === 'wallpaper' || settings.value.simpleBackdrop === 'soft' ? 'wallpaper' : 'solid',
)
const imageTone = computed(() => {
  if (settings.value.wallpaperTone !== 'auto') return settings.value.wallpaperTone
  return failed.value ? 'dark' : wallpaper.value.tone
})
const tone = computed(() => backdrop.value === 'solid' ? resolvedTheme.value : imageTone.value)

watchEffect(() => {
  const el = document.documentElement
  el.dataset.backdrop = backdrop.value
  el.dataset.tone = tone.value
  // 显式选择的主题用于面板。照片上的文字仍按壁纸明暗配色。
  el.dataset.panelTone = settings.value.theme === 'system' ? tone.value : resolvedTheme.value
  el.style.setProperty('--soft-blur', `${settings.value.simpleBackdropBlur}px`)
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content', tone.value === 'dark' ? '#101113' : '#f4f5f6',
  )
})

// 图片能显示并不代表允许跨域读像素。已知的两张壁纸无需再下载一次来计算亮度。
async function updateTone(url: string) {
  if (url === DEFAULT_WALLPAPER || url === FALLBACK_WALLPAPER) return
  const result = await analyzeTone(url)
  if (result && wallpaper.value.url === url && wallpaper.value.tone !== result) {
    wallpaper.value.tone = result
    writeJSON('wallpaper', wallpaper.value)
  }
}

function onImageError(event: Event) {
  const src = (event.target as HTMLImageElement).getAttribute('src')
  if (src === wallpaper.value.url && src !== FALLBACK_WALLPAPER) failed.value = true
}

function todayStamp() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('')
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function preload(url: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const finish = (ok: boolean) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      image.onload = image.onerror = null
      if (ok) resolve()
      else {
        image.removeAttribute('src')
        reject(new Error('image-unavailable'))
      }
    }
    const abort = () => finish(false)
    const timer = window.setTimeout(abort, 15000)
    signal.addEventListener('abort', abort, { once: true })
    image.onload = () => finish(true)
    image.onerror = abort
    image.src = url
  })
}

type Result = 'ok' | 'cancelled' | 'too-large' | 'url-invalid' | 'load-failed' | 'save-failed'
let pending: AbortController | undefined

function cancelPending() {
  pending?.abort()
  pending = undefined
  loading.value = false
}

// 选中来源只改变表单。读取、验证、写盘全部成功后才替换正在使用的图片。
async function apply(get: (signal: AbortSignal) => Promise<WallpaperState>): Promise<Result> {
  cancelPending()
  pending = new AbortController()
  const { signal } = pending
  loading.value = true
  try {
    const next = await get(signal)
    if (signal.aborted) return 'cancelled'
    await preload(next.url, signal)
    if (signal.aborted) return 'cancelled'
    if (!writeJSON('wallpaper', next)) return 'save-failed'
    failed.value = false
    wallpaper.value = next
    settings.value.wallpaperSource = next.source
    void updateTone(next.url)
    return 'ok'
  } catch {
    return signal.aborted ? 'cancelled' : 'load-failed'
  } finally {
    if (!signal.aborted) {
      loading.value = false
      pending = undefined
    }
  }
}

function loadBing() {
  return apply(async signal => {
    const { url, via } = await fetchBingWallpaper(settings.value.bingMirror, signal)
    return { source: 'bing', url, via, tone: 'dark', date: todayStamp() }
  })
}

function useDefault() {
  return apply(async () => ({ ...preset }))
}

async function setFromUpload(file: File): Promise<Result> {
  cancelPending()
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return 'too-large'
  if (!file.type.startsWith('image/')) return 'load-failed'
  return apply(async () => ({ source: 'upload', url: await readFile(file), tone: 'dark', date: '' }))
}

async function setFromUrl(raw: string): Promise<Result> {
  cancelPending()
  const url = normalizeUrl(raw)
  if (!url) return 'url-invalid'
  return apply(async () => ({ source: 'url', url, tone: 'dark', date: '' }))
}

function init() {
  const { source, date } = wallpaper.value
  if (source === 'bing' && date !== todayStamp() && navigator.onLine) void loadBing()
}

export function useWallpaper() {
  return {
    wallpaper, currentUrl, tone, backdrop, imageTone, status, loading, onImageError,
    loadBing, useDefault, setFromUpload, setFromUrl, cancelPending, init,
  }
}
