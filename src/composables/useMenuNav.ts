import type { Ref } from 'vue'

/**
 * 下拉菜单的键盘导航：上下键在菜单项之间移动，Home/End 到首尾，Esc 关闭。
 * 菜单项用 data-menu-item 标记，焦点永远落在真实按钮上，屏幕阅读器与 Tab 顺序都自然。
 */
export function useMenuNavigation(container: Ref<HTMLElement | null>, onClose: () => void) {
  function onKeydown(event: KeyboardEvent) {
    const items = Array.from(container.value?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? [])
    if (!items.length) return

    const index = items.indexOf(document.activeElement as HTMLElement)
    if (index < 0 && event.key !== 'Escape') return

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        items[(index + 1) % items.length].focus()
        break
      case 'ArrowUp':
        event.preventDefault()
        items[(index - 1 + items.length) % items.length].focus()
        break
      case 'Home':
        event.preventDefault()
        items[0].focus()
        break
      case 'End':
        event.preventDefault()
        items[items.length - 1].focus()
        break
      case 'Escape':
        event.preventDefault()
        onClose()
        break
      default:
        break
    }
  }

  /** 打开后把焦点放到当前选中项，没有选中项就放第一项 */
  function focusCurrent(selector = '[aria-selected="true"], [aria-current="true"]') {
    const root = container.value
    const target =
      root?.querySelector<HTMLElement>(selector) ?? root?.querySelector<HTMLElement>('[data-menu-item]')
    target?.focus({ preventScroll: true })
  }

  return { onKeydown, focusCurrent }
}
