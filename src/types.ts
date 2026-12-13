export type PageMode = 'simple' | 'wallpaper'
export type Material = 'liquid' | 'frosted'
export type ThemePreference = 'system' | 'light' | 'dark'
/** 背景明暗：light = 浅色背景（配深色字），dark = 深色背景（配浅色字） */
export type Tone = 'light' | 'dark'
export type Locale = 'zh-CN' | 'zh-TW' | 'en' | 'ja'
export type FontId = 'inter' | 'rubik' | 'noto-sans' | 'noto-serif' | 'system'
export type WallpaperSource = 'default' | 'bing' | 'upload' | 'url'
export type TranslateService = 'google' | 'baidu'
export type EngineId = 'google' | 'bing' | 'baidu' | 'duckduckgo' | 'yandex' | 'sogou'

export interface Bookmark {
  id: string
  title: string
  url: string
  /** 可选的图标地址；缺省时按域名请求 favicon.ico，失败回退首字母 */
  icon?: string
  pinned: boolean
}

export interface Settings {
  mode: PageMode
  material: Material
  /** 液态玻璃的折射增强层（仅 Chromium 生效） */
  refract: boolean
  theme: ThemePreference
  hour12: boolean
  showSeconds: boolean
  showDate: boolean
  showQuote: boolean
  pinnedCount: number
  engine: EngineId
  translateTarget: string
  translateService: TranslateService
  wallpaperSource: WallpaperSource
  /** 手动指定壁纸明暗；auto = 读取图片平均亮度 */
  wallpaperTone: Tone | 'auto'
  /** 两种模式的柔焦开关，关闭后简洁模式为纯色 */
  simpleBackdrop: 'solid' | 'soft'
  /** 壁纸柔焦的虚化强度（px）；0 表示不虚化 */
  simpleBackdropBlur: number
  /** Bing 接口的 CORS 镜像，留空表示只用官方接口（失败后回退内置壁纸） */
  bingMirror: string
}

export interface WallpaperState {
  source: WallpaperSource
  /** Bing 解析出的地址、用户上传的 dataURL 或用户填写的链接 */
  url: string
  /** 上次亮度分析的结果，供首帧脚本与手动模式兜底 */
  tone: Tone
  /** Bing 壁纸的解析日期（YYYYMMDD），用于当天只请求一次 */
  date: string
  via?: 'cors' | 'mirror'
}

export interface Engine {
  id: EngineId
  name: string
  icon: string
  build: (query: string) => string
}

export interface TranslateLang {
  /** Google 翻译的 tl 值 */
  id: string
  /** 百度翻译的语言代码 */
  baidu: string
  names: Record<Locale, string>
}

export interface SegmentedOption {
  value: string
  label: string
  disabled?: boolean
}
