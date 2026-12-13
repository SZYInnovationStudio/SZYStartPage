import { onScopeDispose, ref, type Ref } from 'vue'

export function useMediaQuery(query: string): Ref<boolean> {
  const matches = ref(false)
  const media = window.matchMedia(query)
  matches.value = media.matches

  const onChange = (event: MediaQueryListEvent) => {
    matches.value = event.matches
  }

  media.addEventListener('change', onChange)
  onScopeDispose(() => media.removeEventListener('change', onChange))

  return matches
}

/** 布局断点：与 tokens.css 里的移动端断点保持一致 */
export const useIsMobile = () => useMediaQuery('(max-width: 720px)')
/** 触控设备：用来决定是否自动聚焦搜索框（避免一进页面就弹键盘） */
export const useIsCoarsePointer = () => useMediaQuery('(pointer: coarse)')
