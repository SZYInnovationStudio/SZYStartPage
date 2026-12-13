import { watch } from 'vue'
import type { Locale } from '../types'
import { LOCALES, useSettings } from '../composables/useSettings'
import { zhCN, type Dictionary, type MessageKey } from './zh-CN'
import { zhTW } from './zh-TW'
import { en } from './en'
import { ja } from './ja'

export const messages: Record<Locale, Dictionary> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  en,
  ja,
}

export { LOCALES }

export type { Dictionary, MessageKey }

// 文档标题只同步一次，无需在每个使用翻译的组件里分别注册。
watch(useSettings().locale, lang => { document.title = messages[lang]['app.title'] }, { immediate: true })

export function useI18n() {
  const { locale } = useSettings()

  function t(key: MessageKey, params?: Record<string, string | number>): string {
    let text: string = messages[locale.value]?.[key] ?? zhCN[key] ?? key
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, String(value))
      }
    }
    return text
  }


  return { t, locale, messages, LOCALES }
}
