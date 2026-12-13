import type { TranslateLang, TranslateService } from '../types'

export const TRANSLATE_LANGS: TranslateLang[] = [
  {
    id: 'en',
    baidu: 'en',
    names: { 'zh-CN': '英语', 'zh-TW': '英語', en: 'English', ja: '英語' },
  },
  {
    id: 'zh-CN',
    baidu: 'zh',
    names: { 'zh-CN': '简体中文', 'zh-TW': '簡體中文', en: 'Chinese (Simplified)', ja: '中国語（簡体字）' },
  },
  {
    id: 'zh-TW',
    baidu: 'cht',
    names: { 'zh-CN': '繁体中文', 'zh-TW': '繁體中文', en: 'Chinese (Traditional)', ja: '中国語（繁体字）' },
  },
  {
    id: 'ja',
    baidu: 'jp',
    names: { 'zh-CN': '日语', 'zh-TW': '日語', en: 'Japanese', ja: '日本語' },
  },
  {
    id: 'ko',
    baidu: 'kor',
    names: { 'zh-CN': '韩语', 'zh-TW': '韓語', en: 'Korean', ja: '韓国語' },
  },
  {
    id: 'fr',
    baidu: 'fra',
    names: { 'zh-CN': '法语', 'zh-TW': '法語', en: 'French', ja: 'フランス語' },
  },
  {
    id: 'de',
    baidu: 'deu',
    names: { 'zh-CN': '德语', 'zh-TW': '德語', en: 'German', ja: 'ドイツ語' },
  },
  {
    id: 'es',
    baidu: 'spa',
    names: { 'zh-CN': '西班牙语', 'zh-TW': '西班牙語', en: 'Spanish', ja: 'スペイン語' },
  },
  {
    id: 'ru',
    baidu: 'ru',
    names: { 'zh-CN': '俄语', 'zh-TW': '俄語', en: 'Russian', ja: 'ロシア語' },
  },
]

export function getTranslateLang(id: string): TranslateLang {
  return TRANSLATE_LANGS.find((lang) => lang.id === id) ?? TRANSLATE_LANGS[0]
}

export interface TranslateOptions {
  /** 输入框里的原始内容（文本或网址） */
  value: string
  target: string
  service: TranslateService
  /** 输入被判定为网址 */
  isUrl: boolean
}

/**
 * 只构造翻译页地址并交给新标签页打开，页面内不调用任何翻译 API。
 * 网址模式只有 Google 翻译支持，所以此时固定走 Google。
 */
export function buildTranslateUrl({ value, target, service, isUrl }: TranslateOptions): string {
  const lang = getTranslateLang(target)

  if (isUrl) {
    return `https://translate.google.com/translate?sl=auto&tl=${encodeURIComponent(lang.id)}&u=${encodeURIComponent(value)}`
  }

  if (service === 'baidu') {
    return `https://fanyi.baidu.com/#auto/${lang.baidu}/${encodeURIComponent(value)}`
  }

  return `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(lang.id)}&text=${encodeURIComponent(value)}`
}
