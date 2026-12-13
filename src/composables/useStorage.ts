import { ref, watch, type Ref } from 'vue'

/**
 * 全部持久化都走 localStorage，键统一加 `szy:` 前缀。
 * 读写都包了 try/catch：隐私模式或配额写满时页面照常可用，只是不落盘。
 */
const PREFIX = 'szy:'

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function useStoredRef<T>(key: string, initial: T, validate?: (value: T) => T): Ref<T> {
  const raw = readJSON(key, initial)
  const state = ref(validate ? validate(raw) : raw) as Ref<T>
  watch(
    state,
    (value) => {
      writeJSON(key, value)
    },
    { deep: true },
  )
  return state
}
